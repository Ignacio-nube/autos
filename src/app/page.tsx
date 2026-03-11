import Link from "next/link"
import { SearchBar } from "@/components/search-bar"
import { StatsBanner } from "@/components/stats-banner"
import { CarGrid } from "@/components/car-grid"
import { Badge } from "@/components/ui/badge"
import { POPULAR_BRANDS } from "@/lib/constants"
import { createClient } from "@/lib/supabase/server"
import { Suspense } from "react"

export const revalidate = 300 // revalidate every 5 minutes

async function RecentCars() {
  const supabase = await createClient()
  const { data } = await supabase.rpc("search_cars", {
    p_sort_by: "recent",
    p_page: 1,
    p_per_page: 12,
  })

  const cars = data?.data || []
  return <CarGrid cars={cars} />
}

export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-[#1a1a2e] text-white py-16 md:py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="text-3xl md:text-5xl font-bold mb-4">
            Todos los autos en venta de{" "}
            <span className="text-[#4361ee]">Tucumán</span>
          </h1>
          <p className="text-gray-400 mb-8 max-w-2xl mx-auto">
            Compará precios de múltiples sitios en un solo lugar. Datos actualizados de MercadoLibre, DeRuedas, AutoCosmos y más.
          </p>
          <div className="max-w-2xl mx-auto mb-8">
            <SearchBar size="large" />
          </div>
          <Suspense fallback={<div className="h-6" />}>
            <StatsBanner />
          </Suspense>
        </div>
      </section>

      {/* Popular brands */}
      <section className="container mx-auto px-4 py-8">
        <h2 className="text-lg font-semibold mb-4">Marcas populares</h2>
        <div className="flex flex-wrap gap-2 mb-8">
          {POPULAR_BRANDS.map((brand) => (
            <Link key={brand} href={`/buscar?brand=${encodeURIComponent(brand)}`}>
              <Badge variant="outline" className="cursor-pointer hover:bg-[#4361ee] hover:text-white hover:border-[#4361ee] transition-colors px-3 py-1.5">
                {brand}
              </Badge>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent listings */}
      <section className="container mx-auto px-4 pb-12">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Publicaciones recientes</h2>
          <Link href="/buscar" className="text-sm text-[#4361ee] hover:underline">
            Ver todos →
          </Link>
        </div>
        <Suspense fallback={
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-72 bg-white rounded-lg animate-pulse" />
            ))}
          </div>
        }>
          <RecentCars />
        </Suspense>
      </section>
    </>
  )
}
