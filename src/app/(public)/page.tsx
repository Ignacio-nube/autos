import Link from "next/link"
import Image from "next/image"
import { CarCard } from "@/components/car-card"
import { POPULAR_BRANDS, SOURCE_COLORS } from "@/lib/constants"
import { getBrandLogoUrl } from "@/lib/brand-logos"
import { createClient } from "@/lib/supabase/server"
import { Suspense } from "react"
import { HeroBackground } from "@/components/hero-background"
import { FadeInUp, StaggerContainer, StaggerItem } from "@/components/motion"
import { type Car } from "@/lib/types"
import {
  TrendingUp, Building2, RefreshCw, ArrowRight,
  Search, BarChart2, Zap, ShieldCheck, MapPin, Car as CarIcon, Star, TrendingDown,
} from "lucide-react"

export const revalidate = 300

// ─── Hero ─────────────────────────────────────────────────────────────────────

async function HeroContent() {
  const supabase = await createClient()
  const [{ count: carsCount }, { count: sourcesCount }] = await Promise.all([
    supabase.from("cars").select("*", { count: "exact", head: true }).eq("is_active", true),
    supabase.from("sources").select("*", { count: "exact", head: true }).eq("is_active", true),
  ])

  const quickSearches = ["Toyota Hilux", "Ford Ranger", "VW Amarok", "Toyota Corolla", "Chevrolet Cruze"]

  return (
    <div className="flex-1 flex flex-col justify-center container mx-auto px-4 pt-28 pb-10 md:pt-36">
      <div className="max-w-2xl">
        {/* Live badge */}
        <div className="inline-flex items-center gap-3 mb-6">
          <span className="flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/15 text-white/90 text-xs font-semibold px-3.5 py-1.5 rounded-full">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-green-400" />
            </span>
            {(carsCount || 0).toLocaleString("es-AR")} autos activos ahora
          </span>
          <span className="hidden sm:flex items-center gap-1.5 text-white/40 text-xs">
            <MapPin className="h-3 w-3" /> Tucumán, Argentina
          </span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black leading-[1.05] tracking-tight text-white mb-5">
          Todos los autos<br />
          en venta de{" "}
          <span className="relative inline-block">
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-300">Tucumán</span>
            <svg className="absolute -bottom-1.5 left-0 w-full" height="5" viewBox="0 0 200 5" preserveAspectRatio="none" aria-hidden>
              <path d="M0 4 Q50 0 100 3 Q150 5 200 2" stroke="url(#ug)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <defs>
                <linearGradient id="ug" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#60a5fa" /><stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
            </svg>
          </span>
        </h1>

        <p className="text-white/55 text-base md:text-lg mb-8 leading-relaxed max-w-xl">
          Comparamos precios de <span className="text-white/85 font-medium">MercadoLibre, DeRuedas, AutoCosmos</span> y más.
          Sin visitar cada sitio. Sin perder tiempo.
        </p>

        {/* Search */}
        <div className="mb-4 max-w-xl">
          <SearchBarHero />
        </div>

        {/* Quick searches */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <span className="text-white/30 text-xs">Rápido:</span>
          {quickSearches.map((q) => (
            <Link
              key={q}
              href={`/buscar?query=${encodeURIComponent(q)}`}
              className="text-xs text-white/55 hover:text-white bg-white/[0.07] hover:bg-white/15 border border-white/10 hover:border-white/25 px-3 py-1.5 rounded-full transition-all duration-200"
            >
              {q}
            </Link>
          ))}
        </div>

        <p className="text-sm text-white/30">
          ¿Tenés un auto para vender?{" "}
          <Link href="/publicar" className="text-blue-400 hover:text-blue-300 underline underline-offset-2 transition-colors">
            Publicalo gratis →
          </Link>
        </p>
      </div>

      {/* Stats bar */}
      <div className="mt-10 md:mt-14">
        <div className="inline-flex flex-wrap items-stretch overflow-hidden rounded-2xl border border-white/10 bg-black/30 backdrop-blur-md divide-x divide-white/10">
          {[
            { icon: CarIcon, value: (carsCount || 0).toLocaleString("es-AR"), label: "autos en venta" },
            { icon: Building2, value: String(sourcesCount || 0), label: "fuentes activas" },
            { icon: RefreshCw, value: "c/6 horas", label: "actualización" },
            { icon: MapPin, value: "Tucumán", label: "Argentina" },
          ].map((s, i) => (
            <div key={i} className="flex items-center gap-2.5 px-5 py-3.5">
              <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center shrink-0">
                <s.icon className="h-3.5 w-3.5 text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-bold text-white leading-none">{s.value}</p>
                <p className="text-[10px] text-white/35 leading-none mt-0.5">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── Inline search ─────────────────────────────────────────────────────────────

import { SearchBar } from "@/components/search-bar"
function SearchBarHero() {
  return <SearchBar size="large" />
}

// ─── Sources strip ─────────────────────────────────────────────────────────────

async function SourcesStrip() {
  const supabase = await createClient()
  const { data: sources } = await supabase
    .from("sources")
    .select("name, slug, last_scrape_count, is_active")
    .eq("is_active", true)
    .order("last_scrape_count", { ascending: false })

  if (!sources || sources.length === 0) return null

  return (
    <section className="bg-[#020617]/80 backdrop-blur-sm border-y border-white/[0.05]">
      <div className="container mx-auto px-4 py-3">
        <div className="flex items-center gap-4 overflow-x-auto scrollbar-hide">
          <p className="text-[10px] font-bold text-slate-600 uppercase tracking-[0.12em] shrink-0">Fuentes</p>
          <div className="flex gap-2 flex-nowrap">
            {sources.map((s) => {
              const color = SOURCE_COLORS[s.slug] || "#3b82f6"
              const hasData = s.last_scrape_count != null && s.last_scrape_count > 0
              return (
                <Link key={s.slug} href="/buscar">
                  <div className="flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/[0.06] hover:bg-white/8 hover:border-white/15 transition-all shrink-0 cursor-pointer">
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${hasData ? "animate-pulse" : ""}`}
                      style={{ backgroundColor: color }}
                    />
                    <span className="font-medium text-slate-300">{s.name}</span>
                    {hasData && (
                      <span className="text-slate-600">{s.last_scrape_count!.toLocaleString("es-AR")}</span>
                    )}
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

// ─── Featured Cars ──────────────────────────────────────────────────────────────

async function FeaturedCars() {
  const supabase = await createClient()
  const { data } = await supabase
    .from("cars")
    .select("*, sources(name, slug)")
    .eq("is_featured", true)
    .eq("is_active", true)
    .order("last_seen_at", { ascending: false })
    .limit(4)

  if (!data || data.length === 0) return null

  const cars = data.map((c: any) => ({ ...c, source_name: c.sources?.name, source_slug: c.sources?.slug })) as Car[]

  return (
    <section className="container mx-auto px-4 pt-12 pb-4">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-xs font-bold px-3 py-1.5 rounded-full">
            <Star className="h-3 w-3 fill-yellow-400" />
            Destacados
          </div>
          <p className="text-sm text-slate-500">Publicaciones seleccionadas</p>
        </div>
        <Link href="/buscar" className="text-xs text-slate-500 hover:text-slate-300 transition-colors flex items-center gap-1">
          Ver todos <ArrowRight className="h-3 w-3" />
        </Link>
      </div>
      <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cars.map((car) => (
          <StaggerItem key={car.id}>
            <CarCard car={car} featured />
          </StaggerItem>
        ))}
      </StaggerContainer>
    </section>
  )
}

// ─── Popular Brands ─────────────────────────────────────────────────────────────

async function PopularBrandsSection() {
  const supabase = await createClient()
  const { data: brandData } = await supabase.rpc("get_brands")

  const counts: Record<string, number> = {}
  if (brandData) {
    for (const b of brandData as { brand: string; count: number }[]) {
      counts[b.brand] = b.count
    }
  }

  return (
    <section className="container mx-auto px-4 pt-10 pb-6">
      <FadeInUp>
        <div className="mb-6">
          <p className="text-[10px] font-bold text-blue-400/70 uppercase tracking-widest mb-1">Explorar</p>
          <h2 className="text-xl font-bold text-white">Marcas populares</h2>
        </div>
      </FadeInUp>
      <StaggerContainer className="grid grid-cols-2 xs:grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
        {POPULAR_BRANDS.map((brand) => {
          const logoUrl = getBrandLogoUrl(brand)
          return (
            <StaggerItem key={brand}>
              <Link
                href={`/buscar?brand=${encodeURIComponent(brand)}`}
                className="flex flex-col items-center gap-2.5 p-4 rounded-2xl bg-white/[0.03] border border-white/[0.06] hover:bg-[#1E293B] hover:border-blue-500/30 hover:scale-105 transition-all duration-200 group cursor-pointer"
              >
                <div className="w-14 h-10 flex items-center justify-center">
                  {logoUrl ? (
                    <img
                      src={logoUrl}
                      alt={brand}
                      className="max-h-10 max-w-[3.5rem] w-auto object-contain opacity-80 group-hover:opacity-100 transition-opacity"
                    />
                  ) : (
                    <span className="text-2xl font-black text-blue-400">{brand.charAt(0)}</span>
                  )}
                </div>
                <span className="text-sm font-semibold text-slate-300 group-hover:text-white transition-colors text-center leading-tight">
                  {brand}
                </span>
                {counts[brand] != null && (
                  <span className="text-[11px] text-slate-600 group-hover:text-slate-500 transition-colors">
                    {counts[brand].toLocaleString("es-AR")} autos
                  </span>
                )}
              </Link>
            </StaggerItem>
          )
        })}
      </StaggerContainer>
    </section>
  )
}

// ─── Recent Cars ───────────────────────────────────────────────────────────────

async function RecentCars() {
  const supabase = await createClient()
  const { data } = await supabase
    .from("cars")
    .select("*, sources(name, slug)")
    .eq("is_active", true)
    .order("last_seen_at", { ascending: false })
    .limit(8)

  if (!data || data.length === 0) {
    return (
      <div className="text-center py-16 text-slate-600">
        <CarIcon className="h-12 w-12 mx-auto mb-3 opacity-20" />
        <p className="text-sm">Aún no hay autos indexados. Ejecutá el scraping desde el panel admin.</p>
      </div>
    )
  }

  const cars = data.map((c: any) => ({ ...c, source_name: c.sources?.name, source_slug: c.sources?.slug })) as Car[]

  const carsWithPrice = cars.filter((c) => c.price != null)
  const avgPrice = carsWithPrice.length > 0
    ? carsWithPrice.reduce((sum, c) => sum + (c.price || 0), 0) / carsWithPrice.length
    : undefined

  return (
    <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {cars.map((car) => (
        <StaggerItem key={car.id}>
          <CarCard car={car} avgPrice={avgPrice} />
        </StaggerItem>
      ))}
    </StaggerContainer>
  )
}

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function HomePage() {
  return (
    <div className="bg-[#020617] min-h-screen">

      {/* Cinematic hero — pull up behind transparent sticky header */}
      <div className="-mt-16">
      <HeroBackground>
        <Suspense fallback={
          <div className="flex-1 flex items-center justify-center container mx-auto px-4 py-24">
            <div className="max-w-2xl w-full space-y-4">
              <div className="h-3 w-32 bg-white/10 rounded-full animate-pulse" />
              <div className="h-16 w-full bg-white/10 rounded-xl animate-pulse" />
              <div className="h-14 w-full bg-white/10 rounded-xl animate-pulse mt-8" />
            </div>
          </div>
        }>
          <HeroContent />
        </Suspense>
      </HeroBackground>
      </div>

      {/* Sources bar */}
      <Suspense fallback={<div className="h-11 bg-[#020617] border-b border-white/5" />}>
        <SourcesStrip />
      </Suspense>

      {/* Featured cars (only if exist) */}
      <Suspense fallback={null}>
        <FeaturedCars />
      </Suspense>

      {/* Popular brands */}
      <Suspense fallback={
        <div className="container mx-auto px-4 pt-10 pb-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-28 bg-white/[0.03] rounded-2xl animate-pulse border border-white/[0.04]" />
            ))}
          </div>
        </div>
      }>
        <PopularBrandsSection />
      </Suspense>

      {/* Recent listings */}
      <section className="container mx-auto px-4 pb-16">
        <FadeInUp>
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-[10px] font-bold text-blue-400/70 uppercase tracking-widest mb-1">Recién llegados</p>
              <h2 className="text-xl font-bold text-white">Publicaciones recientes</h2>
            </div>
            <Link
              href="/buscar"
              className="group flex items-center gap-1.5 text-sm font-medium text-blue-400 hover:text-blue-300 transition-colors"
            >
              Ver todos{" "}
              <ArrowRight className="h-4 w-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </FadeInUp>
        <Suspense fallback={
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-72 bg-white/[0.03] rounded-2xl animate-pulse border border-white/[0.04]" />
            ))}
          </div>
        }>
          <RecentCars />
        </Suspense>
      </section>

      {/* Cómo funciona */}
      <section className="border-t border-white/[0.05]">
        <div className="container mx-auto px-4 py-20">
          <FadeInUp className="text-center mb-14">
            <p className="text-[10px] font-bold text-blue-400/70 uppercase tracking-widest mb-3">Así de simple</p>
            <h2 className="text-3xl font-bold text-white">¿Cómo funciona?</h2>
            <p className="text-slate-500 mt-3 max-w-md mx-auto text-sm">Tres pasos y encontrás el mejor precio sin visitar cada sitio</p>
          </FadeInUp>

          <div className="relative max-w-4xl mx-auto">
            {/* Connector line (desktop only) */}
            <div className="hidden md:block absolute top-16 left-[calc(16.66%+2rem)] right-[calc(16.66%+2rem)] h-px border-t border-dashed border-white/[0.08] z-0" />

            <StaggerContainer className="grid grid-cols-1 md:grid-cols-3 gap-5 relative z-10">
              {[
                {
                  step: "01", icon: Search, title: "Buscás",
                  desc: "Escribí la marca, modelo o lo que tenés en mente. Filtrá por precio, año, kilometraje y combustible.",
                },
                {
                  step: "02", icon: BarChart2, title: "Comparamos",
                  desc: "Mostramos resultados de MercadoLibre, DeRuedas, AutoCosmos y más en un solo lugar.",
                },
                {
                  step: "03", icon: Zap, title: "Ahorrás",
                  desc: "Encontrás el mejor precio del mercado sin perder tiempo saltando entre sitios.",
                },
              ].map((item) => (
                <StaggerItem key={item.step}>
                  <div className="relative bg-white/[0.03] backdrop-blur-sm border border-white/[0.07] rounded-2xl p-7 hover:border-blue-500/20 hover:bg-white/[0.05] transition-all duration-300 overflow-hidden group h-full">
                    <span className="absolute top-2 right-4 text-8xl font-black leading-none select-none text-transparent bg-clip-text bg-gradient-to-br from-blue-500/25 to-transparent">
                      {item.step}
                    </span>
                    <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-5 group-hover:bg-blue-500/15 transition-colors">
                      <item.icon className="h-6 w-6 text-blue-400" />
                    </div>
                    <h3 className="font-bold text-white text-xl mb-2">{item.title}</h3>
                    <p className="text-slate-400 text-sm leading-relaxed">{item.desc}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerContainer>
          </div>
        </div>
      </section>

      {/* Por qué AutosTucumán */}
      <section className="border-t border-white/[0.05]">
        <div className="container mx-auto px-4 py-20">
          <FadeInUp className="text-center mb-14">
            <p className="text-[10px] font-bold text-blue-400/70 uppercase tracking-widest mb-3">Ventajas</p>
            <h2 className="text-3xl font-bold text-white">¿Por qué AutosTucumán?</h2>
          </FadeInUp>
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-3xl mx-auto">
            {[
              {
                icon: Building2,
                title: "Todas las webs, un solo lugar",
                desc: "MercadoLibre, DeRuedas, AutoCosmos, LOX Autos, AutoStyle y Line Up Tucumán reunidos.",
              },
              {
                icon: TrendingDown,
                title: "Detectamos oportunidades",
                desc: "Marcamos los autos con precio por debajo del promedio del mercado para que negocies mejor.",
              },
              {
                icon: RefreshCw,
                title: "Siempre actualizado",
                desc: "Scraping automático cada 6 horas para que siempre tengas datos frescos y reales.",
              },
              {
                icon: TrendingUp,
                title: "Historial de precios",
                desc: "Seguí la evolución del precio de cada auto para saber si bajó o subió.",
              },
            ].map((f, i) => (
              <StaggerItem key={i}>
                <div className="bg-[#0F172A] border border-white/[0.07] rounded-2xl p-6 hover:border-blue-500/20 hover:shadow-lg hover:shadow-blue-500/[0.04] transition-all duration-300 group h-full">
                  <div className="w-11 h-11 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mb-4 group-hover:bg-blue-500/15 transition-colors">
                    <f.icon className="h-5 w-5 text-blue-400" />
                  </div>
                  <h3 className="font-bold text-white mb-2">{f.title}</h3>
                  <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* CTA final */}
      <section className="border-t border-white/[0.05] py-20">
        <div className="container mx-auto px-4">
          <div className="relative max-w-3xl mx-auto rounded-3xl overflow-hidden">
            {/* Background image */}
            <div className="absolute inset-0">
              <Image
                src="/hero2.jpeg"
                fill
                alt="CTA background"
                className="object-cover object-center"
                quality={80}
              />
            </div>
            {/* Dark overlay */}
            <div className="absolute inset-0 bg-gradient-to-b from-[#020617]/70 to-[#020617]/95" />
            {/* Border */}
            <div className="absolute inset-0 border border-blue-500/15 rounded-3xl pointer-events-none" />

            <div className="relative px-8 py-16 md:px-12 text-center">
              <FadeInUp>
                <div className="w-14 h-14 rounded-2xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center mx-auto mb-5">
                  <ShieldCheck className="h-7 w-7 text-blue-400" />
                </div>
                <h2 className="text-3xl font-bold text-white mb-3">¿Listo para encontrar tu próximo auto?</h2>
                <p className="text-slate-400 mb-8 max-w-md mx-auto text-sm leading-relaxed">
                  Miles de autos, un solo lugar. Gratis, sin registro, sin complicaciones.
                </p>
              </FadeInUp>
              <FadeInUp delay={0.2}>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Link
                    href="/buscar"
                    className="inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-8 py-3.5 rounded-xl transition-all duration-200 hover:shadow-lg hover:shadow-blue-500/30 text-sm"
                  >
                    <Search className="h-4 w-4" />
                    Explorar autos
                  </Link>
                  <Link
                    href="/publicar"
                    className="inline-flex items-center justify-center gap-2 bg-white/[0.07] hover:bg-white/12 text-slate-200 font-semibold px-8 py-3.5 rounded-xl border border-white/10 hover:border-white/25 transition-all duration-200 text-sm"
                  >
                    Publicar mi auto
                  </Link>
                </div>
              </FadeInUp>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
