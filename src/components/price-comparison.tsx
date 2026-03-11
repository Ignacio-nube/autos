"use client"

import { useState, useEffect } from "react"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { type PriceComparison as PriceComparisonType, type BrandCount, type ModelCount } from "@/lib/types"
import { formatPrice } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <Select value={brand} onValueChange={setBrand}>
          <SelectTrigger className="w-[200px]"><SelectValue placeholder="Seleccionar marca" /></SelectTrigger>
          <SelectContent>
            {brands.map((b) => (
              <SelectItem key={b.brand} value={b.brand}>{b.brand} ({b.count})</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {models.length > 0 && (
          <Select value={model} onValueChange={setModel}>
            <SelectTrigger className="w-[200px]"><SelectValue placeholder="Todos los modelos" /></SelectTrigger>
            <SelectContent>
              {models.map((m) => (
                <SelectItem key={m.model} value={m.model}>{m.model} ({m.count})</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Input type="number" placeholder="Año desde" value={yearMin} onChange={(e) => setYearMin(e.target.value)} className="w-[120px]" />
        <Input type="number" placeholder="Año hasta" value={yearMax} onChange={(e) => setYearMax(e.target.value)} className="w-[120px]" />
        <Button onClick={search} disabled={!brand || loading} className="bg-[#4361ee] hover:bg-[#3a56d4]">
          {loading ? "Cargando..." : "Comparar"}
        </Button>
      </div>

      {data && data.length > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 px-3">Fuente</th>
                  <th className="text-right py-2 px-3">Cantidad</th>
                  <th className="text-right py-2 px-3">Mínimo</th>
                  <th className="text-right py-2 px-3">Promedio</th>
                  <th className="text-right py-2 px-3">Mediana</th>
                  <th className="text-right py-2 px-3">Máximo</th>
                </tr>
              </thead>
              <tbody>
                {data.map((d) => (
                  <tr key={`${d.source_slug}-${d.currency}`} className="border-b">
                    <td className="py-2 px-3 font-medium">{d.source_name}</td>
                    <td className="text-right py-2 px-3">{d.count}</td>
                    <td className="text-right py-2 px-3">{formatPrice(d.min_price, d.currency)}</td>
                    <td className="text-right py-2 px-3">{formatPrice(d.avg_price, d.currency)}</td>
                    <td className="text-right py-2 px-3">{formatPrice(d.median_price, d.currency)}</td>
                    <td className="text-right py-2 px-3">{formatPrice(d.max_price, d.currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="source_name" fontSize={12} />
              <YAxis fontSize={12} tickFormatter={(v) => `$${(v/1000000).toFixed(1)}M`} />
              <Tooltip formatter={(value, name) => [formatPrice(Number(value), data[0]?.currency || 'ARS'), name === 'avg_price' ? 'Promedio' : name === 'min_price' ? 'Mínimo' : 'Máximo']} />
              <Bar dataKey="min_price" fill="#93c5fd" name="Mínimo" />
              <Bar dataKey="avg_price" fill="#4361ee" name="Promedio" />
              <Bar dataKey="max_price" fill="#1e3a8a" name="Máximo" />
            </BarChart>
          </ResponsiveContainer>
        </>
      )}

      {data && data.length === 0 && (
        <p className="text-center text-muted-foreground py-8">No se encontraron resultados para esta búsqueda.</p>
      )}
    </div>
  )
}
