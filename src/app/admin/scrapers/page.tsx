"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import {
  Plus, ChevronRight, Loader2, CheckCircle2, XCircle,
  Globe, Settings2, Play, Zap, Eye, Save, ArrowLeft, RefreshCw,
  AlertTriangle, Clock, TrendingUp
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

// ── Types ─────────────────────────────────────────────────────────────────────

interface ScraperConfig {
  id: number
  source_id: number
  listing_url: string
  url_pattern: string
  pagination_type: string
  pages_to_scrape: number
  listing_selector: string
  title_selector: string
  link_selector: string
  price_selector: string
  image_selector: string
  currency_default: string
  request_delay_ms: number
  notes: string
  last_tested_at: string | null
  last_test_result: Record<string, unknown> | null
  sources: {
    id: number
    name: string
    slug: string
    base_url: string
    is_active: boolean
    last_scrape_status?: string | null
    last_scrape_count?: number | null
    last_scraped_at?: string | null
  }
}

interface ScrapeResult {
  success?: boolean
  found?: number
  new?: number
  updated?: number
  error?: string
}

interface TestResult {
  url: string
  status: number
  size_bytes: number
  fetch_ms: number
  page_title: string
  is_spa: boolean
  json_ld: { type: string; keys: string[] }[]
  detected_selectors: { selector: string; count: number; sample: string }[]
  sample_items: {
    title: string
    price: string
    link: string
    image: string
    text_snippet: string
  }[]
  html_snippet: string
  error?: string
}

// ── Progress Bar Hook ──────────────────────────────────────────────────────────

function useProgressBar(estimatedMs: number) {
  const [progress, setProgress] = useState(0)
  const [running, setRunning] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number>(0)

  const start = useCallback(() => {
    setProgress(0)
    setRunning(true)
    startTimeRef.current = Date.now()
    // Ease-out: fast at start, slows near 85%
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTimeRef.current
      const ratio = elapsed / estimatedMs
      // sigmoid-like: reaches 85% at estimated time
      const p = Math.min(85, 85 * (1 - Math.exp(-ratio * 1.8)))
      setProgress(p)
    }, 80)
  }, [estimatedMs])

  const finish = useCallback((success: boolean) => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setProgress(success ? 100 : 0)
    setRunning(false)
  }, [])

  const reset = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setProgress(0)
    setRunning(false)
  }, [])

  useEffect(() => () => { if (intervalRef.current) clearInterval(intervalRef.current) }, [])

  return { progress, running, start, finish, reset }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const FIELD_HINTS: Record<string, string> = {
  listing_selector: "Selector que envuelve cada card de auto. Ej: article, .card, .listing-item",
  title_selector: "Dentro de la card, selector del título. Ej: h2, .titulo",
  price_selector: "Dentro de la card, selector del precio. Ej: .precio, [class*='price']",
  link_selector: "Dentro de la card, selector del link. Ej: a, a.ver-mas",
  image_selector: "Dentro de la card, selector de la imagen. Ej: img, .foto img",
  url_pattern: "URL para la página N. Usar {base_url} y {page}. Ej: {base_url}?pagina={page}",
}

