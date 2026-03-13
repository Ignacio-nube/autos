"use client"

import { useState } from "react"
import { Play, Power, CheckCircle, AlertCircle, Clock, Globe } from "lucide-react"
import { type Source } from "@/lib/types"
import { formatDate } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"

export function SourcesManager({ sources: initialSources }: { sources: Source[] }) {
  const [sources, setSources] = useState(initialSources)
  const [loading, setLoading] = useState<Record<number, string>>({})

  const triggerScrape = async (source: Source) => {
    setLoading(prev => ({ ...prev, [source.id]: "scraping" }))
    try {
      const res = await fetch("/api/admin/trigger-scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: source.slug, source_id: source.id }),
      })
      const data = await res.json()
      if (data.success) {
        setSources(prev => prev.map(s => s.id === source.id ? { ...s, last_scrape_status: "success", last_scrape_count: data.found || s.last_scrape_count, last_scraped_at: new Date().toISOString() } : s))
      }
    } catch (e) {
      console.error(e)
    }
    setLoading(prev => { const n = { ...prev }; delete n[source.id]; return n })
  }

  const toggleSource = async (source: Source) => {
    setLoading(prev => ({ ...prev, [source.id]: "toggling" }))
    const newActive = !source.is_active
    await fetch("/api/admin/toggle-source", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId: source.id, isActive: newActive }),
    })
    setSources(prev => prev.map(s => s.id === source.id ? { ...s, is_active: newActive } : s))
    setLoading(prev => { const n = { ...prev }; delete n[source.id]; return n })
  }

  const statusBadge = (status: string | null) => {
    if (status === "success") return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700"><CheckCircle className="h-3 w-3" />Exitoso</span>
    if (status === "error") return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700"><AlertCircle className="h-3 w-3" />Error</span>
    if (status === "running") return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700"><Clock className="h-3 w-3" />Ejecutando</span>
    return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500">Sin datos</span>
  }

  return (
    <div className="grid gap-4">
      {sources.map((source) => {
        const color = SOURCE_COLORS[source.slug] || "#666"
        const isLoading = !!loading[source.id]
        return (
          <div key={source.id} className="bg-white rounded-xl border shadow-sm p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + "20" }}>
                  <Globe className="h-5 w-5" style={{ color }} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-slate-800">{source.name}</h3>
                    <span className={`w-2 h-2 rounded-full ${source.is_active ? "bg-green-400" : "bg-slate-300"}`} />
                    {!source.is_active && <span className="text-xs text-slate-400">(inactiva)</span>}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">{source.base_url}</p>
                  <div className="flex items-center gap-3 mt-2 flex-wrap">
                    {statusBadge(source.last_scrape_status)}
                    <span className="text-xs text-slate-500">
                      {source.last_scrape_count != null ? `${source.last_scrape_count.toLocaleString("es-AR")} autos` : "—"}
                    </span>
                    {source.last_scraped_at && (
                      <span className="text-xs text-slate-400">Último: {formatDate(source.last_scraped_at)}</span>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggleSource(source)}
                  disabled={isLoading}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${
                    source.is_active
                      ? "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      : "bg-green-100 text-green-700 hover:bg-green-200"
                  }`}
                >
                  <Power className="h-4 w-4" />
                  {source.is_active ? "Desactivar" : "Activar"}
                </button>
                <button
                  onClick={() => triggerScrape(source)}
                  disabled={isLoading || !source.is_active}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-[#4361ee] text-white hover:bg-[#3a56d4] transition-colors disabled:opacity-50"
                >
                  <Play className="h-4 w-4" />
                  {loading[source.id] === "scraping" ? "Ejecutando..." : "Trigger scraping"}
                </button>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
