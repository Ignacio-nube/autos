"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { X } from "lucide-react"
import { type Source } from "@/lib/types"

interface ActiveFilterPillsProps {
  sources: Source[]
}

const FILTER_LABELS: Record<string, string> = {
  brand: "Marca",
  model: "Modelo",
  year_min: "Año desde",
  year_max: "Año hasta",
  price_min: "Precio mín",
  price_max: "Precio máx",
  fuel_type: "Combustible",
  transmission: "Transmisión",
  currency: "Moneda",
  source_id: "Fuente",
}

function formatValue(key: string, value: string, sources: Source[]): string {
  if (key === "source_id") {
    const source = sources.find((s) => String(s.id) === value)
    return source?.name || value
  }
  if (key === "currency") return value === "ARS" ? "Pesos" : "Dólares"
  if (key === "price_min" || key === "price_max") {
    return `$ ${Number(value).toLocaleString("es-AR")}`
  }
  return value
}

export function ActiveFilterPills({ sources }: ActiveFilterPillsProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const activeFilters = Array.from(searchParams.entries()).filter(
    ([key]) => key in FILTER_LABELS
  )

  if (activeFilters.length === 0) return null

  const removeFilter = (key: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete(key)
    if (key === "brand") params.delete("model")
    params.set("page", "1")
    router.push(`/buscar?${params.toString()}`)
  }

  const clearAll = () => {
    const query = searchParams.get("query")
    router.push(query ? `/buscar?query=${encodeURIComponent(query)}` : "/buscar")
  }

  return (
    <div className="flex flex-wrap items-center gap-2 mb-5">
      {activeFilters.map(([key, value]) => (
        <button
          key={key}
          onClick={() => removeFilter(key)}
          className="inline-flex items-center gap-1.5 bg-blue-500/10 hover:bg-blue-500/20 border border-blue-500/25 text-blue-300 text-xs font-medium px-3 py-1.5 rounded-full transition-all group"
        >
          <span className="text-blue-400/60 font-normal">{FILTER_LABELS[key]}:</span>
          {formatValue(key, value, sources)}
          <X className="h-3 w-3 text-blue-400/60 group-hover:text-blue-300 transition-colors" />
        </button>
      ))}
      {activeFilters.length > 1 && (
        <button
          onClick={clearAll}
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1.5"
        >
          <X className="h-3 w-3" />
          Limpiar todo
        </button>
      )}
    </div>
  )
}