function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "nunca"
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return "hace un momento"
  if (m < 60) return `hace ${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `hace ${h}h`
  return `hace ${Math.floor(h / 24)}d`
}

// ── SelectorField ──────────────────────────────────────────────────────────────

function SelectorField({
  label, name, value, onChange, hint
}: {
  label: string; name: string; value: string
  onChange: (name: string, value: string) => void; hint?: string
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-300 mb-1">{label}</label>
      <input
        type="text" value={value}
        onChange={e => onChange(name, e.target.value)}
        className="w-full bg-slate-700 border border-slate-600 rounded px-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 font-mono"
        placeholder={hint}
      />
    </div>
  )
}

// ── RunButton with progress bar ───────────────────────────────────────────────

function RunButton({
  sourceSlug, sourceId, pagesCount, delayMs = 2000, onDone
}: {
  sourceSlug: string; sourceId: number; pagesCount: number
  delayMs?: number; onDone?: (result: ScrapeResult) => void
}) {
  const estimatedMs = Math.max(pagesCount * (delayMs + 1500), 5000)
  const { progress, running, start, finish } = useProgressBar(estimatedMs)
  const [result, setResult] = useState<ScrapeResult | null>(null)

  const handleRun = async () => {
    setResult(null)
    start()
    try {
      const res = await fetch("/api/admin/trigger-scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: sourceSlug, source_id: sourceId }),
      })
      const data: ScrapeResult = await res.json()
      finish(!data.error)
      setResult(data)
      onDone?.(data)
    } catch (e) {
      finish(false)
      setResult({ error: String(e) })
    }
  }

  return (
    <div className="space-y-2">
      <button
        onClick={handleRun}
        disabled={running}
        className="flex items-center gap-1.5 bg-green-600 hover:bg-green-500 disabled:opacity-60 disabled:cursor-not-allowed text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors"
      >
        <Loader2 className={`h-3.5 w-3.5 animate-spin ${running ? "" : "hidden"}`} />
        <Zap className={`h-3.5 w-3.5 ${running ? "hidden" : ""}`} />
        {running ? "Ejecutando…" : "Ejecutar ahora"}
      </button>

      {(running || result) && (
        <div className="space-y-1.5">
          {/* Progress bar */}
          <div className="relative h-1.5 w-48 bg-slate-700 rounded-full overflow-hidden">
            <div
              className={`absolute inset-y-0 left-0 rounded-full transition-all duration-200 ${
                result?.error ? "bg-red-500" :
                progress === 100 ? "bg-green-500" :
                "bg-blue-500"
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          {/* Result text */}
          {result && !running && (
            <p className={`text-xs ${result.error ? "text-red-400" : "text-green-400"}`}>
              {result.error
                ? `✗ ${result.error.slice(0, 60)}`
                : `✓ ${result.found} encontrados · ${result.new} nuevos · ${result.updated} actualizados`}
            </p>
          )}
          {running && (
            <p className="text-xs text-slate-400">{Math.round(progress)}% completado…</p>
          )}
        </div>
      )}
    </div>
  )
}

// ── TestResultPanel ────────────────────────────────────────────────────────────

