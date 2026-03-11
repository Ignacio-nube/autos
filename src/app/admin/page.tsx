import { createClient } from "@/lib/supabase/server"
import { StatCard } from "@/components/admin/stat-card"
import { Car, Globe, Activity, TrendingUp, AlertCircle, CheckCircle, Clock } from "lucide-react"
import { formatDate } from "@/lib/utils"

export const revalidate = 60

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  // Fetch stats
  const [
    { count: totalCars },
    { count: activeCars },
    { count: totalSources },
    { data: sources },
    { data: recentLogs },
  ] = await Promise.all([
    supabase.from("cars").select("*", { count: "exact", head: true }),
    supabase.from("cars").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("sources").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("sources").select("*").order("name"),
    supabase.from("scrape_logs").select("*, sources(name, slug)").order("started_at", { ascending: false }).limit(10),
  ])

  // Today's new cars
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const { count: newToday } = await supabase
    .from("cars")
    .select("*", { count: "exact", head: true })
    .gte("first_seen_at", today.toISOString())

  const statusIcon = (status: string | null) => {
    if (status === "success") return <span className="inline-flex items-center gap-1 text-green-600 text-xs font-medium"><CheckCircle className="h-3 w-3" />OK</span>
    if (status === "error") return <span className="inline-flex items-center gap-1 text-red-500 text-xs font-medium"><AlertCircle className="h-3 w-3" />Error</span>
    if (status === "running") return <span className="inline-flex items-center gap-1 text-yellow-500 text-xs font-medium"><Clock className="h-3 w-3" />Ejecutando</span>
    return <span className="text-slate-400 text-xs">—</span>
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 mt-1">Estado general del agregador de autos.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8">
        <StatCard title="Autos activos" value={(activeCars || 0).toLocaleString("es-AR")} subtitle={`${(totalCars || 0).toLocaleString("es-AR")} totales`} icon={Car} color="blue" />
        <StatCard title="Nuevos hoy" value={(newToday || 0).toLocaleString("es-AR")} subtitle="desde medianoche" icon={TrendingUp} color="green" />
        <StatCard title="Fuentes activas" value={totalSources || 0} subtitle="de 6 fuentes" icon={Globe} color="purple" />
        <StatCard title="Última ejecución" value={recentLogs?.[0] ? (recentLogs[0].status === "success" ? "OK" : recentLogs[0].status === "error" ? "Error" : "—") : "—"} subtitle={recentLogs?.[0]?.finished_at ? formatDate(recentLogs[0].finished_at) : "Sin datos"} icon={Activity} color={recentLogs?.[0]?.status === "success" ? "green" : recentLogs?.[0]?.status === "error" ? "red" : "blue"} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Sources Status */}
        <div className="bg-white rounded-xl border shadow-sm">
          <div className="px-6 py-4 border-b">
            <h2 className="font-semibold text-slate-800">Estado de fuentes</h2>
          </div>
          <div className="divide-y">
            {sources?.map((source) => (
              <div key={source.id} className="flex items-center justify-between px-6 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-800">{source.name}</p>
                  <p className="text-xs text-slate-400">
                    {source.last_scraped_at ? `Último: ${formatDate(source.last_scraped_at)}` : "Sin scraping aún"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{(source.last_scrape_count || 0).toLocaleString("es-AR")} autos</span>
                  {statusIcon(source.last_scrape_status)}
                  <span className={`w-2 h-2 rounded-full ${source.is_active ? "bg-green-400" : "bg-slate-300"}`} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Logs */}
        <div className="bg-white rounded-xl border shadow-sm">
          <div className="px-6 py-4 border-b">
            <h2 className="font-semibold text-slate-800">Logs recientes</h2>
          </div>
          <div className="divide-y">
            {recentLogs?.map((log) => {
              const src = log.sources as unknown as { name: string; slug: string } | null
              return (
                <div key={log.id} className="flex items-center justify-between px-6 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{src?.name || "—"}</p>
                    <p className="text-xs text-slate-400">{formatDate(log.started_at)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {log.listings_found != null && (
                      <span className="text-xs text-slate-500">{log.listings_found} encontrados</span>
                    )}
                    {statusIcon(log.status)}
                  </div>
                </div>
              )
            })}
            {(!recentLogs || recentLogs.length === 0) && (
              <p className="px-6 py-8 text-sm text-slate-400 text-center">No hay logs aún.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
