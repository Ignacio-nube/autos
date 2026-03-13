import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import * as cheerio from 'cheerio'

export const maxDuration = 300

type ScrapeResult = { success: boolean; found: number; new: number; updated: number; error?: string }

const KNOWN_BRANDS = [
  'Toyota','Volkswagen','VW','Ford','Chevrolet','Fiat','Renault','Peugeot',
  'Honda','Citroën','Citroen','Jeep','Nissan','Hyundai','BMW','Mercedes-Benz',
  'Mercedes','Audi','Kia','Suzuki','Mitsubishi','Chery','Dodge','Ram',
  'Alfa Romeo','Volvo','Land Rover','Subaru','Mini','Mazda','Haval','Geely','BYD','JAC',
  'Changan','DFSK','Foton','IVECO','New Holland','Pauny','Zanella','BAIC',
]

function extractBrandModel(title: string) {
  const lower = title.toLowerCase()
  for (const brand of KNOWN_BRANDS) {
    if (lower.includes(brand.toLowerCase())) {
      const idx = lower.indexOf(brand.toLowerCase())
      const after = title.substring(idx + brand.length).trim()
      const model = after.split(/\s+/).slice(0, 3).join(' ').replace(/\d{4}.*/, '').trim()
      const norm = brand === 'VW' ? 'Volkswagen' : brand === 'Citroen' ? 'Citroën' : brand === 'Mercedes' ? 'Mercedes-Benz' : brand
      return { brand: norm, model: model || null }
    }
  }
  const w = title.split(' ')
  return { brand: w[0] || null, model: w.slice(1, 3).join(' ') || null }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'es-AR,es;q=0.9',
}

function parseArgPrice(str: string): { price: number | null; currency: string } {
  if (!str) return { price: null, currency: 'ARS' }
  const isUSD = /U\$|USD|u\$s|dolar/i.test(str)
  // Strip currency symbols, keep digits, dots, commas
  let clean = str.replace(/[^\d.,]/g, '')
  // "40.500.000,00" → remove trailing ",XX" decimal (AR format: dot=thousands, comma=decimal)
  clean = clean.replace(/,\d{1,2}$/, '')
  // Remove dots (thousands separators) and commas
  const digits = clean.replace(/\./g, '').replace(/,/g, '')
  const price = digits ? parseInt(digits, 10) : null
  return { price: price && price > 0 ? price : null, currency: isUSD ? 'USD' : 'ARS' }
}

function extractYear(text: string): number | null {
  const m = text.match(/\b(199\d|200\d|201\d|202[0-6])\b/)
  return m ? parseInt(m[1]) : null
}

function extractMileage(text: string): number | null {
  const m = text.match(/(\d[\d.]*)\s*km/i)
  if (!m) return null
  return parseInt(m[1].replace(/\./g, ''), 10)
}

function resolveUrl(href: string | undefined, base: string): string {
  if (!href) return ''
  if (href.startsWith('http')) return href
  const b = base.replace(/\/$/, '')
  return href.startsWith('/') ? b + href : b + '/' + href
}

function hashId(s: string): string {
  let h = 0
  for (let i = 0; i < s.length; i++) { h = Math.imul(31, h) + s.charCodeAt(i) | 0 }
  return Math.abs(h).toString(36)
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms))

// ── MercadoLibre ──────────────────────────────────────────────────────────────

const ML_HTML_BASE = 'https://autos.mercadolibre.com.ar/tucuman'
const ML_PAGE_SIZE = 48
const ML_MAX_PAGES = 20