function TestResultPanel({ result, selectors }: { result: TestResult; selectors: Record<string, string> }) {
  const [tab, setTab] = useState<"overview" | "detected" | "samples" | "html">("overview")

  if (result.error) {
    return (
      <div className="bg-red-900/20 border border-red-700 rounded-lg p-4 text-sm text-red-300">
        <p className="font-semibold mb-1 flex items-center gap-2">
          <XCircle className="h-4 w-4" /> Error al fetchear la URL
        </p>
        <p className="font-mono text-xs">{result.error}</p>
      </div>
    )
  }

  return (
    <div className="bg-slate-700/50 border border-slate-600 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-600 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-3 flex-wrap">
          <span className={`text-xs font-bold px-2 py-0.5 rounded ${result.status === 200 ? "bg-green-500/20 text-green-400" : "bg-red-500/20 text-red-400"}`}>
            HTTP {result.status}
          </span>
          <span className="text-xs text-slate-400">{(result.size_bytes / 1024).toFixed(0)} KB · {result.fetch_ms}ms</span>
          {result.is_spa && (
            <span className="text-xs bg-yellow-500/20 text-yellow-400 px-2 py-0.5 rounded flex items-center gap-1">
              <AlertTriangle className="h-3 w-3" /> SPA — contenido cargado vía JS
            </span>
          )}
        </div>
        <span className="text-xs text-slate-400 truncate max-w-xs">{result.page_title}</span>
      </div>

      <div className="flex border-b border-slate-600 overflow-x-auto">
        {(["overview", "detected", "samples", "html"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 text-xs font-medium whitespace-nowrap transition-colors ${tab === t ? "text-blue-400 border-b-2 border-blue-400 bg-slate-700/30" : "text-slate-400 hover:text-white"}`}>
            {t === "overview" ? "Resumen"
              : t === "detected" ? `Detectados (${result.detected_selectors.length})`
              : t === "samples" ? `Muestra (${result.sample_items.length})`
              : "HTML"}
          </button>
        ))}
      </div>

      <div className="p-4 text-sm">
        {tab === "overview" && (
          <div className="space-y-3">
            {result.json_ld.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-300 mb-1">JSON-LD encontrado:</p>
                <div className="flex flex-wrap gap-1">
                  {result.json_ld.map((j, i) => (
                    <span key={i} className="bg-green-500/20 text-green-400 text-xs px-2 py-0.5 rounded font-mono">{j.type}</span>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="text-xs font-semibold text-slate-300 mb-1">Mejor selector detectado:</p>
              {result.detected_selectors[0] ? (
                <div className="bg-slate-800 rounded p-3 space-y-1">
                  <p className="font-mono text-blue-400 text-sm">{result.detected_selectors[0].selector}</p>
                  <p className="text-xs text-slate-400">{result.detected_selectors[0].count} elementos encontrados</p>
                  <p className="text-xs text-slate-500 truncate">{result.detected_selectors[0].sample}</p>
                </div>
              ) : (
                <p className="text-slate-500 text-xs">Ninguno detectado automáticamente</p>
              )}
            </div>
          </div>
        )}

        {tab === "detected" && (
          <div className="space-y-2">
            {result.detected_selectors.length === 0
              ? <p className="text-slate-500 text-xs">No se encontraron selectores candidatos con 3+ elementos</p>
              : result.detected_selectors.map((s, i) => (
                <div key={i} className="bg-slate-800 rounded p-3 flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <span className="font-mono text-blue-400 text-xs">{s.selector}</span>
                    <span className="text-slate-400 text-xs ml-2">({s.count} items)</span>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{s.sample}</p>
                  </div>
                  <button onClick={() => navigator.clipboard.writeText(s.selector)}
                    className="text-xs text-blue-400 hover:text-blue-300 shrink-0 px-2 py-1 rounded hover:bg-slate-700 transition-colors">
                    Copiar
                  </button>
                </div>
              ))}
          </div>
        )}

        {tab === "samples" && (
          <div className="space-y-3">
            {result.sample_items.length === 0
              ? <p className="text-slate-500 text-xs">
                  {selectors.listing ? "El selector no encontró elementos. Probá con otro." : "Configurá el selector de card para ver muestras."}
                </p>
              : result.sample_items.map((item, i) => (
                <div key={i} className="bg-slate-800 rounded p-3 space-y-1">
                  <p className="text-xs font-semibold text-white">{item.title || <span className="text-slate-500 font-normal">sin título</span>}</p>
                  <p className="text-xs text-green-400">{item.price || <span className="text-slate-500">sin precio</span>}</p>
                  {item.link && <p className="text-xs text-blue-400 truncate">{item.link}</p>}
                  {item.image && <p className="text-xs text-slate-400 truncate">🖼 {item.image}</p>}
                  <p className="text-xs text-slate-600 truncate">{item.text_snippet?.slice(0, 100)}</p>
                </div>
              ))}
          </div>
        )}

        {tab === "html" && (
          <pre className="text-xs font-mono text-slate-300 overflow-x-auto whitespace-pre-wrap max-h-80 overflow-y-auto leading-relaxed">
            {result.html_snippet}
          </pre>
        )}
      </div>
    </div>
  )
}

// ── ConfigEditor ───────────────────────────────────────────────────────────────

function ConfigEditor({
  config, onSave, onBack,
}: {
  config: ScraperConfig
  onSave: (updated: Partial<ScraperConfig>) => Promise<void>
  onBack: () => void
}) {
  const [form, setForm] = useState({
    listing_url: config.listing_url,
    url_pattern: config.url_pattern || "{base_url}?page={page}",
    pagination_type: config.pagination_type || "page",
    pages_to_scrape: config.pages_to_scrape || 3,
    listing_selector: config.listing_selector || "",
    title_selector: config.title_selector || "h2, h3, h4",
    link_selector: config.link_selector || "a",
    price_selector: config.price_selector || ".precio, [class*='price']",
    image_selector: config.image_selector || "img",
    currency_default: config.currency_default || "ARS",
    request_delay_ms: config.request_delay_ms || 2000,
    notes: config.notes || "",
  })
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [scrapeResult, setScrapeResult] = useState<ScrapeResult | null>(null)

  const handleChange = (name: string, value: string | number) => {
    setForm(prev => ({ ...prev, [name]: value }))
  }

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const res = await fetch("/api/admin/test-scraper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: form.listing_url,
          selectors: {
            listing: form.listing_selector,
            title: form.title_selector,
            price: form.price_selector,
            link: form.link_selector,
            image: form.image_selector,
          },
        }),
      })
      const data = await res.json()
      setTestResult(data)
      if (!form.listing_selector && data.detected_selectors?.[0]) {
        setForm(prev => ({ ...prev, listing_selector: data.detected_selectors[0].selector }))
      }
    } catch (e) {
      setTestResult({ error: String(e) } as TestResult)
    } finally {
      setTesting(false)
    }
  }

  const handleSave = async () => {
    setSaving(true)
    setSaved(false)
    try {
      await onSave({ source_id: config.source_id, ...form })
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } finally {
      setSaving(false)
    }
  }

  const isInactive = form.pages_to_scrape === 0
  const isMl = config.sources.slug === "mercadolibre"

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <button onClick={onBack}
          className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-white">{config.sources.name}</h2>
            {isInactive && (
              <span className="text-xs bg-slate-700 text-slate-400 px-2 py-0.5 rounded-full flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" /> Inactivo
              </span>
            )}
            {isMl && <span className="text-xs bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">HTML scraping</span>}
          </div>
          <p className="text-xs text-slate-500">{config.sources.base_url}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
            <Loader2 className={`h-3.5 w-3.5 animate-spin ${saving ? "" : "hidden"}`} />
            <CheckCircle2 className={`h-3.5 w-3.5 ${!saving && saved ? "" : "hidden"}`} />
            <Save className={`h-3.5 w-3.5 ${!saving && !saved ? "" : "hidden"}`} />
            {saved ? "Guardado ✓" : "Guardar"}
          </button>
        </div>
      </div>

      {/* Notes banner */}
      {config.notes && (
        <div className="bg-amber-900/20 border border-amber-700/50 rounded-lg px-4 py-2.5 text-xs text-amber-300 flex items-start gap-2">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
          <span>{config.notes}</span>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Left col */}
        <div className="space-y-4">
          <div className="bg-slate-800 rounded-xl p-4 space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-blue-400" /> URL y Paginación
            </h3>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">URL del listado</label>
              <input type="url" value={form.listing_url}
                onChange={e => handleChange("listing_url", e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                placeholder="https://example.com/autos/tucuman" />
            </div>
            <SelectorField label="Patrón de paginación" name="url_pattern"
              value={form.url_pattern} onChange={handleChange} hint={FIELD_HINTS.url_pattern} />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Páginas (0 = inactivo)</label>
                <input type="number" min={0} max={20} value={form.pages_to_scrape}
                  onChange={e => handleChange("pages_to_scrape", parseInt(e.target.value))}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Moneda</label>
                <select value={form.currency_default}
                  onChange={e => handleChange("currency_default", e.target.value)}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500">
                  <option value="ARS">ARS (Pesos)</option>
                  <option value="USD">USD (Dólares)</option>
                </select>
              </div>
            </div>
          </div>

          {!isMl && (
            <div className="bg-slate-800 rounded-xl p-4 space-y-4">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-blue-400" /> Selectores CSS
              </h3>
              <SelectorField label="Selector de card (PRINCIPAL)" name="listing_selector"
                value={form.listing_selector} onChange={handleChange} hint={FIELD_HINTS.listing_selector} />
              <SelectorField label="Selector de título" name="title_selector"
                value={form.title_selector} onChange={handleChange} hint={FIELD_HINTS.title_selector} />
              <SelectorField label="Selector de precio" name="price_selector"
                value={form.price_selector} onChange={handleChange} hint={FIELD_HINTS.price_selector} />
              <SelectorField label="Selector de link" name="link_selector"
                value={form.link_selector} onChange={handleChange} hint={FIELD_HINTS.link_selector} />
              <SelectorField label="Selector de imagen" name="image_selector"
                value={form.image_selector} onChange={handleChange} hint={FIELD_HINTS.image_selector} />
            </div>
          )}

          {/* Analyze + Run */}
          <div className="space-y-3">
            {!isMl && (
              <button onClick={handleTest} disabled={!form.listing_url || testing}
                className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 border border-slate-600 rounded-xl py-2.5 text-sm font-medium text-white transition-colors">
                <span className="flex items-center gap-2">
                  <Loader2 className={`h-4 w-4 animate-spin ${testing ? "" : "hidden"}`} />
                  <Eye className={`h-4 w-4 ${testing ? "hidden" : ""}`} />
                  {testing ? "Analizando URL…" : "Analizar URL y detectar selectores"}
                </span>
              </button>
            )}

            <RunButton
              sourceSlug={config.sources.slug}
              sourceId={config.source_id}
              pagesCount={form.pages_to_scrape || 1}
              delayMs={form.request_delay_ms}
              onDone={setScrapeResult}
            />
          </div>
        </div>

        {/* Right col */}
        <div>
          {testResult ? (
            <TestResultPanel result={testResult} selectors={{ listing: form.listing_selector }} />
          ) : (
            <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-8 text-center">
              <Eye className="h-10 w-10 text-slate-600 mx-auto mb-3" />
              <p className="text-sm text-slate-400">
                {isMl
                  ? 'Hacé click en "Ejecutar ahora" para scraper los autos de MercadoLibre Tucumán.'
                  : 'Hacé click en "Analizar URL" para ver la estructura del sitio y detectar selectores automáticamente.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ── AddScraperWizard ───────────────────────────────────────────────────────────

function AddScraperWizard({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    name: "", slug: "", base_url: "", listing_url: "",
    url_pattern: "{base_url}?page={page}", pages_to_scrape: 3,
    listing_selector: "", title_selector: "h2, h3, h4",
    price_selector: ".precio, [class*='price'], .price",
    link_selector: "a", image_selector: "img",
    currency_default: "ARS", notes: "",
  })
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<TestResult | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleChange = (name: string, value: string | number) => {
    setForm(prev => ({
      ...prev, [name]: value,
      ...(name === "name" ? { slug: value.toString().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "") } : {}),
    }))
  }

  const handleTest = async () => {
    if (!form.listing_url) return
    setTesting(true); setTestResult(null)
    try {
      const res = await fetch("/api/admin/test-scraper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: form.listing_url,
          selectors: { listing: form.listing_selector, title: form.title_selector, price: form.price_selector, link: form.link_selector, image: form.image_selector },
        }),
      })
      const data = await res.json()
      setTestResult(data)
      if (!form.listing_selector && data.detected_selectors?.[0]) {
        setForm(prev => ({ ...prev, listing_selector: data.detected_selectors[0].selector }))
      }
    } finally { setTesting(false) }
  }

  const handleSave = async () => {
    setSaving(true); setError(null)
    try {
      const res = await fetch("/api/admin/scraper-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, listing_url: form.listing_url || form.base_url }),
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      onDone()
    } catch (e) { setError(String(e)) } finally { setSaving(false) }
  }

  return (
    <div className="bg-slate-800 rounded-2xl border border-slate-700 p-6 space-y-5">
      {/* Step indicator */}
      <div className="flex items-center gap-2">
        {[1, 2, 3].map(s => (
          <div key={s} className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center transition-all ${
              step > s ? "bg-green-600 text-white" : step === s ? "bg-blue-600 text-white ring-4 ring-blue-600/30" : "bg-slate-700 text-slate-400"
            }`}>
              {step > s ? <CheckCircle2 className="h-4 w-4" /> : s}
            </div>
            {s < 3 && <div className={`h-0.5 w-12 rounded transition-all ${step > s ? "bg-green-600" : "bg-slate-700"}`} />}
          </div>
        ))}
        <span className="ml-2 text-xs text-slate-400">
          {step === 1 ? "Datos básicos" : step === 2 ? "Configurar selectores" : "Confirmar y guardar"}
        </span>
      </div>

      {step === 1 && (
        <div className="space-y-4">
          {[
            { label: "Nombre del sitio", key: "name", placeholder: "Mi Concesionario Tucumán" },
            { label: "Slug (ID único)", key: "slug", placeholder: "mi-concesionario" },
            { label: "URL base", key: "base_url", placeholder: "https://misitio.com.ar" },
            { label: "URL del listado de autos", key: "listing_url", placeholder: "https://misitio.com.ar/usados" },
          ].map(({ label, key, placeholder }) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-slate-300 mb-1">{label}</label>
              <input type={key.includes("url") ? "url" : "text"} value={(form as unknown as Record<string, string>)[key]}
                onChange={e => handleChange(key, e.target.value)}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                placeholder={placeholder} />
            </div>
          ))}
          <button onClick={() => setStep(2)} disabled={!form.name || !form.listing_url}
            className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2">
            Siguiente <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="grid gap-3">
            <SelectorField label="Selector de card (PRINCIPAL)" name="listing_selector" value={form.listing_selector} onChange={handleChange} hint={FIELD_HINTS.listing_selector} />
            <SelectorField label="Título" name="title_selector" value={form.title_selector} onChange={handleChange} hint={FIELD_HINTS.title_selector} />
            <SelectorField label="Precio" name="price_selector" value={form.price_selector} onChange={handleChange} hint={FIELD_HINTS.price_selector} />
          </div>

          <button onClick={handleTest} disabled={testing}
            className="w-full flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-50 border border-slate-600 rounded-xl py-2.5 text-sm font-medium text-white transition-colors">
            <Loader2 className={`h-4 w-4 animate-spin ${testing ? "" : "hidden"}`} />
            <Play className={`h-4 w-4 ${testing ? "hidden" : ""}`} />
            {testing ? "Analizando sitio…" : "Analizar sitio y detectar selectores"}
          </button>

          {testing && (
            <div className="space-y-1">
              <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full bg-blue-500 rounded-full animate-pulse" style={{ width: "60%" }} />
              </div>
              <p className="text-xs text-slate-500 text-center">Conectando desde servidores Supabase…</p>
            </div>
          )}

          {testResult && <TestResultPanel result={testResult} selectors={{ listing: form.listing_selector }} />}

          <div className="flex gap-2">
            <button onClick={() => setStep(1)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-sm py-2.5 rounded-xl transition-colors">Atrás</button>
            <button onClick={() => setStep(3)} disabled={!form.listing_selector}
              className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2">
              Siguiente <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <div className="bg-slate-700/50 rounded-xl p-4 space-y-3 text-sm">
            <p className="font-bold text-white text-base">{form.name}</p>
            <p className="text-slate-400 text-xs">{form.listing_url}</p>
            <div className="pt-2 border-t border-slate-600 grid grid-cols-2 gap-y-2 gap-x-4">
              {[
                ["Selector card", form.listing_selector],
                ["Título", form.title_selector],
                ["Precio", form.price_selector],
                ["Páginas", form.pages_to_scrape.toString()],
              ].map(([k, v]) => (
                <div key={k}>
                  <p className="text-xs text-slate-400">{k}</p>
                  <p className="font-mono text-xs text-slate-200 truncate">{v}</p>
                </div>
              ))}
            </div>
          </div>

          {error && (
            <div className="text-xs text-red-400 bg-red-900/20 border border-red-700 rounded-lg px-3 py-2 flex items-center gap-2">
              <XCircle className="h-3.5 w-3.5 shrink-0" /> {error}
            </div>
          )}

          <div className="flex gap-2">
            <button onClick={() => setStep(2)} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white text-sm py-2.5 rounded-xl transition-colors">Atrás</button>
            <button onClick={handleSave} disabled={saving}
              className="flex-1 bg-green-600 hover:bg-green-500 disabled:opacity-50 text-white text-sm font-semibold py-2.5 rounded-xl transition-colors flex items-center justify-center gap-2">
              <Loader2 className={`h-4 w-4 animate-spin ${saving ? "" : "hidden"}`} />
              <CheckCircle2 className={`h-4 w-4 ${saving ? "hidden" : ""}`} />
              {saving ? "Guardando…" : "Guardar scraper"}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function ScrapersPage() {
  const [configs, setConfigs] = useState<ScraperConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<ScraperConfig | null>(null)
  const [showAdd, setShowAdd] = useState(false)
  const [runningId, setRunningId] = useState<number | null>(null)
  const [quickResults, setQuickResults] = useState<Record<number, ScrapeResult>>({})

  const loadConfigs = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/admin/scraper-config")
      const data = await res.json()
      setConfigs(Array.isArray(data) ? data.filter((c: ScraperConfig) => c.sources?.is_active !== false) : [])
    } finally { setLoading(false) }
  }, [])

  useEffect(() => { loadConfigs() }, [loadConfigs])

  const handleSave = async (updates: Partial<ScraperConfig>) => {
    await fetch("/api/admin/scraper-config", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    })
    await loadConfigs()
  }

  if (selected) {
    return (
      <div className="p-6">
        <ConfigEditor config={selected} onSave={handleSave}
          onBack={() => { setSelected(null); loadConfigs() }} />
      </div>
    )
  }

  const activeCount = configs.filter(c => (c.pages_to_scrape ?? 0) > 0).length
  const totalCars = configs.reduce((sum, c) => sum + (c.sources?.last_scrape_count ?? 0), 0)

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold text-white">Scrapers</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {activeCount} activos · {totalCars} autos en último scrape
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={loadConfigs} title="Refrescar"
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-700 rounded-lg transition-colors">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button onClick={() => setShowAdd(!showAdd)}
            className={`flex items-center gap-2 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors ${showAdd ? "bg-slate-600 hover:bg-slate-500" : "bg-blue-600 hover:bg-blue-500"}`}>
            <Plus className="h-4 w-4" />
            {showAdd ? "Cancelar" : "Agregar fuente"}
          </button>
        </div>
      </div>

      {showAdd && <AddScraperWizard onDone={() => { setShowAdd(false); loadConfigs() }} />}

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Fuentes activas", value: activeCount, icon: <TrendingUp className="h-4 w-4 text-green-400" /> },
          { label: "Total configuradas", value: configs.length, icon: <Globe className="h-4 w-4 text-blue-400" /> },
          { label: "Autos (último scrape)", value: totalCars, icon: <CheckCircle2 className="h-4 w-4 text-purple-400" /> },
        ].map(({ label, value, icon }) => (
          <div key={label} className="bg-slate-800 rounded-xl p-3 flex items-center gap-3">
            {icon}
            <div>
              <p className="text-lg font-bold text-white">{value}</p>
              <p className="text-xs text-slate-400">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Scraper list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-24 bg-slate-800 rounded-xl animate-pulse" />)}
        </div>
      ) : (
        <div className="space-y-3">
          {configs.map(cfg => {
            const isActive = (cfg.pages_to_scrape ?? 0) > 0
            const isMl = cfg.sources?.slug === "mercadolibre"
            const qr = quickResults[cfg.source_id]

            return (
              <div key={cfg.id}
                className={`bg-slate-800 border rounded-2xl p-4 transition-all ${isActive ? "border-slate-700 hover:border-slate-500" : "border-slate-700/50 opacity-60"}`}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  {/* Left info */}
                  <button onClick={() => setSelected(cfg)}
                    className="flex items-center gap-3 text-left flex-1 min-w-0 group">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${isActive ? "bg-blue-500/20" : "bg-slate-700"}`}>
                      <Globe className={`h-4 w-4 ${isActive ? "text-blue-400" : "text-slate-500"}`} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-semibold text-white group-hover:text-blue-300 transition-colors">
                          {cfg.sources?.name}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${isActive ? "bg-green-500/20 text-green-400" : "bg-slate-700 text-slate-400"}`}>
                          {isActive ? "Activo" : "Inactivo"}
                        </span>
                        {isMl && <span className="text-[10px] bg-blue-500/20 text-blue-400 px-1.5 py-0.5 rounded-full">HTML</span>}
                      </div>
                      <p className="text-xs text-slate-500 truncate mt-0.5">{cfg.listing_url}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-slate-500 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatRelativeTime(cfg.sources?.last_scraped_at)}
                        </span>
                        {cfg.sources?.last_scrape_count != null && cfg.sources.last_scrape_count > 0 && (
                          <span className="text-xs text-slate-400">
                            {cfg.sources.last_scrape_count} autos
                          </span>
                        )}
                        <span className="text-xs text-slate-600 font-mono hidden md:block truncate max-w-[14rem]">
                          {cfg.listing_selector?.slice(0, 35)}
                        </span>
                      </div>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-500 group-hover:text-white group-hover:translate-x-0.5 transition-all ml-1 shrink-0" />
                  </button>

                  {/* Right: Run button */}
                  {isActive && (
                    <div className="shrink-0" onClick={e => e.stopPropagation()}>
                      <RunButton
                        sourceSlug={cfg.sources?.slug}
                        sourceId={cfg.source_id}
                        pagesCount={cfg.pages_to_scrape || 1}
                        delayMs={cfg.request_delay_ms || 2000}
                        onDone={result => setQuickResults(prev => ({ ...prev, [cfg.source_id]: result }))}
                      />
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ML info box */}
      <div className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 text-sm text-slate-300">
        <p className="font-semibold mb-1 flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-blue-400" /> MercadoLibre usa scraping HTML
        </p>
        <p className="text-xs text-slate-400">
          Scraper las páginas de listado de <code className="font-mono bg-slate-700 px-1 rounded">autos.mercadolibre.com.ar/tucuman/</code> — extrae datos via JSON-LD embebido o selectores CSS. Hasta 960 autos por ejecución (20 páginas × 48 items).
        </p>
      </div>
    </div>
  )
}
