import { createClient } from "@/lib/supabase/server"
import { CheckCircle, AlertCircle, Clock } from "lucide-react"
import { formatDate } from "@/lib/utils"
import Link from "next/link"

interface PageProps {
  searchParams: Promise<{ page?: string }>
}

export const revalidate = 0

export default async function AdminLogsPage({ searchParams }: PageProps) {
  const sp = await searchParams
  const page = parseInt(sp.page || "1")
  const perPage = 50
  const offset = (page - 1) * perPage
  const supabase = await createClient()

  const { data: logs, count } = await supabase
    .from("scrape_logs")
    .select("*, sources(name, slug)", { count: "exact" })
    .order("started_at", { ascending: false })
    .range(offset, offset + perPage - 1)

  const totalPages = Math.ceil((count || 0) / perPage)

  const statusCell = (status: string) => {
    if (status === "success") return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700"><CheckCircle className="h-3 w-3" />Exitoso</span>
    if (status === "error") return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700"><AlertCircle className="h-3 w-3" />Error</span>
    return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700"><Clock className="h-3 w-3" />Ejecutando</span>
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Logs de scraping</h1>
        <p className="text-slate-500 mt-1">{(count || 0).toLocaleString("es-AR")} ejecuciones registradas.</p>
      </div>

      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Fuente</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Encontrados</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Nuevos</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Actualizados</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Iniciado</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Duración</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs?.map((log) => {
                const source = log.sources as unknown as { name: string } | null
                const duration = log.finished_at && log.started_at
                  ? Math.round((new Date(log.finished_at).getTime() - new Date(log.started_at).getTime()) / 1000)
                  : null
                return (
                  <tr key={log.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-800">{source?.name || "—"}</td>
                    <td className="px-4 py-3">{statusCell(log.status)}</td>
                    <td className="px-4 py-3 text-right text-slate-600">{log.listings_found ?? "—"}</td>
                    <td className="px-4 py-3 text-right text-green-600 font-medium">{log.listings_new ?? "—"}</td>
                    <td className="px-4 py-3 text-right text-blue-600">{log.listings_updated ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatDate(log.started_at)}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{duration != null ? `${duration}s` : "—"}</td>
                    <td className="px-4 py-3 text-xs text-red-500 max-w-xs truncate">{log.error_message || "—"}</td>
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
              {page > 1 && <Link href={`/admin/logs?page=${page - 1}`} className="px-3 py-1.5 rounded-lg border hover:bg-slate-50 text-slate-600">← Anterior</Link>}
              {page < totalPages && <Link href={`/admin/logs?page=${page + 1}`} className="px-3 py-1.5 rounded-lg border hover:bg-slate-50 text-slate-600">Siguiente →</Link>}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