async function scrapeMercadoLibre(): Promise<ScrapeResult> {
  const supabase = await createClient()
  const { data: source } = await supabase.from('sources').select('id').eq('slug', 'mercadolibre').single()
  if (!source) return { success: false, found: 0, new: 0, updated: 0, error: 'Source not found' }

  const { data: logRow } = await supabase.from('scrape_logs').insert({ source_id: source.id, status: 'running' }).select('id').single()
  const logId = logRow?.id
  let totalFound = 0, totalNew = 0, totalUpdated = 0

  try {
    const { data: existingCars } = await supabase.from('cars').select('id, external_id, price, currency').eq('source_id', source.id)
    const existingMap = new Map(existingCars?.map(c => [c.external_id as string, c]) || [])
    const seenIds = new Set<string>()

    for (let page = 0; page < ML_MAX_PAGES; page++) {
      const url = page === 0 ? `${ML_HTML_BASE}/` : `${ML_HTML_BASE}/_Desde_${page * ML_PAGE_SIZE + 1}`
      const res = await fetch(url, { headers: DEFAULT_HEADERS })
      if (!res.ok) throw new Error(`ML page ${page + 1} returned ${res.status}`)
      const html = await res.text()
      const $ = cheerio.load(html)

      type MLProduct = { '@type': string; name: string; brand?: { name: string }; offers?: { price: number; priceCurrency: string; url: string }; image?: string }
      let jsonldProducts: MLProduct[] = []
      try {
        const jsonldEl = $('script[type="application/ld+json"]').first().text()
        const jsonldData = JSON.parse(jsonldEl) as { '@graph': MLProduct[] }
        jsonldProducts = (jsonldData['@graph'] || []).filter(item => item['@type'] === 'Product')
      } catch { /* no json-ld */ }

      if (jsonldProducts.length === 0) break

      const htmlData = new Map<string, { year: number | null; mileage: number | null; imageUrl: string | null }>()
      $('li.ui-search-layout__item').each((_, el) => {
        const link = $(el).find('a').first().attr('href') || ''
        const mlaMatch = link.match(/MLA-?(\d+)/)
        if (!mlaMatch) return
        const mlaId = 'MLA' + mlaMatch[1]
        const attrs = $(el).find('li').map((__, li) => $(li).text().trim()).get()
        const yearAttr = attrs.find(a => /^\d{4}$/.test(a))
        const kmAttr = attrs.find(a => /km/i.test(a))
        const year = yearAttr ? parseInt(yearAttr) : null
        const mileage = kmAttr ? parseInt(kmAttr.replace(/\D/g, '')) : null
        const imageUrl = $(el).find('img').first().attr('src') || $(el).find('img').first().attr('data-src') || null
        htmlData.set(mlaId, { year, mileage, imageUrl })
      })

      type NewCarRow = { source_id: number; external_id: string; source_url: string; title: string; price: number | null; currency: string; year: number | null; mileage: number | null; brand: string | null; model: string | null; image_url: string | null; location: string; is_active: boolean; fingerprint: string }
      const toInsert: NewCarRow[] = []
      const toUpdate: { id: number; price: number | null; currency: string; priceChanged: boolean; data: Record<string, unknown> }[] = []

      for (const product of jsonldProducts) {
        const sourceUrl = product.offers?.url || ''
        const mlaMatch = sourceUrl.match(/MLA-?(\d+)/)
        if (!mlaMatch) continue
        const externalId = 'MLA' + mlaMatch[1]
        seenIds.add(externalId)
        totalFound++

        const title = product.name || ''
        const brandName = product.brand?.name || null
        const { brand, model } = extractBrandModel(brandName ? `${brandName} ${title}` : title)
        const price = product.offers?.price ?? null
        const currency = product.offers?.priceCurrency === 'USD' ? 'USD' : 'ARS'
        const htmlItem = htmlData.get(externalId)
        const year = htmlItem?.year ?? null
        const mileage = htmlItem?.mileage ?? null
        const imageUrl = product.image || htmlItem?.imageUrl || null

        const existing = existingMap.get(externalId)
        if (existing) {
          toUpdate.push({ id: existing.id, price, currency, priceChanged: price !== null && price !== (existing as { price: number | null }).price, data: { last_seen_at: new Date().toISOString(), is_active: true, title, price, currency, brand: brand || undefined, model: model || undefined, year: year || undefined, mileage: mileage || undefined, image_url: imageUrl } })
          totalUpdated++
        } else {
          toInsert.push({ source_id: source.id, external_id: externalId, source_url: sourceUrl, title, price, currency, year, mileage, brand, model, image_url: imageUrl, location: 'Tucumán', is_active: true, fingerprint: `${brand}-${model}-${year}-${mileage}` })
          totalNew++
        }
      }

      if (toInsert.length > 0) {
        const { data: inserted } = await supabase.from('cars').insert(toInsert).select('id, price, currency')
        if (inserted?.length) {
          const rows = inserted.filter(c => c.price !== null).map(c => ({ car_id: c.id, price: c.price, currency: c.currency }))
          if (rows.length) await supabase.from('price_history').insert(rows)
        }
      }
      await Promise.all(toUpdate.map(u => supabase.from('cars').update(u.data).eq('id', u.id)))
      const priceChanges = toUpdate.filter(u => u.priceChanged).map(u => ({ car_id: u.id, price: u.price, currency: u.currency }))
      if (priceChanges.length) await supabase.from('price_history').insert(priceChanges)

      await supabase.from('sources').update({ last_scrape_count: totalFound }).eq('id', source.id)
      if (page < ML_MAX_PAGES - 1) await sleep(200)
    }

    if (totalFound > 10) {
      const unseenIds = [...existingMap.entries()].filter(([id]) => !seenIds.has(id)).map(([, v]) => (v as { id: number }).id)
      if (unseenIds.length > 0) await supabase.from('cars').update({ is_active: false }).in('id', unseenIds)
    }

    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'success', listings_found: totalFound, listings_new: totalNew, listings_updated: totalUpdated }).eq('id', logId)
    await supabase.from('sources').update({ last_scraped_at: new Date().toISOString(), last_scrape_status: 'success', last_scrape_count: totalFound }).eq('id', source.id)
    return { success: true, found: totalFound, new: totalNew, updated: totalUpdated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'error', error_message: msg }).eq('id', logId)
    await supabase.from('sources').update({ last_scrape_status: 'error' }).eq('id', source.id)
    return { success: false, found: 0, new: 0, updated: 0, error: msg }
  }
}

// ── DeRuedas ──────────────────────────────────────────────────────────────────

const DR_BASE = 'https://www.deruedas.com.ar'
const DR_MAX_PAGES = 10

