import { createClient } from "@/lib/supabase/server"
import { formatPrice, formatMileage, formatDate } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"
import Link from "next/link"
import { ExternalLink } from "lucide-react"

interface PageProps {
  searchParams: Promise<{ page?: string; brand?: string; source?: string }>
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
  if (sp.source) query = query.eq("sources.slug", sp.source)

  const { data: cars, count } = await query
  const totalPages = Math.ceil((count || 0) / perPage)

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Autos</h1>
          <p className="text-slate-500 mt-1">{(count || 0).toLocaleString("es-AR")} registros totales.</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Auto</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Precio</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Año / KM</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Fuente</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Visto</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cars?.map((car) => {
                const source = car.sources as unknown as { name: string; slug: string } | null
                const color = SOURCE_COLORS[source?.slug || ""] || "#666"
                return (
                  <tr key={car.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800 line-clamp-1 max-w-xs">{car.title || `${car.brand} ${car.model} ${car.year}`}</p>
                      <p className="text-xs text-slate-400">{car.brand} {car.model}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#4361ee]">{formatPrice(car.price, car.currency)}</td>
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
                    <td className="px-4 py-3 text-xs text-slate-400">{formatDate(car.last_seen_at)}</td>
                    <td className="px-4 py-3">
                      {car.source_url && (
                        <Link href={car.source_url} target="_blank" className="text-slate-400 hover:text-[#4361ee]">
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t flex items-center justify-between text-sm">
            <p className="text-slate-500">Página {page} de {totalPages}</p>
            <div className="flex gap-2">
              {page > 1 && (
                <Link href={`/admin/cars?page=${page - 1}`} className="px-3 py-1.5 rounded-lg border hover:bg-slate-50 text-slate-600">← Anterior</Link>
              )}
              {page < totalPages && (
                <Link href={`/admin/cars?page=${page + 1}`} className="px-3 py-1.5 rounded-lg border hover:bg-slate-50 text-slate-600">Siguiente →</Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
