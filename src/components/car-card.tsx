"use client"

import Link from "next/link"
import { Calendar, Gauge, Fuel, Settings2, MapPin, ExternalLink, Star } from "lucide-react"
import { type Car } from "@/lib/types"
import { formatPrice, formatMileage } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"
import { getBrandLogoUrl } from "@/lib/brand-logos"

export function CarCard({
  car,
  featured = false,
  avgPrice,
}: {
  car: Car
  featured?: boolean
  avgPrice?: number
}) {
  const sourceColor = SOURCE_COLORS[car.source_slug || ""] || "#3b82f6"
  const isUSD = car.currency === "USD"
  const isFeatured = featured || car.is_featured
  const brandLogoUrl = getBrandLogoUrl(car.brand)
  const isSponsored = car.is_sponsored

  // Opportunity badge: only for ARS cars with price below 85% of avg
  const showOpportunity =
    !isUSD &&
    avgPrice != null &&
    car.price != null &&
    car.price < avgPrice * 0.85
  const discountPct = showOpportunity
    ? Math.round((1 - (car.price as number) / avgPrice!) * 100)
    : 0

  return (
    <Link href={`/auto/${car.id}`} className="group block h-full">
      <div
        className={`relative bg-[#0F172A] rounded-2xl overflow-hidden border transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl hover:shadow-black/40 h-full flex flex-col ${
          isFeatured
            ? "border-yellow-500/30 hover:border-yellow-400/50 hover:shadow-yellow-500/10 ring-1 ring-yellow-500/20"
            : "border-white/[0.07] hover:border-blue-500/20"
        }`}
      >
        {/* Image */}
        <div className="aspect-[16/10] relative overflow-hidden flex-shrink-0">
          {car.image_url ? (
            <>
              <img
                src={car.image_url}
                alt={car.title || "Auto"}
                className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A]/80 via-transparent to-transparent" />
            </>
          ) : (
            <div className="flex items-center justify-center h-full bg-gradient-to-br from-[#090f1f] to-[#0F172A]">
              <Settings2 className="h-10 w-10 text-slate-700" />
            </div>
          )}

          {/* Hover CTA overlay */}
          <div className="absolute inset-x-0 bottom-0 translate-y-full group-hover:translate-y-0 transition-transform duration-200 bg-gradient-to-t from-blue-600/90 to-transparent p-3 text-center text-sm font-semibold text-white">
            Ver detalles →
          </div>

          {/* Featured ribbon */}
          {isFeatured && (
            <div className="absolute top-0 left-0 right-0 flex justify-center pt-2">
              <span className="inline-flex items-center gap-1 bg-yellow-500/90 text-black text-[10px] font-black px-3 py-1 rounded-full shadow-lg">
                <Star className="h-2.5 w-2.5 fill-black" />
                {car.featured_label || "Destacado"}
              </span>
            </div>
          )}

          {/* Source badge */}
          <div
            className="absolute bottom-2 left-2 px-2.5 py-1 rounded-lg text-xs font-bold shadow-lg backdrop-blur-sm"
            style={{
              backgroundColor: sourceColor + "dd",
              color: sourceColor === "#FFE600" ? "#000" : "#fff",
            }}
          >
            {isSponsored ? "Particular" : (car.source_name || "Fuente")}
          </div>

          {/* Currency badge */}
          {isUSD && (
            <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-500/90 text-white shadow-lg backdrop-blur-sm">
              USD
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-1">
          <h3 className="font-semibold text-sm text-white/90 line-clamp-2 mb-2 leading-snug min-h-[2.5rem]">
            {car.title || `${car.brand || ""} ${car.model || ""} ${car.year || ""}`}
          </h3>

          <p
            className={`text-xl font-bold mb-1 ${
              car.price == null
                ? "text-slate-500"
                : isFeatured
                ? "text-yellow-400"
                : "text-blue-400"
            }`}
          >
            {formatPrice(car.price, car.currency)}
          </p>

          {/* Opportunity badge */}
          {showOpportunity && (
            <span className="inline-flex items-center self-start gap-1 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full mb-2">
              🔥 -{discountPct}% vs promedio
            </span>
          )}

          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-slate-400 border-t border-white/[0.05] pt-3 mt-auto">
            {(car.year || car.mileage != null) && (
              <span className="flex items-center gap-1.5 col-span-2">
                {car.year && (
                  <>
                    <Calendar className="h-3 w-3 flex-shrink-0 text-blue-400/60" />
                    <span>{car.year}</span>
                  </>
                )}
                {car.mileage != null ? (
                  <>
                    <span className="text-white/10 mx-0.5">·</span>
                    <Gauge className="h-3 w-3 flex-shrink-0 text-blue-400/60" />
                    <span>{formatMileage(car.mileage)}</span>
                  </>
                ) : car.year ? (
                  <>
                    <span className="text-white/10 mx-0.5">·</span>
                    <span className="text-slate-600">N/D km</span>
                  </>
                ) : null}
              </span>
            )}
            {car.fuel_type && (
              <span className="flex items-center gap-1.5">
                <Fuel className="h-3 w-3 flex-shrink-0 text-blue-400/60" />
                {car.fuel_type}
              </span>
            )}
            {car.transmission && (
              <span className="flex items-center gap-1.5">
                <Settings2 className="h-3 w-3 flex-shrink-0 text-blue-400/60" />
                {car.transmission}
              </span>
            )}
            {car.location && (
              <span className="flex items-center gap-1.5 col-span-2">
                <MapPin className="h-3 w-3 flex-shrink-0 text-blue-400/60" />
                {car.location}
              </span>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-white/[0.05] flex items-center justify-between">
            <div className="flex items-center gap-2 min-w-0">
              {brandLogoUrl && (
                <img
                  src={brandLogoUrl}
                  alt={car.brand || ""}
                  className="h-5 w-auto object-contain flex-shrink-0 opacity-80"
                  loading="lazy"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                />
              )}
              <span className="text-xs text-slate-500 truncate">
                {car.brand && car.model ? `${car.brand} ${car.model}` : "Ver detalles"}
              </span>
            </div>
            <span className="flex items-center gap-1 text-xs font-medium group-hover:text-blue-300 transition-colors shrink-0 ml-2 text-blue-400">
              Ver <ExternalLink className="h-3 w-3" />
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
