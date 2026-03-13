"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { X, ChevronDown, SlidersHorizontal } from "lucide-react"
import { FUEL_TYPES, TRANSMISSIONS } from "@/lib/constants"
import { type BrandCount, type ModelCount, type Source } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"

const inputCls = "w-full bg-white/5 border border-white/[0.08] text-white placeholder:text-white/30 rounded-xl px-3 py-2.5 text-sm focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
const selectCls = "w-full bg-white/5 border border-white/[0.08] text-white rounded-xl px-3 py-2.5 text-sm focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all appearance-none cursor-pointer"
const labelCls = "block text-white/50 text-[10px] font-bold mb-1.5 uppercase tracking-widest"

const FILTER_KEYS = ["brand", "model", "year_min", "year_max", "price_min", "price_max", "fuel_type", "transmission", "source_id", "currency"] as const

export function FilterSidebar({ sources }: { sources: Source[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [brands, setBrands] = useState<BrandCount[]>([])
  const [models, setModels] = useState<ModelCount[]>([])

  const currentBrand = searchParams.get("brand") || ""
  const currentModel = searchParams.get("model") || ""

  const activeCount = FILTER_KEYS.filter((k) => searchParams.get(k)).length

  useEffect(() => {
    const supabase = createClient()
    supabase.rpc("get_brands").then(({ data }) => {
      if (data) setBrands(data)
    })
  }, [])

  useEffect(() => {
    if (currentBrand) {
      const supabase = createClient()
      supabase.rpc("get_models", { p_brand: currentBrand }).then(({ data }) => {
        if (data) setModels(data)
      })
    } else {
      setModels([])
    }
  }, [currentBrand])

  const updateFilter = useCallback((key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== "all") {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    if (key === "brand") params.delete("model")
    params.set("page", "1")
    router.push(`/buscar?${params.toString()}`)
  }, [router, searchParams])

  const clearFilters = () => {
    const query = searchParams.get("query")
    router.push(query ? `/buscar?query=${query}` : "/buscar")
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-slate-400" />
          <h3 className="font-semibold text-white text-sm">Filtros</h3>
          {activeCount > 0 && (
            <span className="bg-blue-500/20 text-blue-400 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              {activeCount}
            </span>
          )}
        </div>
        {activeCount > 0 && (
          <button
            onClick={clearFilters}
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <X className="h-3 w-3" />
            Limpiar ({activeCount})
          </button>
        )}
      </div>

      <div className="space-y-4">
        {/* Divider */}
        <div className="h-px bg-white/[0.05]" />

        <div>
          <label className={labelCls}>Marca</label>
          <div className="relative">
            <select
              value={currentBrand || "all"}
              onChange={(e) => updateFilter("brand", e.target.value)}
              className={selectCls}
            >
              <option value="all">Todas las marcas</option>
              {brands.map((b) => (
                <option key={b.brand} value={b.brand}>
                  {b.brand} ({b.count})
                </option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
          </div>
        </div>

        {currentBrand && models.length > 0 && (
          <div>
            <label className={labelCls}>Modelo</label>
            <div className="relative">
              <select
                value={currentModel || "all"}
                onChange={(e) => updateFilter("model", e.target.value)}
                className={selectCls}
              >
                <option value="all">Todos los modelos</option>
                {models.map((m) => (
                  <option key={m.model} value={m.model}>
                    {m.model} ({m.count})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
            </div>
          </div>
        )}

        <div className="h-px bg-white/[0.05]" />

        <div>
          <label className={labelCls}>Año</label>
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="Desde"
              aria-label="Año desde"
              defaultValue={searchParams.get("year_min") || ""}
              onBlur={(e) => updateFilter("year_min", e.target.value)}
              className={inputCls}
            />
            <input
              type="number"
              placeholder="Hasta"
              aria-label="Año hasta"
              defaultValue={searchParams.get("year_max") || ""}
              onBlur={(e) => updateFilter("year_max", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label className={labelCls}>Precio</label>
          <div className="flex gap-2">
            <input
              type="number"
              placeholder="Mín"
              aria-label="Precio mínimo"
              defaultValue={searchParams.get("price_min") || ""}
              onBlur={(e) => updateFilter("price_min", e.target.value)}
              className={inputCls}
            />
            <input
              type="number"
              placeholder="Máx"
              aria-label="Precio máximo"
              defaultValue={searchParams.get("price_max") || ""}
              onBlur={(e) => updateFilter("price_max", e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="h-px bg-white/[0.05]" />

        <div>
          <label className={labelCls}>Moneda</label>
          <div className="relative">
            <select
              value={searchParams.get("currency") || "all"}
              onChange={(e) => updateFilter("currency", e.target.value)}
              className={selectCls}
            >
              <option value="all">Todas</option>
              <option value="ARS">Pesos (ARS)</option>
              <option value="USD">Dólares (USD)</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className={labelCls}>Combustible</label>
          <div className="relative">
            <select
              value={searchParams.get("fuel_type") || "all"}
              onChange={(e) => updateFilter("fuel_type", e.target.value)}
              className={selectCls}
            >
              <option value="all">Todos</option>
              {FUEL_TYPES.map((f) => (
                <option key={f} value={f}>{f}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className={labelCls}>Transmisión</label>
          <div className="relative">
            <select
              value={searchParams.get("transmission") || "all"}
              onChange={(e) => updateFilter("transmission", e.target.value)}
              className={selectCls}
            >
              <option value="all">Todas</option>
              {TRANSMISSIONS.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
          </div>
        </div>

        <div>
          <label className={labelCls}>Fuente</label>
          <div className="relative">
            <select
              value={searchParams.get("source_id") || "all"}
              onChange={(e) => updateFilter("source_id", e.target.value)}
              className={selectCls}
            >
              <option value="all">Todas las fuentes</option>
              {sources.map((s) => (
                <option key={s.id} value={String(s.id)}>{s.name}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 pointer-events-none" />
          </div>
        </div>
      </div>
    </div>
  )
}
