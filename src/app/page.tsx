import Link from "next/link"
import { SearchBar } from "@/components/search-bar"
import { CarGrid } from "@/components/car-grid"
import { Badge } from "@/components/ui/badge"
import { POPULAR_BRANDS, SOURCE_COLORS } from "@/lib/constants"
import { createClient } from "@/lib/supabase/server"
import { Suspense } from "react"
import { Car, TrendingUp, Building2, RefreshCw, ArrowRight } from "lucide-react"

export const revalidate = 300

async function HeroSection() {
  const supabase = await createClient()
  const [
    { count: carsCount },
    { count: sourcesCount },
  ] = await Promise.all([
    supabase.from("cars").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("sources").select("*", { count: "exact", head: true }).eq("is_active", true),
  ])

  return (
    <section className="relative bg-[#0f172a] text-white overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#1a1a2e] via-[#0f172a] to-[#0a0a1a]" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(67,97,238,0.15),transparent_60%)]" />

      <div className="relative container mx-auto px-4 py-20 md:py-28">
        <div className="max-w-3xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-[#4361ee]/20 border border-[#4361ee]/30 text-[#818cf8] text-sm font-medium px-4 py-1.5 rounded-full mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4361ee] animate-pulse" />
            Actualizado desde {sourcesCount || 0} fuentes
          </div>

          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-6">
            Todos los autos en venta de{" "}
            <span className="text-[#4361ee]">Tucumán</span>
            <br />en un solo lugar
          </h1>
          <p className="text-slate-400 text-lg mb-10 max-w-xl mx-auto">
            Compará precios de MercadoLibre, DeRuedas, AutoCosmos y más. Encontrá el mejor precio sin visitar cada sitio.
          </p>

          {/* Search */}
          <div className="max-w-2xl mx-auto mb-10">
            <SearchBar size="large" />
          </div>

          {/* Stats */}
          <div className="flex flex-wrap items-center justify-center gap-6 text-sm">
            <div className="flex items-center gap-2 text-slate-300">
              <Car className="h-4 w-4 text-[#4361ee]" />
              <span><strong className="text-white text-base">{(carsCount || 0).toLocaleString("es-AR")}</strong> autos publicados</span>
            </div>
            <div className="w-px h-4 bg-slate-700 hidden sm:block" />
            <div className="flex items-center gap-2 text-slate-300">
              <Building2 className="h-4 w-4 text-[#4361ee]" />
              <span><strong className="text-white text-base">{sourcesCount || 0}</strong> fuentes activas</span>
            </div>
            <div className="w-px h-4 bg-slate-700 hidden sm:block" />
            <div className="flex items-center gap-2 text-slate-300">
              <RefreshCw className="h-4 w-4 text-[#4361ee]" />
              <span>Actualizado cada <strong className="text-white">6 horas</strong></span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

async function SourcesStrip() {
  const supabase = await createClient()
  const { data: sources } = await supabase
    .from("sources")
    .select("name, slug, last_scrape_count, is_active")
    .eq("is_active", true)
    .order("last_scrape_count", { ascending: false })

  if (!sources || sources.length === 0) return null

  return (
    <section className="border-b bg-white">
      <div className="container mx-auto px-4 py-4">
        <div className="flex flex-wrap items-center gap-4 justify-between">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Fuentes de datos</p>
          <div className="flex flex-wrap gap-3">
            {sources.map((s) => {
              const color = SOURCE_COLORS[s.slug] || "#666"
              return (
                <div key={s.slug} className="flex items-center gap-1.5 text-sm">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                  <span className="font-medium text-slate-700">{s.name}</span>
                  {s.last_scrape_count != null && s.last_scrape_count > 0 && (
                    <span className="text-xs text-slate-400">({s.last_scrape_count.toLocaleString("es-AR")})</span>
                  )}
                </div>
              )
            })}
          </div>
          <Link href="/fuentes" className="text-xs text-[#4361ee] hover:underline font-medium flex items-center gap-1">
            Ver detalles <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </section>
  )
}

async function RecentCars() {
  const supabase = await createClient()
  const { data } = await supabase.rpc("search_cars", {
    p_sort_by: "recent",
    p_page: 1,
    p_per_page: 12,
  })
  return <CarGrid cars={data?.data || []} />
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={
        <section className="bg-[#0f172a] text-white py-28">
          <div className="container mx-auto px-4 text-center">
            <div className="h-12 w-96 bg-slate-800 rounded-lg mx-auto mb-4 animate-pulse" />
            <div className="h-6 w-64 bg-slate-800 rounded mx-auto animate-pulse" />
          </div>
        </section>
      }>
        <HeroSection />
      </Suspense>

      <Suspense fallback={<div className="h-14 bg-white border-b animate-pulse" />}>
        <SourcesStrip />
      </Suspense>

      {/* Popular brands */}
      <section className="container mx-auto px-4 py-8">
        <h2 className="text-base font-semibold text-slate-700 mb-4">Marcas populares</h2>
        <div className="flex flex-wrap gap-2">
          {POPULAR_BRANDS.map((brand) => (
            <Link key={brand} href={`/buscar?brand=${encodeURIComponent(brand)}`}>
              <Badge variant="outline" className="cursor-pointer hover:bg-[#4361ee] hover:text-white hover:border-[#4361ee] transition-all duration-200 px-3 py-1.5 text-sm font-medium">
                {brand}
              </Badge>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent listings */}
      <section className="container mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-800">Publicaciones recientes</h2>
            <p className="text-sm text-slate-500 mt-0.5">Los últimos autos agregados de todas las fuentes</p>
          </div>
          <Link href="/buscar" className="flex items-center gap-1.5 text-sm font-medium text-[#4361ee] hover:underline">
            Ver todos <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <Suspense fallback={
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-80 bg-white rounded-xl animate-pulse border" />
            ))}
          </div>
        }>
          <RecentCars />
        </Suspense>
      </section>

      {/* Features section */}
      <section className="bg-[#1a1a2e] text-white py-16">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-10">¿Por qué usar AutosTucumán?</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            {[
              { icon: Building2, title: "6 fuentes en un lugar", desc: "MercadoLibre, DeRuedas, AutoCosmos, LOX Autos, AutoStyle y Line Up Tucumán." },
              { icon: TrendingUp, title: "Historial de precios", desc: "Seguí la evolución del precio de cada auto para negociar mejor." },
              { icon: RefreshCw, title: "Siempre actualizado", desc: "Scraping automático cada 6 horas para que siempre tengas datos frescos." },
            ].map((f, i) => (
              <div key={i} className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#4361ee]/20 mb-4">
                  <f.icon className="h-6 w-6 text-[#4361ee]" />
                </div>
                <h3 className="font-semibold mb-2">{f.title}</h3>
                <p className="text-slate-400 text-sm">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