async function scrapeDeRuedas(): Promise<ScrapeResult> {
  const supabase = await createClient()
  const { data: source } = await supabase.from('sources').select('id').eq('slug', 'deruedas').single()
  if (!source) return { success: false, found: 0, new: 0, updated: 0, error: 'Source deruedas not found' }

  const { data: logRow } = await supabase.from('scrape_logs').insert({ source_id: source.id, status: 'running' }).select('id').single()
  const logId = logRow?.id
  let totalFound = 0, totalNew = 0, totalUpdated = 0

  try {
    const { data: existingCars } = await supabase.from('cars').select('id, external_id, price').eq('source_id', source.id)
    const existingMap = new Map(existingCars?.map(c => [c.external_id as string, c]) || [])
    const seenIds = new Set<string>()

    for (let page = 1; page <= DR_MAX_PAGES; page++) {
      const url = page === 1
        ? `${DR_BASE}/precio/Autos/Usados/Tucuman?segmento=0&provincia=23&condicion=Usados`
        : `${DR_BASE}/precio/Autos/Usados/Tucuman?segmento=0&provincia=23&condicion=Usados&pagina=${page}`
      const res = await fetch(url, { headers: DEFAULT_HEADERS })
      if (!res.ok) break
      const html = await res.text()
      const $ = cheerio.load(html)

      const vehicleItems = $('[itemtype="https://schema.org/Vehicle"]')
      const noMoreContent = html.includes('masContenido = false')
      if (vehicleItems.length === 0) break

      const cardMap = new Map<string, { imageUrl: string | null; priceDisplay: string; linkHref: string; version: string | null }>()
      $('div[id^="car_"]').each((_, el) => {
        const carEl = $(el)
        const carId = ((el as unknown as { attribs?: { id?: string } }).attribs?.id || '').replace('car_', '')
        if (!carId) return
        const imageUrl = carEl.find('div.divCar_1 img').first().attr('src') || null
        const priceDisplay = carEl.find('div.divCar_2 span.titulo').first().text().trim()
        const linkHref = carEl.find('a.redirect-result').first().attr('href') || ''
        const version = carEl.find('a.titulo.redirect-result span span:last-child').text().trim() || null
        cardMap.set(carId, { imageUrl, priceDisplay, linkHref, version })
      })

      type CarItem = { sku: string; name: string; brandName: string; model: string; year: number | null; mileage: number | null; price: number | null; currency: string; sourceUrl: string; imageUrl: string | null; title: string }
      const items: CarItem[] = []
      vehicleItems.each((_, el) => {
        const vehicleEl = $(el)
        const sku = vehicleEl.find('meta[itemprop="sku"]').attr('content') || ''
        if (!sku) return
        const name = vehicleEl.find('meta[itemprop="name"]').first().attr('content') || ''
        const modelDate = vehicleEl.find('meta[itemprop="modelDate"]').attr('content') || ''
        const mileageStr = vehicleEl.find('meta[itemprop="mileageFromOdometer"]').attr('content') || ''
        const priceStr = vehicleEl.find('meta[itemprop="price"]').attr('content') || ''
        const brandName = vehicleEl.find('[itemprop="brand"] meta[itemprop="name"]').attr('content') || ''
        const imageMetaUrl = vehicleEl.find('meta[itemprop="image"]').last().attr('content') || ''
        const linkUrl = vehicleEl.find('link[itemprop="url"]').first().attr('href') || ''
        const card = cardMap.get(sku)
        const priceDisplay = card?.priceDisplay || ''
        const isUSD = priceDisplay.includes('U$') || priceDisplay.includes('USD')
        const currency = isUSD ? 'USD' : 'ARS'
        let price: number | null = null
        if (isUSD) {
          const m = priceDisplay.match(/[\d.,]+/)
          if (m) price = parseFloat(m[0].replace(/\./g, '').replace(',', '.'))
        } else if (priceStr) {
          price = parseFloat(priceStr)
        }
        const year = modelDate ? parseInt(modelDate) : null
        const mileage = mileageStr ? parseInt(mileageStr.replace(/\D/g, '')) : null
        const model = brandName && name.startsWith(brandName) ? name.substring(brandName.length).trim() : name
        const sourceUrl = linkUrl ? `${DR_BASE}${linkUrl.startsWith('/') ? '' : '/'}${linkUrl}` : (card?.linkHref ? `${DR_BASE}${card.linkHref}` : '')
        const imageUrl = (card?.imageUrl || imageMetaUrl) || null
        const title = card?.version ? `${name} ${card.version}` : name
        items.push({ sku, name, brandName, model, year, mileage, price, currency, sourceUrl, imageUrl, title })
      })

      for (const item of items) {
        const { sku, brandName, model, year, mileage, price, currency, sourceUrl, imageUrl, title } = item
        seenIds.add(sku)
        totalFound++
        const existing = existingMap.get(sku)
        if (existing) {
          await supabase.from('cars').update({ last_seen_at: new Date().toISOString(), is_active: true, title, price, currency, brand: brandName || undefined, model: model || undefined, year: year || undefined, mileage: mileage || undefined, image_url: imageUrl }).eq('id', existing.id)
          if (price !== null && price !== (existing as { price: number | null }).price) await supabase.from('price_history').insert({ car_id: existing.id, price, currency })
          totalUpdated++
        } else {
          const { data: newCar } = await supabase.from('cars').insert({ source_id: source.id, external_id: sku, source_url: sourceUrl, title, price, currency, year, mileage, brand: brandName || null, model: model || null, image_url: imageUrl, location: 'Tucumán', is_active: true, fingerprint: `${brandName}-${model}-${year}-${mileage}` }).select('id').single()
          if (newCar && price !== null) await supabase.from('price_history').insert({ car_id: (newCar as { id: number }).id, price, currency })
          totalNew++
        }
      }

      await supabase.from('sources').update({ last_scrape_count: totalFound }).eq('id', source.id)
      if (noMoreContent) break
      if (page < DR_MAX_PAGES) await sleep(1500)
    }

    if (totalFound > 5) {
      const unseenIds = [...existingMap.entries()].filter(([id]) => !seenIds.has(id)).map(([, v]) => (v as { id: number }).id)
      if (unseenIds.length > 0) await supabase.from('cars').update({ is_active: false }).in('id', unseenIds)
    }

    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'success', listings_found: totalFound, listings_new: totalNew, listings_updated: totalUpdated }).eq('id', logId)
    await supabase.from('sources').update({ last_scraped_at: new Date().toISOString(), last_scrape_status: 'success', last_scrape_count: totalFound }).eq('id', source.id)
    return { success: true, found: totalFound, new: totalNew, updated: totalUpdated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'error', error_message: msg }).eq('id', logId)
    await supabase.from('sources').update({ last_scrape_status: 'error' }).eq('id', source.id)
    return { success: false, found: 0, new: 0, updated: 0, error: msg }
  }
}

// ── AutoCosmos ────────────────────────────────────────────────────────────────

const AC_BASE = 'https://www.autocosmos.com.ar'

