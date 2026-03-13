"use client"

import { useState, useEffect } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { createClient } from "@/lib/supabase/client"
import { type PriceComparison as PriceComparisonType, type BrandCount, type ModelCount } from "@/lib/types"
import { formatPrice } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"
import { Search, ChevronDown, TrendingDown, TrendingUp, BarChart2 } from "lucide-react"

const selectCls = "w-full bg-white/5 border border-white/10 text-white rounded-xl px-4 py-3 text-sm focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all appearance-none cursor-pointer"
const inputCls = "w-full bg-white/5 border border-white/10 text-white placeholder:text-white/30 rounded-xl px-4 py-3 text-sm focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"

export function PriceComparisonWidget() {
  const [brands, setBrands] = useState<BrandCount[]>([])
  const [models, setModels] = useState<ModelCount[]>([])
  const [brand, setBrand] = useState("")
  const [model, setModel] = useState("")
  const [yearMin, setYearMin] = useState("")
  const [yearMax, setYearMax] = useState("")
  const [data, setData] = useState<PriceComparisonType[] | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.rpc("get_brands").then(({ data }) => { if (data) setBrands(data) })
  }, [])

  useEffect(() => {
    if (brand) {
      const supabase = createClient()
      supabase.rpc("get_models", { p_brand: brand }).then(({ data }) => { if (data) setModels(data) })
    } else {
      setModels([])
    }
    setModel("")
  }, [brand])

  const search = async () => {
    if (!brand) return
    setLoading(true)
    const supabase = createClient()
    const params: Record<string, unknown> = { p_brand: brand }
    if (model) params.p_model = model
    if (yearMin) params.p_year_min = parseInt(yearMin)
    if (yearMax) params.p_year_max = parseInt(yearMax)
    const { data } = await supabase.rpc("get_price_comparison", params)
    setData(data)
    setLoading(false)
  }

  const minSource = data?.reduce((a, b) => a.min_price < b.min_price ? a : b)
  const maxSource = data?.reduce((a, b) => a.max_price > b.max_price ? a : b)

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="relative col-span-2 md:col-span-1">
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className={selectCls}>
            <option value="">Seleccionar marca</option>
            {brands.map((b) => <option key={b.brand} value={b.brand}>{b.brand} ({b.count})</option>)}
          </select>
          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
        </div>

        {models.length > 0 && (
          <div className="relative col-span-2 md:col-span-1">
            <select value={model} onChange={(e) => setModel(e.target.value)} className={selectCls}>
              <option value="">Todos los modelos</option>
              {models.map((m) => <option key={m.model} value={m.model}>{m.model} ({m.count})</option>)}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
          </div>
        )}

        <input type="number" placeholder="Año desde" value={yearMin} onChange={(e) => setYearMin(e.target.value)} className={inputCls} />
        <input type="number" placeholder="Año hasta" value={yearMax} onChange={(e) => setYearMax(e.target.value)} className={inputCls} />
      </div>

      <button
        onClick={search}
        disabled={!brand || loading}
        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold px-6 py-3 rounded-xl transition-all duration-200"
      >
        {loading ? (
          <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
        ) : (
          <Search className="h-4 w-4" />
        )}
        {loading ? "Buscando..." : "Comparar precios"}
      </button>

      {/* Results */}
      {data && data.length === 0 && (
        <div className="text-center py-12 text-slate-500">
          <BarChart2 className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No se encontraron resultados para esta búsqueda.</p>
        </div>
      )}

      {data && data.length > 0 && (
        <div className="space-y-6">
          {/* Summary pills */}
          {minSource && maxSource && (
            <div className="flex flex-wrap gap-3">
              <div className="flex items-center gap-2 bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-2 rounded-xl text-sm">
                <TrendingDown className="h-4 w-4" />
                <span>Más barato: <strong>{minSource.source_name}</strong> — {formatPrice(minSource.min_price, minSource.currency)}</span>
              </div>
              <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/20 text-red-400 px-4 py-2 rounded-xl text-sm">
                <TrendingUp className="h-4 w-4" />
                <span>Más caro: <strong>{maxSource.source_name}</strong> — {formatPrice(maxSource.max_price, maxSource.currency)}</span>
              </div>
            </div>
          )}

          {/* Table */}
          <div className="overflow-x-auto rounded-xl border border-white/[0.07]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.07] bg-white/[0.02]">
                  {["Fuente", "Cantidad", "Mínimo", "Promedio", "Mediana", "Máximo"].map((h) => (
                    <th key={h} className={`py-3 px-4 text-xs font-semibold text-slate-500 uppercase tracking-wide ${h === "Fuente" ? "text-left" : "text-right"}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04]">
                {data.map((d) => {
                  const color = SOURCE_COLORS[d.source_slug] || "#3b82f6"
                  return (
                    <tr key={`${d.source_slug}-${d.currency}`} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                          <span className="font-medium text-white">{d.source_name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-slate-400">{d.count}</td>
                      <td className="py-3 px-4 text-right font-semibold text-green-400">{formatPrice(d.min_price, d.currency)}</td>
                      <td className="py-3 px-4 text-right text-blue-400">{formatPrice(d.avg_price, d.currency)}</td>
                      <td className="py-3 px-4 text-right text-slate-300">{formatPrice(d.median_price, d.currency)}</td>
                      <td className="py-3 px-4 text-right text-slate-400">{formatPrice(d.max_price, d.currency)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Chart */}
          <div className="bg-white/[0.02] border border-white/[0.06] rounded-2xl p-5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-4">Comparativa visual</p>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={data} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="source_name" fontSize={11} tick={{ fill: "#64748b" }} axisLine={false} tickLine={false} />
                <YAxis fontSize={11} tick={{ fill: "#64748b" }} axisLine={false} tickLine={false} tickFormatter={(v) => `$${(v / 1000000).toFixed(1)}M`} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#111827", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", fontSize: "12px" }}
                  labelStyle={{ color: "#ffffff", fontWeight: "bold" }}
                  itemStyle={{ color: "#94a3b8" }}
                  formatter={(value, name) => [
                    formatPrice(Number(value), data[0]?.currency || "ARS"),
                    name === "min_price" ? "Mínimo" : name === "avg_price" ? "Promedio" : "Máximo",
                  ]}
                />
                <Bar dataKey="min_price" fill="#4ade80" name="min_price" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avg_price" fill="#3b82f6" name="avg_price" radius={[4, 4, 0, 0]} />
                <Bar dataKey="max_price" fill="#6366f1" name="max_price" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex items-center justify-center gap-6 mt-2">
              {[{ color: "#4ade80", label: "Mínimo" }, { color: "#3b82f6", label: "Promedio" }, { color: "#6366f1", label: "Máximo" }].map((l) => (
                <div key={l.label} className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="w-3 h-3 rounded-sm" style={{ backgroundColor: l.color }} />
                  {l.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
