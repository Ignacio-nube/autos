import { Suspense } from "react"
import { SearchBar } from "@/components/search-bar"
import { FilterSidebar } from "@/components/filter-sidebar"
import { CarGrid } from "@/components/car-grid"
import { SortSelector } from "@/components/sort-selector"
import { Pagination } from "@/components/pagination"
import { createClient } from "@/lib/supabase/server"
import { type Source } from "@/lib/types"

export const revalidate = 0 // always fresh for search

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>
}

async function SearchResults({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const supabase = await createClient()

  const params: Record<string, unknown> = {
    p_page: parseInt(searchParams.page || "1"),
    p_per_page: 24,
    p_sort_by: searchParams.sort_by || "recent",
  }

  if (searchParams.query) params.p_query = searchParams.query
  if (searchParams.brand) params.p_brand = searchParams.brand
  if (searchParams.model) params.p_model = searchParams.model
  if (searchParams.year_min) params.p_year_min = parseInt(searchParams.year_min)
  if (searchParams.year_max) params.p_year_max = parseInt(searchParams.year_max)
  if (searchParams.price_min) params.p_price_min = parseFloat(searchParams.price_min)
  if (searchParams.price_max) params.p_price_max = parseFloat(searchParams.price_max)
  if (searchParams.currency) params.p_currency = searchParams.currency
  if (searchParams.fuel_type) params.p_fuel_type = searchParams.fuel_type
  if (searchParams.transmission) params.p_transmission = searchParams.transmission
  if (searchParams.source_id) params.p_source_id = parseInt(searchParams.source_id)

  const { data } = await supabase.rpc("search_cars", params)

  const cars = data?.data || []
  const total = data?.total || 0
  const page = data?.page || 1
  const totalPages = data?.total_pages || 1

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">
          {total.toLocaleString("es-AR")} {total === 1 ? "resultado" : "resultados"}
        </p>
        <SortSelector />
      </div>
      <CarGrid cars={cars} />
      <Pagination totalPages={totalPages} currentPage={page} />
    </>
  )
}

export default async function BuscarPage({ searchParams }: PageProps) {
  const sp = await searchParams
  const supabase = await createClient()
  const { data: sources } = await supabase.from("sources").select("*").eq("is_active", true).order("name")

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="mb-6">
        <SearchBar defaultValue={sp.query || ""} />
      </div>
      <div className="flex gap-6">
        {/* Sidebar */}
        <aside className="hidden md:block w-64 shrink-0">
          <div className="sticky top-20 bg-white rounded-lg p-4 border">
            <Suspense fallback={<div className="h-96 animate-pulse" />}>
              <FilterSidebar sources={(sources as Source[]) || []} />
            </Suspense>
          </div>
        </aside>
        {/* Results */}
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-slate-800 mb-6">
            {sp.query ? `Resultados para "${sp.query}"` : sp.brand ? `Autos ${sp.brand}` : "Buscar autos"}
          </h1>
          <Suspense fallback={
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className="h-72 bg-white rounded-lg animate-pulse" />
              ))}
            </div>
          }>
            <SearchResults searchParams={sp} />
          </Suspense>
        </div>
      </div>
    </div>
  )
}
