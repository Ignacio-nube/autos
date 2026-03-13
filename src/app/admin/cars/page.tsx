import { createClient } from "@/lib/supabase/server"
import { formatPrice, formatMileage, formatDate } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"
import { ToggleFeaturedBtn } from "@/components/admin/toggle-featured-btn"
import Link from "next/link"
import { ExternalLink, Star } from "lucide-react"

interface PageProps {
  searchParams: Promise<{ page?: string; brand?: string; source?: string; featured?: string }>
}

export const revalidate = 0

export default async function AdminCarsPage({ searchParams }: PageProps) {
  const sp = await searchParams
  const page = parseInt(sp.page || "1")
  const perPage = 50
  const offset = (page - 1) * perPage
  const supabase = await createClient()

  let query = supabase
    .from("cars")
    .select("*, sources(name, slug)", { count: "exact" })
    .order("last_seen_at", { ascending: false })
    .range(offset, offset + perPage - 1)

  if (sp.brand) query = query.ilike("brand", `%${sp.brand}%`)
  if (sp.featured === "1") query = query.eq("is_featured", true)

  const { data: cars, count } = await query
  const totalPages = Math.ceil((count || 0) / perPage)

  const { count: featuredCount } = await supabase
    .from("cars")
    .select("*", { count: "exact", head: true })
    .eq("is_featured", true)

  return (
    <div>
      <div className="mb-6 flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Autos</h1>
          <p className="text-slate-500 mt-1">{(count || 0).toLocaleString("es-AR")} registros totales.</p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/cars"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${!sp.featured ? "bg-[#4361ee] text-white border-[#4361ee]" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
          >
            Todos
          </Link>
          <Link
            href="/admin/cars?featured=1"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium border transition-colors ${sp.featured === "1" ? "bg-yellow-500 text-white border-yellow-500" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
          >
            <Star className="h-3.5 w-3.5" />
            Destacados ({featuredCount || 0})
          </Link>
        </div>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-slate-50 flex items-center gap-2 text-xs text-slate-500">
          <Star className="h-3.5 w-3.5 text-yellow-500 fill-yellow-400" />
          <span>Los autos con estrella amarilla aparecen como <strong>Destacados</strong> en la página principal.</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide w-8"></th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Auto</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Precio</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Año / KM</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Fuente</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Visto</th>
                <th className="px-4 py-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cars?.map((car) => {
                const source = car.sources as unknown as { name: string; slug: string } | null
                const color = SOURCE_COLORS[source?.slug || ""] || "#666"
                return (
                  <tr key={car.id} className={`hover:bg-slate-50 transition-colors ${car.is_featured ? "bg-yellow-50/40" : ""}`}>
                    <td className="px-3 py-3">
                      <ToggleFeaturedBtn carId={car.id} initialFeatured={!!car.is_featured} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {car.image_url && (
                          <img src={car.image_url} alt="" className="w-10 h-10 rounded-lg object-cover shrink-0 border border-slate-100" />
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-slate-800 line-clamp-1 max-w-xs">{car.title || `${car.brand} ${car.model} ${car.year}`}</p>
                          <p className="text-xs text-slate-400">{car.brand} {car.model}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#4361ee] whitespace-nowrap">{formatPrice(car.price, car.currency)}</td>
                    <td className="px-4 py-3 text-slate-600">
                      <span>{car.year || "—"}</span>
                      {car.mileage && <span className="text-slate-400 text-xs block">{formatMileage(car.mileage)}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 rounded text-xs font-medium" style={{ backgroundColor: color + "20", color }}>
                        {source?.name || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${car.is_active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-500"}`}>
                        {car.is_active ? "Activo" : "Inactivo"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{formatDate(car.last_seen_at)}</td>
                    <td className="px-4 py-3">
                      {car.source_url && (
                        <Link href={car.source_url} target="_blank" className="text-slate-300 hover:text-[#4361ee] transition-colors">
                          <ExternalLink className="h-4 w-4" />
                        </Link>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-4 py-3 border-t flex items-center justify-between text-sm">
            <p className="text-slate-500">Página {page} de {totalPages}</p>
            <div className="flex gap-2">
              {page > 1 && <Link href={`/admin/cars?page=${page - 1}${sp.featured ? "&featured=1" : ""}`} className="px-3 py-1.5 rounded-lg border hover:bg-slate-50 text-slate-600">← Anterior</Link>}
              {page < totalPages && <Link href={`/admin/cars?page=${page + 1}${sp.featured ? "&featured=1" : ""}`} className="px-3 py-1.5 rounded-lg border hover:bg-slate-50 text-slate-600">Siguiente →</Link>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