async function scrapeAutoCosmos(): Promise<ScrapeResult> {
  const supabase = await createClient()
  const { data: source } = await supabase.from('sources').select('id').eq('slug', 'autocosmos').single()
  if (!source) return { success: false, found: 0, new: 0, updated: 0, error: 'Source autocosmos not found' }

  const { data: logRow } = await supabase.from('scrape_logs').insert({ source_id: source.id, status: 'running' }).select('id').single()
  const logId = logRow?.id
  let totalFound = 0, totalNew = 0, totalUpdated = 0

  try {
    const { data: existingCars } = await supabase.from('cars').select('id, external_id, price').eq('source_id', source.id)
    const existingMap = new Map(existingCars?.map(c => [c.external_id as string, c]) || [])
    const seenIds = new Set<string>()

    for (let page = 1; page <= 5; page++) {
      const url = `${AC_BASE}/auto/usado?pr=323&pg=${page}`
      const res = await fetch(url, { headers: DEFAULT_HEADERS })
      if (!res.ok) break
      const html = await res.text()
      const $ = cheerio.load(html)

      const articles = $('article[itemtype="http://schema.org/Car"], article[itemtype="https://schema.org/Car"]')
      if (articles.length === 0) break

      type CarItem = { externalId: string; title: string; price: number | null; currency: string; year: number | null; mileage: number | null; location: string; sourceUrl: string; imageUrl: string | null }
      const items: CarItem[] = []

      articles.each((_, el) => {
        const name = $(el).find('meta[itemprop="name"]').attr('content') || $(el).find('[itemprop="name"]').first().text().trim()
        if (!name) return

        const kmText = $(el).find('.listing-card__km').text().trim()
        const yearText = $(el).find('.listing-card__year').text().trim()
        const location = $(el).find('.listing-card__location').text().trim() || 'Tucumán'
        const href = $(el).find('a[itemprop="url"]').attr('href') || $(el).find('a').first().attr('href') || ''
        const sourceUrl = resolveUrl(href, AC_BASE)
        const imageUrl = $(el).find('img[itemprop="image"]').attr('src') || $(el).find('img[itemprop="image"]').attr('data-src') || $(el).find('img').first().attr('src') || $(el).find('img').first().attr('data-src') || null
        const priceContent = $(el).find('[itemprop="price"]').attr('content') || $(el).find('[itemprop="price"]').text().trim()
        const priceText = priceContent || $(el).find('[class*="price" i], [class*="precio"]').first().text().trim()
        const { price, currency } = parseArgPrice(priceText)
        const year = extractYear(yearText) || extractYear(name)
        const mileage = extractMileage(kmText)
        const externalId = sourceUrl ? 'ac-' + hashId(sourceUrl) : 'ac-' + hashId(name + yearText)
        items.push({ externalId, title: name, price, currency, year, mileage, location, sourceUrl, imageUrl })
      })

      for (const item of items) {
        seenIds.add(item.externalId)
        totalFound++
        const { brand, model } = extractBrandModel(item.title)
        const existing = existingMap.get(item.externalId)
        if (existing) {
          await supabase.from('cars').update({ last_seen_at: new Date().toISOString(), is_active: true, title: item.title, price: item.price, currency: item.currency, year: item.year || undefined, mileage: item.mileage || undefined, brand: brand || undefined, model: model || undefined, image_url: item.imageUrl }).eq('id', existing.id)
          if (item.price !== null && item.price !== (existing as { price: number | null }).price) await supabase.from('price_history').insert({ car_id: existing.id, price: item.price, currency: item.currency })
          totalUpdated++
        } else {
          const { data: newCar } = await supabase.from('cars').insert({ source_id: source.id, external_id: item.externalId, source_url: item.sourceUrl, title: item.title, price: item.price, currency: item.currency, year: item.year, mileage: item.mileage, brand, model, image_url: item.imageUrl, location: item.location || 'Tucumán', is_active: true, fingerprint: `${brand}-${model}-${item.year}-${item.mileage}` }).select('id').single()
          if (newCar && item.price !== null) await supabase.from('price_history').insert({ car_id: (newCar as { id: number }).id, price: item.price, currency: item.currency })
          totalNew++
        }
      }

      await supabase.from('sources').update({ last_scrape_count: totalFound }).eq('id', source.id)
      if (page < 5) await sleep(2000)
    }

    if (totalFound > 5) {
      const unseenIds = [...existingMap.entries()].filter(([id]) => !seenIds.has(id)).map(([, v]) => (v as { id: number }).id)
      if (unseenIds.length > 0) await supabase.from('cars').update({ is_active: false }).in('id', unseenIds)
    }

    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'success', listings_found: totalFound, listings_new: totalNew, listings_updated: totalUpdated }).eq('id', logId)
    await supabase.from('sources').update({ last_scraped_at: new Date().toISOString(), last_scrape_status: 'success', last_scrape_count: totalFound }).eq('id', source.id)
    return { success: true, found: totalFound, new: totalNew, updated: totalUpdated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'error', error_message: msg }).eq('id', logId)
    await supabase.from('sources').update({ last_scrape_status: 'error' }).eq('id', source.id)
    return { success: false, found: 0, new: 0, updated: 0, error: msg }
  }
}

// ── LOX Autos — búsqueda Tucumán ──────────────────────────────────────────────
// URL: https://loxautos.com.ar/?s=tucuman&post_type=product&dgwt_wcas=1
// Estructura WooCommerce + Elementor. Una sola página con todos los resultados (~23).
// Cada card: .type-product
//   Título:    .woocommerce-loop-product__title
//   Precio:    .woocommerce-Price-amount (ej: "$ 19.027.500")
//   Año:       .elementor-icon-list-text que matchee /^\d{4}$/
//   Ubicación: .elementor-icon-list-text que matchee "Tucumán"
//   Imagen:    img.wp-post-image o primer img
//   Link:      a.woocommerce-LoopProduct-link

const LOX_SEARCH_URL = 'https://loxautos.com.ar/?s=tucuman&post_type=product&dgwt_wcas=1'

