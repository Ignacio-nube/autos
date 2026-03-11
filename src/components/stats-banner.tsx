import { createClient } from "@/lib/supabase/server"
import { Car, Building2, TrendingUp } from "lucide-react"

export async function StatsBanner() {
  const supabase = await createClient()
  const { count: carsCount } = await supabase.from("cars").select("*", { count: "exact", head: true }).eq("is_active", true)
  const { count: sourcesCount } = await supabase.from("sources").select("*", { count: "exact", head: true }).eq("is_active", true)

  return (
    <div className="flex flex-wrap gap-6 justify-center text-sm text-gray-300">
      <div className="flex items-center gap-2">
        <Car className="h-4 w-4 text-[#4361ee]" />
        <span><strong className="text-white">{(carsCount || 0).toLocaleString('es-AR')}</strong> autos publicados</span>
      </div>
      <div className="flex items-center gap-2">
        <Building2 className="h-4 w-4 text-[#4361ee]" />
        <span><strong className="text-white">{sourcesCount || 0}</strong> fuentes</span>
      </div>
      <div className="flex items-center gap-2">
        <TrendingUp className="h-4 w-4 text-[#4361ee]" />
        <span>Actualizado cada <strong className="text-white">6 horas</strong></span>
      </div>
    </div>
  )
}
