import { Suspense } from "react"
import { FilterSidebar } from "@/components/filter-sidebar"
import { ActiveFilterPills } from "@/components/active-filter-pills"
import { CarGrid } from "@/components/car-grid"
import { CarCard } from "@/components/car-card"
import { SortSelector } from "@/components/sort-selector"
import { Pagination } from "@/components/pagination"
import { SearchBar } from "@/components/search-bar"
import { createClient } from "@/lib/supabase/server"
import { type Source, type Car } from "@/lib/types"
import { Star } from "lucide-react"

export const revalidate = 0

interface PageProps {
  searchParams: Promise<Record<string, string | undefined>>
}

async function FeaturedCars({ page }: { page: number }) {
  if (page > 1) return null

  const supabase = await createClient()
  const { data } = await supabase
    .from("cars")
    .select("*, sources(name, slug)")
    .eq("is_featured", true)
    .eq("is_active", true)
    .order("created_at", { ascending: false })
    .limit(4)

  if (!data || data.length === 0) return null

  const cars = data.map((c: any) => ({
    ...c,
    source_name: c.sources?.name,
    source_slug: c.sources?.slug,
  })) as Car[]

  return (
    <div className="mb-8 pb-8 border-b border-white/[0.06]">
      <div className="flex items-center gap-2 mb-4">
        <div className="flex items-center gap-1.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-bold px-3 py-1 rounded-full">
          <Star className="h-3 w-3 fill-yellow-400" />
          Destacados
        </div>
        <p className="text-xs text-slate-500">Publicaciones destacadas</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cars.map((car) => (
          <CarCard key={car.id} car={car} featured />
        ))}
      </div>
    </div>
  )
}

async function SearchResults({ searchParams }: { searchParams: Record<string, string | undefined> }) {
  const supabase = await createClient()
  const page = parseInt(searchParams.page || "1")

  const params: Record<string, unknown> = {
    p_page: page,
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

  const cars: Car[] = data?.data || []
  const total = data?.total || 0
  const totalPages = data?.total_pages || 1

  // Calculate average price for opportunity badges
  const carsWithPrice = cars.filter((c) => c.price != null && c.currency !== "USD")
  const avgPrice =
    carsWithPrice.length > 0
      ? carsWithPrice.reduce((sum, c) => sum + (c.price || 0), 0) / carsWithPrice.length
      : undefined

  return (
    <>
      <div className="flex items-center justify-between mb-5">
        <p className="text-sm text-slate-400">
          <span className="text-white font-semibold">{total.toLocaleString("es-AR")}</span>{" "}
          {total === 1 ? "resultado encontrado" : "resultados encontrados"}
        </p>
        <SortSelector />
      </div>
      <CarGrid cars={cars} avgPrice={avgPrice} />
      <Pagination totalPages={totalPages} currentPage={page} />
    </>
  )
}

export default async function BuscarPage({ searchParams }: PageProps) {
  const sp = await searchParams
  const supabase = await createClient()
  const { data: sources } = await supabase.from("sources").select("*").eq("is_active", true).order("name")

  const title = sp.query
    ? `Resultados para "${sp.query}"`
    : sp.brand
    ? `Autos ${sp.brand}`
    : "Buscar autos"

  const currentPage = parseInt(sp.page || "1")
  const hasFilters = !!(sp.query || sp.brand || sp.model || sp.year_min || sp.year_max || sp.price_min || sp.price_max || sp.source_id)

  return (
    <div className="min-h-screen bg-[#020617]">
      {/* Section header */}
      <div className="border-b border-white/[0.06] bg-[#0F172A]">
        <div className="container mx-auto px-4 py-6 space-y-4">
          <div>
            <h1 className="text-2xl font-bold text-white">{title}</h1>
            <p className="text-sm text-slate-500 mt-1">
              {hasFilters ? "Mostrando resultados de todas las fuentes disponibles" : "Explorá todos los autos disponibles en Tucumán"}
            </p>
          </div>
          <SearchBar defaultValue={sp.query || ""} size="default" />
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        <div className="flex gap-6">
          {/* Sidebar */}
          <aside className="hidden md:block w-64 shrink-0">
            <div className="sticky top-20 bg-[#0F172A] border border-white/[0.07] rounded-2xl p-5">
              <Suspense fallback={<div className="h-96 animate-pulse" />}>
                <FilterSidebar sources={(sources as Source[]) || []} />
              </Suspense>
            </div>
          </aside>

          {/* Results */}
          <div className="flex-1 min-w-0">
            <Suspense fallback={null}>
              <ActiveFilterPills sources={(sources as Source[]) || []} />
            </Suspense>

            {!hasFilters && (
              <Suspense fallback={null}>
                <FeaturedCars page={currentPage} />
              </Suspense>
            )}

            <Suspense fallback={
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="h-72 bg-white/[0.03] rounded-2xl animate-pulse border border-white/[0.05]" />
                ))}
              </div>
            }>
              <SearchResults searchParams={sp} />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  )
}
