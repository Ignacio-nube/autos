import { createClient } from "@/lib/supabase/server"
import { SubmissionsManager } from "@/components/admin/submissions-manager"
import { Clock, CheckCircle, XCircle, Star } from "lucide-react"

export const revalidate = 0

export default async function PublicacionesPage() {
  const supabase = await createClient()
  const { data: submissions } = await supabase
    .from("car_submissions")
    .select("*")
    .order("created_at", { ascending: false })

  const pending = submissions?.filter((s) => s.status === "pending").length || 0
  const approved = submissions?.filter((s) => s.status === "approved").length || 0
  const rejected = submissions?.filter((s) => s.status === "rejected").length || 0
  const featured = submissions?.filter((s) => s.is_featured).length || 0

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Publicaciones de particulares</h1>
        <p className="text-slate-500 mt-1">Gestioná las solicitudes de publicación enviadas desde el sitio.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="bg-white rounded-xl border shadow-sm px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Clock className="h-4 w-4 text-yellow-500" />
            <p className="text-xs text-slate-500 font-medium">Pendientes</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">{pending}</p>
          {pending > 0 && <p className="text-xs text-yellow-600 mt-0.5">Requieren revisión</p>}
        </div>
        <div className="bg-white rounded-xl border shadow-sm px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <p className="text-xs text-slate-500 font-medium">Aprobados</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">{approved}</p>
        </div>
        <div className="bg-white rounded-xl border shadow-sm px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <XCircle className="h-4 w-4 text-red-400" />
            <p className="text-xs text-slate-500 font-medium">Rechazados</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">{rejected}</p>
        </div>
        <div className="bg-white rounded-xl border shadow-sm px-5 py-4">
          <div className="flex items-center gap-2 mb-1">
            <Star className="h-4 w-4 text-yellow-500 fill-yellow-400" />
            <p className="text-xs text-slate-500 font-medium">Destacados</p>
          </div>
          <p className="text-3xl font-bold text-slate-800">{featured}</p>
        </div>
      </div>

      <SubmissionsManager initialSubmissions={submissions || []} />
    </div>
  )
}
