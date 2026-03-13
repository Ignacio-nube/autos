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

  const statusInfo = (status: string | null, count: number | null) => {
    if (!count || count === 0) return { icon: Globe, label: "Sin datos aún", cls: "text-slate-500 bg-slate-500/10 border-slate-500/20" }
    if (status === "success") return { icon: CheckCircle, label: "Activo", cls: "text-green-400 bg-green-500/10 border-green-500/20" }
    if (status === "error") return { icon: AlertCircle, label: "Error", cls: "text-red-400 bg-red-500/10 border-red-500/20" }
    if (status === "running") return { icon: Clock, label: "Scrapeando", cls: "text-yellow-400 bg-yellow-500/10 border-yellow-500/20" }
    return { icon: Globe, label: "Sin datos aún", cls: "text-slate-500 bg-slate-500/10 border-slate-500/20" }
  }

  return (
    <div className="min-h-screen bg-[#0a0e1a]">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.06] bg-[#0d1117]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(59,130,246,0.08),transparent)]" />
        <div className="relative container mx-auto px-4 py-12">
          <h1 className="text-3xl md:text-4xl font-bold text-white mb-2">Fuentes de datos</h1>
          <p className="text-slate-400 mb-8">
            Recopilamos autos de {sources?.length || 0} sitios web de venta en Tucumán.
          </p>
          <div className="flex flex-wrap items-center gap-8">
            <div>
              <p className="text-3xl font-bold text-white">{totalAutos.toLocaleString("es-AR")}</p>
              <p className="text-slate-500 text-sm mt-0.5">autos totales</p>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div>
              <p className="text-3xl font-bold text-white">{sources?.filter(s => s.is_active).length || 0}</p>
              <p className="text-slate-500 text-sm mt-0.5">fuentes activas</p>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div>
              <p className="text-3xl font-bold text-white">6h</p>
              <p className="text-slate-500 text-sm mt-0.5">frecuencia de actualización</p>
            </div>
          </div>
        </div>
      </section>

      {/* Sources grid */}
      <section className="container mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sources?.map((source) => {
            const color = SOURCE_COLORS[source.slug] || "#3b82f6"
            const hasData = source.last_scrape_count && source.last_scrape_count > 0
            const { icon: StatusIcon, label: statusLabel, cls: statusCls } = statusInfo(source.last_scrape_status, source.last_scrape_count)
            const percentage = totalAutos > 0 ? Math.round(((source.last_scrape_count || 0) / totalAutos) * 100) : 0

            return (
              <div
                key={source.id}
                className={`bg-[#111827] border border-white/[0.08] rounded-2xl overflow-hidden transition-all duration-300 hover:border-white/15 ${!hasData ? "opacity-60" : ""}`}
              >
                {/* Color accent top bar */}
                <div className="h-1 w-full" style={{ backgroundColor: color }} />

                <div className="p-6">
                  <div className="flex items-start justify-between mb-5">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-lg shrink-0"
                        style={{ backgroundColor: color + "25" }}
                      >
                        <span style={{ color }}>{source.name.charAt(0)}</span>
                      </div>
                      <div>
                        <h3 className="font-bold text-white text-sm">{source.name}</h3>
                        <p className="text-xs text-slate-500 truncate max-w-[160px] mt-0.5">{source.base_url}</p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${statusCls} shrink-0`}>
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
                      <span className="font-bold text-white">{(source.last_scrape_count || 0).toLocaleString("es-AR")}</span>
                    </div>

                    {/* Progress bar */}
                    <div>
                      <div className="flex justify-between text-xs text-slate-600 mb-1.5">
                        <span>Participación</span>
                        <span>{percentage}%</span>
                      </div>
                      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-700"
                          style={{ width: `${percentage}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>

                    {source.last_scraped_at && (
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Clock className="h-3 w-3" />
                        Actualizado: {formatDate(source.last_scraped_at)}
                      </p>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="mt-5 flex gap-2">
                    <Link
                      href={`/buscar?source_id=${source.id}`}
                      className="flex-1 text-center text-xs py-2 px-3 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg font-medium transition-colors border border-white/5 hover:border-white/10"
                    >
                      Ver autos
                    </Link>
                    <Link
                      href={source.base_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 text-xs py-2 px-3 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg font-medium transition-colors border border-white/5 hover:border-white/10"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Ir al sitio
                    </Link>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
