"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useState } from "react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { X } from "lucide-react"
import { FUEL_TYPES, TRANSMISSIONS } from "@/lib/constants"
import { type BrandCount, type ModelCount, type Source } from "@/lib/types"
import { createClient } from "@/lib/supabase/client"

export function FilterSidebar({ sources }: { sources: Source[] }) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [brands, setBrands] = useState<BrandCount[]>([])
  const [models, setModels] = useState<ModelCount[]>([])

  const currentBrand = searchParams.get("brand") || ""
  const currentModel = searchParams.get("model") || ""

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
    if (key === "brand") {
      params.delete("model")
    }
    params.set("page", "1")
    router.push(`/buscar?${params.toString()}`)
  }, [router, searchParams])

  const clearFilters = () => {
    const query = searchParams.get("query")
    router.push(query ? `/buscar?query=${query}` : "/buscar")
  }

  const hasFilters = searchParams.get("brand") || searchParams.get("model") || searchParams.get("year_min") ||
    searchParams.get("year_max") || searchParams.get("price_min") || searchParams.get("price_max") ||
    searchParams.get("fuel_type") || searchParams.get("transmission") || searchParams.get("source_id") ||
    searchParams.get("currency")

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Filtros</h3>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="text-xs">
            <X className="h-3 w-3 mr-1" /> Limpiar
          </Button>
        )}
      </div>

      <div className="space-y-3">
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Marca</label>
          <Select value={currentBrand || "all"} onValueChange={(v) => updateFilter("brand", v)}>
            <SelectTrigger><SelectValue placeholder="Todas las marcas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las marcas</SelectItem>
              {brands.map((b) => (
                <SelectItem key={b.brand} value={b.brand}>{b.brand} ({b.count})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {currentBrand && models.length > 0 && (
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-1 block">Modelo</label>
            <Select value={currentModel || "all"} onValueChange={(v) => updateFilter("model", v)}>
              <SelectTrigger><SelectValue placeholder="Todos los modelos" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los modelos</SelectItem>
                {models.map((m) => (
                  <SelectItem key={m.model} value={m.model}>{m.model} ({m.count})</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Año</label>
          <div className="flex gap-2">
            <Input type="number" placeholder="Desde" defaultValue={searchParams.get("year_min") || ""}
              onBlur={(e) => updateFilter("year_min", e.target.value)} className="h-9" />
            <Input type="number" placeholder="Hasta" defaultValue={searchParams.get("year_max") || ""}
              onBlur={(e) => updateFilter("year_max", e.target.value)} className="h-9" />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Precio</label>
          <div className="flex gap-2">
            <Input type="number" placeholder="Mín" defaultValue={searchParams.get("price_min") || ""}
              onBlur={(e) => updateFilter("price_min", e.target.value)} className="h-9" />
            <Input type="number" placeholder="Máx" defaultValue={searchParams.get("price_max") || ""}
              onBlur={(e) => updateFilter("price_max", e.target.value)} className="h-9" />
          </div>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Moneda</label>
          <Select value={searchParams.get("currency") || "all"} onValueChange={(v) => updateFilter("currency", v)}>
            <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              <SelectItem value="ARS">Pesos (ARS)</SelectItem>
              <SelectItem value="USD">Dólares (USD)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Combustible</label>
          <Select value={searchParams.get("fuel_type") || "all"} onValueChange={(v) => updateFilter("fuel_type", v)}>
            <SelectTrigger><SelectValue placeholder="Todos" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {FUEL_TYPES.map((f) => (
                <SelectItem key={f} value={f}>{f}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Transmisión</label>
          <Select value={searchParams.get("transmission") || "all"} onValueChange={(v) => updateFilter("transmission", v)}>
            <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {TRANSMISSIONS.map((t) => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Fuente</label>
          <Select value={searchParams.get("source_id") || "all"} onValueChange={(v) => updateFilter("source_id", v)}>
            <SelectTrigger><SelectValue placeholder="Todas" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas las fuentes</SelectItem>
              {sources.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  )
}
