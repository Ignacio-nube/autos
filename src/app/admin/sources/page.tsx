import { createClient } from "@/lib/supabase/server"
import { SourcesManager } from "@/components/admin/sources-manager"

export const revalidate = 0

export default async function AdminSourcesPage() {
  const supabase = await createClient()
  const { data: sources } = await supabase
    .from("sources")
    .select("*")
    .order("name")

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Fuentes de scraping</h1>
        <p className="text-slate-500 mt-1">Gestioná y disparará el scraping manualmente.</p>
      </div>
      <SourcesManager sources={sources || []} />
    </div>
  )
}
