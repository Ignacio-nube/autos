import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import * as cheerio from 'cheerio'

async function checkAuth() {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  return token === (process.env.ADMIN_SECRET || 'admin123')
}

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'es-AR,es;q=0.9',
}

// Common listing selectors to auto-detect (ordered by specificity)
const CANDIDATE_SELECTORS = [
  'article[itemtype*="schema.org"]',
  '.type-product',
  '.auto-conteiner',
  '.listing-card',
  '.ui-search-layout__item',
  'article.card',
  'article',
  '.vehicle-card',
  '.auto-card',
  '.car-card',
  '.result-item',
  'li[class*="item"]',
  'div[class*="card-publication"]',
  'div[class*="CardPublication"]',
  '.card-result',
  '[class*="listing-item"]',
  '[class*="vehiculo"]',
  '[class*="aviso"]',
  '.card',
]

export async function POST(request: NextRequest) {
  if (!await checkAuth()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json() as {
    url: string
    selectors?: { listing?: string; title?: string; price?: string; link?: string; image?: string }
  }

  const { url, selectors = {} } = body
  if (!url) return NextResponse.json({ error: 'url is required' }, { status: 400 })

  const t0 = Date.now()

  try {
    const res = await fetch(url, { headers: DEFAULT_HEADERS })
    const html = await res.text()
    const fetchMs = Date.now() - t0
    const $ = cheerio.load(html)

    // JSON-LD schemas
    const jsonLd: { type: string; keys: string[] }[] = []
    $('script[type="application/ld+json"]').each((_, el) => {
      try {
        const data = JSON.parse($(el).text()) as Record<string, unknown>
        // Could be single object or array
        const items = Array.isArray(data) ? data : (data['@graph'] ? (data['@graph'] as Record<string, unknown>[]) : [data])
        for (const item of items) {
          const type = (item['@type'] as string) || 'Unknown'
          const keys = Object.keys(item).filter(k => !k.startsWith('@'))
          jsonLd.push({ type, keys })
        }
      } catch { /* invalid JSON-LD */ }
    })

    // Auto-detect listing selectors: find candidates with 3+ matches
    const detectedSelectors = CANDIDATE_SELECTORS
      .map(sel => {
        try {
          const els = $(sel)
          if (els.length < 2) return null
          return {
            selector: sel,
            count: els.length,
            sample: els.first().text().trim().slice(0, 100).replace(/\s+/g, ' '),
          }
        } catch { return null }
      })
      .filter((s): s is { selector: string; count: number; sample: string } => s !== null)
      .sort((a, b) => b.count - a.count)

    // Also check user-provided listing selector if different
    if (selectors.listing && !CANDIDATE_SELECTORS.includes(selectors.listing)) {
      try {
        const els = $(selectors.listing)
        if (els.length > 0) {
          detectedSelectors.unshift({
            selector: selectors.listing,
            count: els.length,
            sample: els.first().text().trim().slice(0, 100).replace(/\s+/g, ' '),
          })
        }
      } catch { /* invalid selector */ }
    }

    // Extract sample items using provided selectors
    const sampleItems: { title: string; price: string; link: string; image: string; text_snippet: string }[] = []
    if (selectors.listing) {
      try {
        $(selectors.listing).slice(0, 5).each((_, el) => {
          const titleSel = selectors.title || 'h2, h3, h4, b, strong'
          const priceSel = selectors.price || '[class*="price" i], [class*="precio"]'
          const linkSel = selectors.link || 'a'
          const imageSel = selectors.image || 'img'

          const title = $(el).find(titleSel).first().text().trim()
            || $(el).find('a[title]').first().attr('title')?.trim()
            || ''
          const price = $(el).find(priceSel).first().text().trim()
          const href = $(el).find(linkSel).first().attr('href') || ''
          const image = $(el).find(imageSel).first().attr('src')
            || $(el).find(imageSel).first().attr('data-src')
            || ''
          const textSnippet = $(el).text().trim().slice(0, 150).replace(/\s+/g, ' ')

          sampleItems.push({ title, price, link: href, image, text_snippet: textSnippet })
        })
      } catch { /* invalid selector */ }
    }

    // SPA detection: little text content or heavy JS
    const bodyText = $('body').text().replace(/\s+/g, ' ').trim()
    const isSpa = bodyText.length < 2000 || ($('script[src*="chunk"], script[src*="bundle"]').length > 5 && bodyText.length < 5000)

    return NextResponse.json({
      url,
      status: res.status,
      size_bytes: html.length,
      fetch_ms: fetchMs,
      page_title: $('title').text().trim(),
      is_spa: isSpa,
      json_ld: jsonLd,
      detected_selectors: detectedSelectors,
      sample_items: sampleItems,
      html_snippet: $.html().slice(0, 3000),
    })
  } catch (error) {
    return NextResponse.json({
      url,
      status: 0,
      size_bytes: 0,
      fetch_ms: Date.now() - t0,
      page_title: '',
      is_spa: false,
      json_ld: [],
      detected_selectors: [],
      sample_items: [],
      html_snippet: '',
      error: error instanceof Error ? error.message : String(error),
    })
  }
}