async function scrapeLoxAutos(): Promise<ScrapeResult> {
  const supabase = await createClient()
  const { data: source } = await supabase.from('sources').select('id').eq('slug', 'loxautos').single()
  if (!source) return { success: false, found: 0, new: 0, updated: 0, error: 'Source loxautos not found' }

  const { data: logRow } = await supabase.from('scrape_logs').insert({ source_id: source.id, status: 'running' }).select('id').single()
  const logId = logRow?.id
  let totalFound = 0, totalNew = 0, totalUpdated = 0

  try {
    const { data: existingCars } = await supabase.from('cars').select('id, external_id, price').eq('source_id', source.id)
    const existingMap = new Map(existingCars?.map(c => [c.external_id as string, c]) || [])
    const seenIds = new Set<string>()

    const res = await fetch(LOX_SEARCH_URL, { headers: DEFAULT_HEADERS })
    if (!res.ok) throw new Error(`loxautos.com.ar returned ${res.status}`)
    const html = await res.text()
    const $ = cheerio.load(html)

    const products = $('.type-product')
    if (products.length === 0) throw new Error('No products found — selector may have changed')

    type CarItem = { externalId: string; title: string; price: number | null; currency: string; year: number | null; sourceUrl: string; imageUrl: string | null; bodyType: string | null }
    const items: CarItem[] = []

    products.each((_, el) => {
      // Structure: .elementor-heading-title [0]=condition, [1]=price, [2]=title, [3]=bodyType, [4]=year
      const headings = $(el).find('.elementor-heading-title').map((__, h) => $(h).text().trim()).get()
      const title = headings[2] || headings[1] || ''
      if (!title) return

      // Link: Elementor loop links all products
      const href = $(el).find('a[href*="/producto/"]').first().attr('href') || ''
      const sourceUrl = href

      // Price: WooCommerce price amount
      const priceText = $(el).find('.woocommerce-Price-amount').first().text().trim()
        || headings[1] || ''
      const { price, currency } = parseArgPrice(priceText)

      // Image
      const imageUrl = $(el).find('img').first().attr('src')
        || $(el).find('img').first().attr('data-src')
        || null

      // Year: in heading[4] like "‎ • 2022" → extract with regex
      const yearText = headings[4] || headings[3] || title
      const year = extractYear(yearText) || extractYear(title) || null

      // Body type: heading[3]
      const bodyType = headings[3] || null

      // Location: Elementor icon list
      const location = $(el).find('.elementor-icon-list-text').first().text().trim() || 'Tucumán'

      const externalId = sourceUrl ? 'lox-' + hashId(sourceUrl) : 'lox-' + hashId(title + String(year))
      items.push({ externalId, title, price, currency, year, sourceUrl, imageUrl, bodyType })
    })

    for (const item of items) {
      seenIds.add(item.externalId)
      totalFound++
      const { brand, model } = extractBrandModel(item.title)
      const existing = existingMap.get(item.externalId)
      if (existing) {
        await supabase.from('cars').update({ last_seen_at: new Date().toISOString(), is_active: true, title: item.title, price: item.price, currency: item.currency, year: item.year || undefined, brand: brand || undefined, model: model || undefined, image_url: item.imageUrl }).eq('id', existing.id)
        if (item.price !== null && item.price !== (existing as { price: number | null }).price) await supabase.from('price_history').insert({ car_id: existing.id, price: item.price, currency: item.currency })
        totalUpdated++
      } else {
        const { data: newCar } = await supabase.from('cars').insert({ source_id: source.id, external_id: item.externalId, source_url: item.sourceUrl, title: item.title, price: item.price, currency: item.currency, year: item.year, mileage: null, brand, model, image_url: item.imageUrl, location: 'Tucumán', is_active: true, fingerprint: `${brand}-${model}-${item.year}` }).select('id').single()
        if (newCar && item.price !== null) await supabase.from('price_history').insert({ car_id: (newCar as { id: number }).id, price: item.price, currency: item.currency })
        totalNew++
      }
    }

    if (totalFound > 3) {
      const unseenIds = [...existingMap.entries()].filter(([id]) => !seenIds.has(id)).map(([, v]) => (v as { id: number }).id)
      if (unseenIds.length > 0) await supabase.from('cars').update({ is_active: false }).in('id', unseenIds)
    }

    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'success', listings_found: totalFound, listings_new: totalNew, listings_updated: totalUpdated }).eq('id', logId)
    await supabase.from('sources').update({ last_scraped_at: new Date().toISOString(), last_scrape_status: 'success', last_scrape_count: totalFound }).eq('id', source.id)
    return { success: true, found: totalFound, new: totalNew, updated: totalUpdated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'error', error_message: msg }).eq('id', logId)
    await supabase.from('sources').update({ last_scrape_status: 'error' }).eq('id', source.id)
    return { success: false, found: 0, new: 0, updated: 0, error: msg }
  }
}

// ── Line Up Tucumán ───────────────────────────────────────────────────────────
// URL: https://www.lineup.com.ar/usados/
// Estructura: a.auto-conteiner (la card ENTERA es el link)
//   href:      el href de la <a> es la URL del vehículo
//   Título:    .auto-text p b (texto en negrita)
//   Precio:    h4.life > strong (número sin $, ej: "27.330.000")
//   Info:      p sin clase con "74.000 | 2019 | (13 Fotos)" → km + year
//   Ubicación: small:last-of-type → "San Miguel de Tucumán"
//   Imagen:    .auto-imagen img src (URL completa desde MercadoLibre CDN)
// ~30 vehículos, sin paginación (DataTable con JS pero todos cargados)

const LINEUP_URL = 'https://www.lineup.com.ar/usados/'

