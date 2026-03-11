import { createClient } from "@/lib/supabase/server"
import { SOURCE_COLORS } from "@/lib/constants"
import { CheckCircle, AlertCircle, Clock, ExternalLink, Globe, Car } from "lucide-react"
import Link from "next/link"
import { formatDate } from "@/lib/utils"

export const revalidate = 300

export default async function FuentesPage() {
  const supabase = await createClient()
  const { data: sources } = await supabase
    .from("sources")
    .select("*")
    .order("last_scrape_count", { ascending: false })

  const totalAutos = sources?.reduce((acc, s) => acc + (s.last_scrape_count || 0), 0) || 0

  const statusInfo = (status: string | null) => {
    if (status === "success") return { icon: CheckCircle, label: "Activo", cls: "text-green-600 bg-green-50 border-green-200" }
    if (status === "error") return { icon: AlertCircle, label: "Error", cls: "text-red-600 bg-red-50 border-red-200" }
    if (status === "running") return { icon: Clock, label: "Scrapeando", cls: "text-yellow-600 bg-yellow-50 border-yellow-200" }
    return { icon: Globe, label: "Sin datos", cls: "text-slate-500 bg-slate-50 border-slate-200" }
  }

  return (
    <>
      {/* Hero */}
      <section className="bg-[#0f172a] text-white py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">Fuentes de datos</h1>
          <p className="text-slate-400 mb-6">
            Recopilamos autos de {sources?.length || 0} sitios web de venta en Tucumán.
          </p>
          <div className="flex flex-wrap gap-6 text-sm">
            <div>
              <p className="text-2xl font-bold text-white">{totalAutos.toLocaleString("es-AR")}</p>
              <p className="text-slate-400">autos totales</p>
            </div>
            <div className="w-px bg-slate-700" />
            <div>
              <p className="text-2xl font-bold text-white">{sources?.filter(s => s.is_active).length || 0}</p>
              <p className="text-slate-400">fuentes activas</p>
            </div>
            <div className="w-px bg-slate-700" />
            <div>
              <p className="text-2xl font-bold text-white">6h</p>
              <p className="text-slate-400">frecuencia de actualización</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sources grid */}
      <section className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sources?.map((source) => {
            const color = SOURCE_COLORS[source.slug] || "#666"
            const { icon: StatusIcon, label: statusLabel, cls: statusCls } = statusInfo(source.last_scrape_status)
            const percentage = totalAutos > 0 ? Math.round(((source.last_scrape_count || 0) / totalAutos) * 100) : 0

            return (
              <div key={source.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                {/* Color header */}
                <div className="h-2 w-full" style={{ backgroundColor: color }} />
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                        style={{ backgroundColor: color }}
                      >
                        <span style={{ color: color === "#FFE600" ? "#000" : "#fff" }}>
                          {source.name.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800">{source.name}</h3>
                        <p className="text-xs text-slate-400 truncate max-w-[150px]">{source.base_url}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusCls}`}>
                      <StatusIcon className="h-3 w-3" />
                      {statusLabel}
                    </span>
                  </div>

                  {/* Stats */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500 flex items-center gap-1.5">
                        <Car className="h-3.5 w-3.5" />
                        Autos indexados
                      </span>
                      <span className="font-bold text-slate-800">{(source.last_scrape_count || 0).toLocaleString("es-AR")}</span>
                    </div>

                    {/* Progress bar */}
                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Participación</span>
                        <span>{percentage}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${percentage}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>

                    {source.last_scraped_at && (
                      <p className="text-xs text-slate-400 flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Actualizado: {formatDate(source.last_scraped_at)}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/buscar?source_id=${source.id}`}
                      className="flex-1 text-center text-sm py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg font-medium transition-colors border border-slate-200"
                    >
                      Ver autos
                    </Link>
                    <Link
                      href={source.base_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-sm py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg font-medium transition-colors border border-slate-200"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Ir al sitio
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </>
  )
}
