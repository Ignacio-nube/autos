import { notFound } from "next/navigation"
import Link from "next/link"
import { type Metadata } from "next"
import { createClient } from "@/lib/supabase/server"
import { formatPrice, formatMileage, formatDate } from "@/lib/utils"
import { FavoriteButton } from "@/components/favorite-button"
import { PriceHistoryChart } from "@/components/price-history-chart"
import { CarCard } from "@/components/car-card"
import { ImageGallery } from "@/components/image-gallery"
import { ShareButton } from "@/components/share-button"
import { getBrandLogoUrl } from "@/lib/brand-logos"
import { type PriceHistory, type Car } from "@/lib/types"
import {
  Calendar, Gauge, Fuel, Settings2, MapPin, ExternalLink,
  Palette, DoorOpen, Star, User, ChevronRight, TrendingDown, Home,
} from "lucide-react"
import { SOURCE_COLORS } from "@/lib/constants"

interface PageProps { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data: car } = await supabase
    .from("cars")
    .select("title, brand, model, year, price, currency, image_url, location")
    .eq("id", parseInt(id))
    .single()

  if (!car) return { title: "Auto no encontrado | AutosTucumán" }

  const title = car.title || `${car.brand} ${car.model} ${car.year}`
  const parts = [
    car.year && `Año ${car.year}`,
    car.location && `en ${car.location}`,
    car.price && `Precio: ${formatPrice(car.price, car.currency)}`,
  ].filter(Boolean)
  const description = parts.join(" · ") || "Encontrá este auto en AutosTucumán"

  return {
    title: `${title} | AutosTucumán`,
    description,
    openGraph: {
      title: `${title} | AutosTucumán`,
      description,
      images: car.image_url ? [{ url: car.image_url }] : [],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | AutosTucumán`,
      description,
      images: car.image_url ? [car.image_url] : [],
    },
  }
}

export default async function AutoDetailPage({ params }: PageProps) {
  const { id } = await params
  const supabase = await createClient()

  const { data: car } = await supabase
    .from("cars")
    .select("*, sources(name, slug, base_url)")
    .eq("id", parseInt(id))
    .single()

  if (!car) notFound()

  const source = car.sources as unknown as { name: string; slug: string; base_url: string } | null
  const sourceColor = SOURCE_COLORS[source?.slug || ""] || "#3b82f6"

  const [{ data: priceHistory }, { data: similarResult }] = await Promise.all([
    supabase.from("price_history").select("*").eq("car_id", car.id).order("recorded_at", { ascending: true }),
    supabase.rpc("search_cars", { p_brand: car.brand, p_model: car.model, p_per_page: 4, p_page: 1, p_sort_by: "recent" }),
  ])

  const similarCars = ((similarResult?.data || []).filter((c: { id: number }) => c.id !== car.id).slice(0, 4)) as Car[]
  const allImages: string[] = car.image_urls?.length > 0 ? car.image_urls : car.image_url ? [car.image_url] : []
  const brandLogoUrl = getBrandLogoUrl(car.brand)
  const isUSD = car.currency === "USD"

  const specs = [
    { icon: Calendar, label: "Año", value: car.year },
    { icon: Gauge, label: "Kilómetros", value: car.mileage != null ? formatMileage(car.mileage) : null },
    { icon: Fuel, label: "Combustible", value: car.fuel_type },
    { icon: Settings2, label: "Transmisión", value: car.transmission },
    { icon: DoorOpen, label: "Puertas", value: car.doors },
    { icon: Palette, label: "Color", value: car.color },
    { icon: MapPin, label: "Ubicación", value: car.location },
  ].filter(s => s.value)

  return (
    <div className="min-h-screen bg-[#0a0e1a]">

      {/* ── Hero gallery ─────────────────────────────────────────────
          -mt-16 pulls the image under the transparent sticky header,
          so the header shows the image behind it (glass effect).
          imageHeight compensates +64px so the VISIBLE area is full size.
          objectFit="contain" shows the full car without cropping.
      ─────────────────────────────────────────────────────────────── */}
      <div className="relative -mt-16">
        {allImages.length > 0 ? (
          <ImageGallery
            images={allImages}
            title={car.title || "Auto"}
            topOffset={64}
            imageHeight="calc(min(65vh, 540px) + 64px)"
            objectFit="contain"
          />
        ) : (
          <div
            className="flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-[#0d1117] to-[#0a0e1a]"
            style={{ height: "calc(min(50vh, 380px) + 64px)" }}
          >
            <Settings2 className="h-16 w-16 text-slate-700" />
            <p className="text-slate-600 text-sm">Sin imagen disponible</p>
          </div>
        )}

        {/* Breadcrumb — offset below header */}
        <div className="absolute left-4 right-4 z-30 flex items-start justify-between gap-2"
          style={{ top: 64 + 12 }}>
          <nav aria-label="Navegación" className="flex items-center gap-1 bg-black/55 backdrop-blur-md border border-white/10 shadow-lg rounded-xl px-3 py-2 text-xs text-white/70 min-w-0">
            <Link href="/" className="hover:text-white transition-colors shrink-0">
              <Home className="h-3 w-3" />
            </Link>
            <ChevronRight className="h-3 w-3 text-white/30 shrink-0" />
            <Link href="/buscar" className="hover:text-white transition-colors shrink-0">Buscar</Link>
            {car.brand && (
              <>
                <ChevronRight className="h-3 w-3 text-white/30 shrink-0" />
                <Link
                  href={`/buscar?brand=${encodeURIComponent(car.brand)}`}
                  className="hover:text-white transition-colors shrink-0"
                >
                  {car.brand}
                </Link>
              </>
            )}
            {car.model && (
              <>
                <ChevronRight className="h-3 w-3 text-white/30 shrink-0" />
                <span className="text-white font-medium truncate">{car.model}{car.year ? ` ${car.year}` : ""}</span>
              </>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <ShareButton title={car.title || `${car.brand} ${car.model} ${car.year}`} />
            {car.is_featured && (
              <div className="flex items-center gap-1.5 bg-yellow-500/90 backdrop-blur-sm text-black text-xs font-black px-3 py-2 rounded-xl shadow-lg">
                <Star className="h-3 w-3 fill-black" />
                {car.featured_label || "Destacado"}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Page content ─────────────────────────────────────────── */}
      <div className="container mx-auto px-4 pt-5 pb-28 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* ── Left column ─────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-4">

            {/* Title + price card */}
            <div className="bg-[#111827] border border-white/[0.07] rounded-2xl p-5 sm:p-6">
              {/* Source badge + favorite */}
              <div className="flex items-center justify-between gap-3 mb-4">
                <span
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
                  style={{ backgroundColor: sourceColor + "20", color: sourceColor }}
                >
                  <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: sourceColor }} />
                  {car.is_sponsored ? "Particular" : (source?.name || "Fuente")}
                </span>
                <FavoriteButton carId={car.id} />
              </div>

              {/* Brand logo + title */}
              <div className="flex items-start gap-3 mb-4">
                {brandLogoUrl && (
                  <img
                    src={brandLogoUrl}
                    alt={car.brand || ""}
                    className="h-9 w-auto object-contain opacity-85 mt-0.5 flex-shrink-0"
                    loading="lazy"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <h1 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                    {car.title || `${car.brand} ${car.model} ${car.year}`}
                  </h1>
                  {car.version && (
                    <p className="text-sm text-slate-400 mt-0.5">{car.version}</p>
                  )}
                </div>
              </div>

              {/* Price row */}
              <div className="flex items-baseline gap-3 flex-wrap mb-1">
                <p className={`text-4xl sm:text-5xl font-black tracking-tight ${
                  car.is_featured ? "text-yellow-400" : isUSD ? "text-emerald-400" : "text-blue-400"
                }`}>
                  {formatPrice(car.price, car.currency)}
                </p>
                {isUSD && (
                  <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg">
                    USD
                  </span>
                )}
              </div>

              {/* Quick specs inline */}
              {(car.year || car.mileage != null || car.location) && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 text-sm text-slate-400">
                  {car.year && (
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-600" /> {car.year}
                    </span>
                  )}
                  {car.mileage != null && (
                    <span className="flex items-center gap-1.5">
                      <Gauge className="h-3.5 w-3.5 text-slate-600" /> {formatMileage(car.mileage)}
                    </span>
                  )}
                  {car.location && (
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-slate-600" /> {car.location}
                    </span>
                  )}
                </div>
              )}

              <p className="text-xs text-slate-600 mt-3 pt-3 border-t border-white/[0.05]">
                Primera vez visto {formatDate(car.first_seen_at)} · Actualizado {formatDate(car.last_seen_at)}
              </p>
            </div>

            {/* Full specs grid */}
            {specs.length > 2 && (
              <div className="bg-[#111827] border border-white/[0.07] rounded-2xl p-5 sm:p-6">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Especificaciones</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {specs.map((spec, i) => (
                    <div key={i} className="flex items-center gap-3 bg-white/[0.03] rounded-xl px-3 py-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                        <spec.icon className="h-4 w-4 text-blue-400" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-600 uppercase tracking-wide leading-none mb-0.5">{spec.label}</p>
                        <p className="text-sm font-semibold text-white leading-snug truncate">{spec.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {car.description && (
              <div className="bg-[#111827] border border-white/[0.07] rounded-2xl p-5 sm:p-6">
                <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Descripción</h2>
                <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-line">{car.description}</p>
              </div>
            )}

            {/* Price history */}
            {priceHistory && priceHistory.length > 1 && (
              <div className="bg-[#111827] border border-white/[0.07] rounded-2xl p-5 sm:p-6">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <TrendingDown className="h-4 w-4 text-blue-400" />
                  </div>
                  <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Historial de precios</h2>
                </div>
                <PriceHistoryChart history={priceHistory as PriceHistory[]} currency={car.currency} />
              </div>
            )}
          </div>

          {/* ── Right column — desktop CTA ───────────────────────── */}
          <div className="hidden lg:block">
            <div className="sticky top-20 space-y-4">
              <CTACard car={car} source={source} sourceColor={sourceColor} isUSD={isUSD} />
              <SellerCard car={car} />
              <SourceCard source={source} sourceColor={sourceColor} />
            </div>
          </div>
        </div>

        {/* Similar cars */}
        {similarCars.length > 0 && (
          <section className="mt-12 pt-10 border-t border-white/[0.05]">
            <div className="flex items-center justify-between mb-6">
              <div>
                <p className="text-[10px] font-bold text-blue-400/60 uppercase tracking-widest mb-1">Te puede interesar</p>
                <h2 className="text-xl font-bold text-white">Autos similares</h2>
              </div>
              {car.brand && (
                <Link
                  href={`/buscar?brand=${encodeURIComponent(car.brand)}`}
                  className="text-sm text-blue-400 hover:text-blue-300 transition-colors flex items-center gap-1"
                >
                  Ver más <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {similarCars.map(c => <CarCard key={c.id} car={c} />)}
            </div>
          </section>
        )}
      </div>

      {/* ── Mobile sticky CTA ── */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0a0e1a]/90 backdrop-blur-xl border-t border-white/[0.08] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3">
          <div className="flex-1 min-w-0">
            <p className={`text-xl font-black leading-none ${
              car.is_featured ? "text-yellow-400" : isUSD ? "text-emerald-400" : "text-blue-400"
            }`}>
              {formatPrice(car.price, car.currency)}
            </p>
            <p className="text-xs text-slate-500 truncate mt-0.5">{car.title}</p>
          </div>
          {car.source_url ? (
            <Link
              href={car.source_url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 flex items-center gap-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold px-5 py-3 rounded-xl transition-all text-sm shadow-lg shadow-blue-900/30"
            >
              <ExternalLink className="h-4 w-4" />
              Ver publicación
            </Link>
          ) : (
            <span className="flex-shrink-0 text-xs text-blue-400 font-medium bg-blue-500/10 border border-blue-500/20 px-4 py-3 rounded-xl">
              Particular
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

// ── Sub-components ─────────────────────────────────────────────────────────

function CTACard({ car, source, sourceColor, isUSD }: {
  car: { price: number | null; currency: string; source_url: string | null; is_featured: boolean; last_seen_at: string }
  source: { name: string } | null
  sourceColor: string
  isUSD: boolean
}) {
  return (
    <div className="bg-[#111827] border border-white/[0.07] rounded-2xl p-5">
      <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Precio</p>
      <p className={`text-3xl font-black tracking-tight mb-1 ${
        car.is_featured ? "text-yellow-400" : isUSD ? "text-emerald-400" : "text-white"
      }`}>
        {formatPrice(car.price, car.currency)}
      </p>
      {isUSD && (
        <span className="inline-block text-xs text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg mb-3">
          Precio en dólares
        </span>
      )}

      {car.source_url ? (
        <Link
          href={car.source_url}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 w-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-semibold py-3.5 rounded-xl transition-all duration-150 hover:shadow-lg hover:shadow-blue-500/20 mt-4 text-sm"
        >
          <ExternalLink className="h-4 w-4" />
          Ver en {source?.name || "fuente original"}
        </Link>
      ) : (
        <div className="w-full bg-blue-600/10 text-blue-400 font-medium py-3.5 rounded-xl text-center text-sm mt-4 border border-blue-500/15">
          Publicado por particular
        </div>
      )}

      <p className="text-center text-xs text-slate-600 mt-3">
        Actualizado {formatDate(car.last_seen_at)}
      </p>
    </div>
  )
}

function SellerCard({ car }: { car: { seller_name?: string | null; seller_type?: string | null } }) {
  if (!car.seller_name) return null
  return (
    <div className="bg-[#111827] border border-white/[0.07] rounded-2xl p-5">
      <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Vendedor</h2>
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
          <User className="h-5 w-5 text-slate-400" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">{car.seller_name}</p>
          {car.seller_type && (
            <p className="text-xs text-slate-500 capitalize">{car.seller_type}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function SourceCard({ source, sourceColor }: {
  source: { name: string; base_url: string } | null
  sourceColor: string
}) {
  if (!source) return null
  return (
    <div className="bg-[#111827] border border-white/[0.07] rounded-2xl p-5">
      <h2 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">Publicado en</h2>
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base shrink-0"
          style={{ backgroundColor: sourceColor + "20", color: sourceColor }}
        >
          {source.name.charAt(0)}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">{source.name}</p>
          <p className="text-xs text-slate-500 truncate">{source.base_url}</p>
        </div>
      </div>
    </div>
  )
}