async function scrapeLineUp(): Promise<ScrapeResult> {
  const supabase = await createClient()
  const { data: source } = await supabase.from('sources').select('id').eq('slug', 'lineup').single()
  if (!source) return { success: false, found: 0, new: 0, updated: 0, error: 'Source lineup not found' }

  const { data: logRow } = await supabase.from('scrape_logs').insert({ source_id: source.id, status: 'running' }).select('id').single()
  const logId = logRow?.id
  let totalFound = 0, totalNew = 0, totalUpdated = 0

  try {
    const { data: existingCars } = await supabase.from('cars').select('id, external_id, price').eq('source_id', source.id)
    const existingMap = new Map(existingCars?.map(c => [c.external_id as string, c]) || [])
    const seenIds = new Set<string>()

    const res = await fetch(LINEUP_URL, { headers: DEFAULT_HEADERS })
    if (!res.ok) throw new Error(`lineup.com.ar returned ${res.status}`)
    const html = await res.text()
    const $ = cheerio.load(html)

    // La card ENTERA es un <a class="auto-conteiner">
    const cards = $('a.auto-conteiner')
    if (cards.length === 0) throw new Error('No cards found — selector may have changed')

    type CarItem = { externalId: string; title: string; price: number | null; currency: string; year: number | null; mileage: number | null; location: string; sourceUrl: string; imageUrl: string | null }
    const items: CarItem[] = []

    cards.each((_, el) => {
      // Link: href del <a> contenedor
      const sourceUrl = $(el).attr('href') || ''

      // Título: texto en negrita dentro de .auto-text
      const title = $(el).find('.auto-text p b, .auto-text b, .auto-text strong').first().text().trim()
        || $(el).find('.auto-text').first().text().trim().split('\n')[0].trim()
      if (!title) return

      // Precio: h4.life > strong (solo el número, sin $)
      const priceRaw = $(el).find('h4.life strong, h4.life').first().text().trim()
      const { price, currency } = parseArgPrice(priceRaw)

      // Info pipe-separated: "74.000 | 2019 | (13 Fotos)"
      // El <p> sin clase que contiene "|" y NO es el título
      const infoText = $(el).find('p').map((__, p) => {
        const t = $(p).text().trim()
        return t
      }).get().find(t => t.includes('|') && !$(el).find('.auto-text p b').text().includes(t)) || ''

      const parts = infoText.split('|').map(s => s.trim())
      // parts[0] = km (ej: "74.000"), parts[1] = año (ej: "2019"), parts[2] = fotos
      const mileage = parts[0] ? parseInt(parts[0].replace(/\D/g, ''), 10) || null : null
      const year = parts[1] ? extractYear(parts[1]) : null

      // Ubicación: último <small> de la card
      const smalls = $(el).find('small').map((__, s) => $(s).text().trim()).get().filter(Boolean)
      const location = smalls.find(s => !s.startsWith('(')) || smalls[smalls.length - 1] || 'San Miguel de Tucumán'

      // Imagen: .auto-imagen img src
      const imageUrl = $(el).find('.auto-imagen img').first().attr('src')
        || $(el).find('img').first().attr('src')
        || null

      // ID único: URL del vehículo o hash del título+año+km
      const externalId = sourceUrl && sourceUrl.includes('/vehiculo/')
        ? 'lu-' + hashId(sourceUrl)
        : 'lu-' + hashId(title + String(year) + String(mileage))

      items.push({ externalId, title, price, currency, year, mileage, location, sourceUrl, imageUrl })
    })

    for (const item of items) {
      seenIds.add(item.externalId)
      totalFound++
      const { brand, model } = extractBrandModel(item.title)
      const existing = existingMap.get(item.externalId)
      if (existing) {
        await supabase.from('cars').update({ last_seen_at: new Date().toISOString(), is_active: true, title: item.title, price: item.price, currency: item.currency, year: item.year || undefined, mileage: item.mileage || undefined, brand: brand || undefined, model: model || undefined, image_url: item.imageUrl, location: item.location }).eq('id', existing.id)
        if (item.price !== null && item.price !== (existing as { price: number | null }).price) await supabase.from('price_history').insert({ car_id: existing.id, price: item.price, currency: item.currency })
        totalUpdated++
      } else {
        const { data: newCar } = await supabase.from('cars').insert({ source_id: source.id, external_id: item.externalId, source_url: item.sourceUrl, title: item.title, price: item.price, currency: item.currency, year: item.year, mileage: item.mileage, brand, model, image_url: item.imageUrl, location: item.location, is_active: true, fingerprint: `${brand}-${model}-${item.year}-${item.mileage}` }).select('id').single()
        if (newCar && item.price !== null) await supabase.from('price_history').insert({ car_id: (newCar as { id: number }).id, price: item.price, currency: item.currency })
        totalNew++
      }
    }

    if (totalFound > 3) {
      const unseenIds = [...existingMap.entries()].filter(([id]) => !seenIds.has(id)).map(([, v]) => (v as { id: number }).id)
      if (unseenIds.length > 0) await supabase.from('cars').update({ is_active: false }).in('id', unseenIds)
    }

    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'success', listings_found: totalFound, listings_new: totalNew, listings_updated: totalUpdated }).eq('id', logId)
    await supabase.from('sources').update({ last_scraped_at: new Date().toISOString(), last_scrape_status: 'success', last_scrape_count: totalFound }).eq('id', source.id)
    return { success: true, found: totalFound, new: totalNew, updated: totalUpdated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'error', error_message: msg }).eq('id', logId)
    await supabase.from('sources').update({ last_scrape_status: 'error' }).eq('id', source.id)
    return { success: false, found: 0, new: 0, updated: 0, error: msg }
  }
}

// ── DeCars — Sitemap + páginas de producto ────────────────────────────────────
// Estrategia:
//   1. Fetch sitemap-ecommerce-es-ar.xml → todas las URLs de producto + imágenes
//   2. Para cada producto (en lotes de 5), fetch la página de producto:
//      - Título: h1 o h2
//      - Precio: texto que matchee "$ X.XXX.XXX"
//      - Specs en descripción: Marca, Modelo, Año, Km
//   Total: ~36 productos, sin paginación compleja

const DECARS_SITEMAP = 'https://decars.online/sitemap-ecommerce-es-ar.xml'
const DECARS_BASE = 'https://decars.online'

async function scrapeDecars(): Promise<ScrapeResult> {
  const supabase = await createClient()
  const { data: source } = await supabase.from('sources').select('id').eq('slug', 'decars').single()
  if (!source) return { success: false, found: 0, new: 0, updated: 0, error: 'Source decars not found' }

  const { data: logRow } = await supabase.from('scrape_logs').insert({ source_id: source.id, status: 'running' }).select('id').single()
  const logId = logRow?.id
  let totalFound = 0, totalNew = 0, totalUpdated = 0

  try {
    const { data: existingCars } = await supabase.from('cars').select('id, external_id, price').eq('source_id', source.id)
    const existingMap = new Map(existingCars?.map(c => [c.external_id as string, c]) || [])
    const seenIds = new Set<string>()

    // Paso 1: Obtener todos los productos del sitemap
    const sitemapRes = await fetch(DECARS_SITEMAP, { headers: DEFAULT_HEADERS })
    if (!sitemapRes.ok) throw new Error(`Sitemap returned ${sitemapRes.status}`)
    const sitemapXml = await sitemapRes.text()
    const $xml = cheerio.load(sitemapXml, { xmlMode: true })

    type SitemapItem = { url: string; imageUrl: string | null; slug: string }
    const sitemapItems: SitemapItem[] = []
    $xml('url').each((_, el) => {
      const loc = $xml(el).find('loc').first().text().trim()
      if (!loc || loc === `${DECARS_BASE}/catalogo`) return
      const slug = loc.split('/').filter(Boolean).pop() || ''
      if (!slug || slug.includes('.') || slug === 'catalogo') return
      // image:loc es el segundo <loc> dentro de la image:image
      const imageUrl = $xml(el).find('image\\:loc').first().text().trim() || null
      sitemapItems.push({ url: loc, imageUrl, slug })
    })

    if (sitemapItems.length === 0) throw new Error('No products found in sitemap')

    // Paso 2: Fetch cada página de producto en lotes de 5
    const BATCH = 5
    for (let i = 0; i < sitemapItems.length; i += BATCH) {
      const batch = sitemapItems.slice(i, i + BATCH)

      await Promise.all(batch.map(async (item) => {
        try {
          const res = await fetch(item.url, { headers: DEFAULT_HEADERS })
          if (!res.ok) return
          const html = await res.text()
          const $ = cheerio.load(html)

          // Título: h1 principal (ej: "AUDI TT 2013")
          const title = $('h1').first().text().trim()
            || $('h2').not('footer h2').first().text().trim()
          if (!title) return

          // Precio: buscar "$ X.XXX.XXX,XX" en el texto visible
          const priceMatch = html.match(/\$\s*[\d.]+(?:,\d{1,2})?/)
          const { price, currency } = priceMatch ? parseArgPrice(priceMatch[0]) : { price: null, currency: 'ARS' }

          // Descripción con specs estructurados
          const descText = $('#description, .description, [class*="description"]').text()
            + ' ' + $('p, li').map((__, p) => $(p).text()).get().join(' ')

          // Marca: "Marca: AUDI" o "Marca: Volkswagen"
          const brandMatch = descText.match(/Marca:\s*([A-Za-záéíóúÁÉÍÓÚñÑ\s-]+?)(?:\s*[\*\n]|Modelo:|$)/i)
          const brandFromDesc = brandMatch ? brandMatch[1].trim() : null

          // Modelo: "Modelo: TT"
          const modelMatch = descText.match(/Modelo:\s*([A-Za-z0-9áéíóúÁÉÍÓÚ\s\-/.]+?)(?:\s*[\*\n]|Versión:|Año:|Km:|$)/i)
          const modelFromDesc = modelMatch ? modelMatch[1].trim() : null

          // Año: "Año: 2013"
          const yearMatch = descText.match(/Año:\s*(\d{4})/i)
          const year = yearMatch ? parseInt(yearMatch[1]) : extractYear(title)

          // Km: "Km: 53.000"
          const kmMatch = descText.match(/Km:\s*([\d.,]+)/i)
          const mileage = kmMatch ? parseInt(kmMatch[1].replace(/\./g, '').replace(',', ''), 10) : null

          // Usar brand/model de descripción si disponible, sino extraer del título
          const { brand, model } = brandFromDesc
            ? { brand: brandFromDesc, model: modelFromDesc }
            : extractBrandModel(title)

          // Imagen: del sitemap (preferida) o de la página
          const imageUrl = item.imageUrl
            || $('img.product-main-img, .product-image img, img[class*="product"]').first().attr('src')
            || $('img').not('nav img, footer img, header img').first().attr('src')
            || null

          const externalId = 'dc-' + item.slug

          seenIds.add(externalId)
          totalFound++

          const existing = existingMap.get(externalId)
          if (existing) {
            await supabase.from('cars').update({ last_seen_at: new Date().toISOString(), is_active: true, title, price, currency, year: year || undefined, mileage: mileage || undefined, brand: brand || undefined, model: model || undefined, image_url: imageUrl, source_url: item.url }).eq('id', existing.id)
            if (price !== null && price !== (existing as { price: number | null }).price) await supabase.from('price_history').insert({ car_id: existing.id, price, currency })
            totalUpdated++
          } else {
            const { data: newCar } = await supabase.from('cars').insert({ source_id: source.id, external_id: externalId, source_url: item.url, title, price, currency, year, mileage, brand, model, image_url: imageUrl, location: 'Tucumán', is_active: true, fingerprint: `${brand}-${model}-${year}-${mileage}` }).select('id').single()
            if (newCar && price !== null) await supabase.from('price_history').insert({ car_id: (newCar as { id: number }).id, price, currency })
            totalNew++
          }
        } catch { /* skip individual product errors */ }
      }))

      await supabase.from('sources').update({ last_scrape_count: totalFound }).eq('id', source.id)
      if (i + BATCH < sitemapItems.length) await sleep(800)
    }

    if (totalFound > 5) {
      const unseenIds = [...existingMap.entries()].filter(([id]) => !seenIds.has(id)).map(([, v]) => (v as { id: number }).id)
      if (unseenIds.length > 0) await supabase.from('cars').update({ is_active: false }).in('id', unseenIds)
    }

    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'success', listings_found: totalFound, listings_new: totalNew, listings_updated: totalUpdated }).eq('id', logId)
    await supabase.from('sources').update({ last_scraped_at: new Date().toISOString(), last_scrape_status: 'success', last_scrape_count: totalFound }).eq('id', source.id)
    return { success: true, found: totalFound, new: totalNew, updated: totalUpdated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'error', error_message: msg }).eq('id', logId)
    await supabase.from('sources').update({ last_scrape_status: 'error' }).eq('id', source.id)
    return { success: false, found: 0, new: 0, updated: 0, error: msg }
  }
}

// ── Generic (Clasificados Panorama, etc.) ─────────────────────────────────────

async function scrapeGeneric(sourceId: number): Promise<ScrapeResult> {
  const supabase = await createClient()
  const { data: config, error: cfgErr } = await supabase.from('scraper_configs').select('*, sources(*)').eq('source_id', sourceId).single()
  if (cfgErr || !config) return { success: false, found: 0, new: 0, updated: 0, error: 'Scraper config not found' }

  const src = config.sources as { id: number; name: string; slug: string; base_url: string }
  const pages = config.pages_to_scrape ?? 0
  if (pages === 0) return { success: false, found: 0, new: 0, updated: 0, error: 'Source is inactive (pages_to_scrape=0)' }

  const listingSelector: string = config.listing_selector || ''
  if (!listingSelector || listingSelector === 'NONE_INTENTIONAL') return { success: false, found: 0, new: 0, updated: 0, error: 'No listing_selector configured' }

  const { data: logRow } = await supabase.from('scrape_logs').insert({ source_id: sourceId, status: 'running' }).select('id').single()
  const logId = logRow?.id
  let totalFound = 0, totalNew = 0, totalUpdated = 0

  try {
    const { data: existingCars } = await supabase.from('cars').select('id, external_id, price').eq('source_id', sourceId)
    const existingMap = new Map(existingCars?.map(c => [c.external_id as string, c]) || [])
    const seenIds = new Set<string>()

    const titleSel = (config.title_selector && config.title_selector !== 'NONE_INTENTIONAL') ? config.title_selector : 'h2, h3, h4'
    const priceSel = (config.price_selector && config.price_selector !== 'NONE_INTENTIONAL') ? config.price_selector : '[class*="price" i], [class*="precio"]'
    const linkSel = (config.link_selector && config.link_selector !== 'NONE_INTENTIONAL') ? config.link_selector : 'a'
    const imageSel = (config.image_selector && config.image_selector !== 'NONE_INTENTIONAL') ? config.image_selector : 'img'
    const baseUrl = src.base_url || ''
    const urlPattern: string = config.url_pattern || ''

    for (let page = 1; page <= pages; page++) {
      const url = urlPattern.replace('{base_url}', baseUrl).replace('{page}', String(page)).replace('{offset}', String((page - 1) * 48))
      if (!url || url === urlPattern) break

      const res = await fetch(url, { headers: DEFAULT_HEADERS })
      if (!res.ok) break
      const html = await res.text()
      const $ = cheerio.load(html)
      const cards = $(listingSelector)
      if (cards.length === 0) break

      cards.each((_, el) => {
        const titleText = $(el).find(titleSel).first().text().trim() || $(el).find('a[title]').first().attr('title')?.trim() || ''
        if (!titleText) return
        const priceText = $(el).find(priceSel).first().text().trim()
        const { price, currency } = parseArgPrice(priceText)
        const href = $(el).find(linkSel).first().attr('href') || ''
        const sourceUrl = resolveUrl(href, baseUrl)
        const imageUrl = $(el).find(imageSel).first().attr('src') || $(el).find(imageSel).first().attr('data-src') || null
        const fullText = $(el).text()
        const year = extractYear(titleText) || extractYear(fullText)
        const mileage = extractMileage(fullText)
        const { brand, model } = extractBrandModel(titleText)
        const externalId = sourceUrl ? `${src.slug}-${hashId(sourceUrl)}` : `${src.slug}-${hashId(titleText + String(year))}`

        seenIds.add(externalId)
        totalFound++
        const existing = existingMap.get(externalId)
        if (existing) {
          supabase.from('cars').update({ last_seen_at: new Date().toISOString(), is_active: true, title: titleText, price, currency, year: year || undefined, mileage: mileage || undefined, brand: brand || undefined, model: model || undefined, image_url: imageUrl }).eq('id', existing.id).then(() => {})
          if (price !== null && price !== (existing as { price: number | null }).price) supabase.from('price_history').insert({ car_id: existing.id, price, currency }).then(() => {})
          totalUpdated++
        } else {
          supabase.from('cars').insert({ source_id: sourceId, external_id: externalId, source_url: sourceUrl, title: titleText, price, currency, year, mileage, brand, model, image_url: imageUrl, location: 'Tucumán', is_active: true, fingerprint: `${brand}-${model}-${year}-${mileage}` }).select('id').single().then(({ data: newCar }) => {
            if (newCar && price !== null) supabase.from('price_history').insert({ car_id: (newCar as { id: number }).id, price, currency }).then(() => {})
          })
          totalNew++
        }
      })

      await supabase.from('sources').update({ last_scrape_count: totalFound }).eq('id', sourceId)
      if (page < pages) await sleep(config.request_delay_ms || 2000)
    }

    await sleep(500)
    if (totalFound > 5) {
      const unseenIds = [...existingMap.entries()].filter(([id]) => !seenIds.has(id)).map(([, v]) => (v as { id: number }).id)
      if (unseenIds.length > 0) await supabase.from('cars').update({ is_active: false }).in('id', unseenIds)
    }

    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'success', listings_found: totalFound, listings_new: totalNew, listings_updated: totalUpdated }).eq('id', logId)
    await supabase.from('sources').update({ last_scraped_at: new Date().toISOString(), last_scrape_status: 'success', last_scrape_count: totalFound }).eq('id', sourceId)
    return { success: true, found: totalFound, new: totalNew, updated: totalUpdated }
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error)
    await supabase.from('scrape_logs').update({ finished_at: new Date().toISOString(), status: 'error', error_message: msg }).eq('id', logId)
    await supabase.from('sources').update({ last_scrape_status: 'error' }).eq('id', sourceId)
    return { success: false, found: 0, new: 0, updated: 0, error: msg }
  }
}

// ── POST handler ──────────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')?.value
  if (token !== (process.env.ADMIN_SECRET || 'admin123')) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { source, source_id } = await request.json()

  try {
    if (source === 'mercadolibre') return NextResponse.json(await scrapeMercadoLibre())
    if (source === 'deruedas') return NextResponse.json(await scrapeDeRuedas())
    if (source === 'autocosmos') return NextResponse.json(await scrapeAutoCosmos())
    if (source === 'loxautos') return NextResponse.json(await scrapeLoxAutos())
    if (source === 'lineup') return NextResponse.json(await scrapeLineUp())
    if (source === 'decars') return NextResponse.json(await scrapeDecars())
    if (source_id) return NextResponse.json(await scrapeGeneric(Number(source_id)))
    return NextResponse.json({ error: 'source or source_id required' }, { status: 400 })
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 })
  }
}
