import Link from "next/link"
import { Calendar, Gauge, Fuel, Settings2, MapPin } from "lucide-react"
import { Card } from "@/components/ui/card"
import { type Car } from "@/lib/types"
import { formatPrice, formatMileage } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"

export function CarCard({ car }: { car: Car }) {
  const sourceColor = SOURCE_COLORS[car.source_slug || ""] || "#666"
  const isUSD = car.currency === "USD"

  return (
    <Link href={`/auto/${car.id}`} className="group block h-full">
      <Card className="overflow-hidden hover:shadow-lg transition-all duration-300 h-full flex flex-col border-slate-200 hover:border-[#4361ee]/30">
        {/* Image */}
        <div className="aspect-[16/10] relative bg-slate-100 overflow-hidden flex-shrink-0">
          {car.image_url ? (
            <img
              src={car.image_url}
              alt={car.title || "Auto"}
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500"
              loading="lazy"
            />
          ) : (
            <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-100 to-slate-200">
              <Settings2 className="h-10 w-10 text-slate-300" />
            </div>
          )}
          {/* Source badge */}
          <div
            className="absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-bold shadow-sm"
            style={{
              backgroundColor: sourceColor,
              color: sourceColor === "#FFE600" ? "#000" : "#fff",
            }}
          >
            {car.source_name || "Fuente"}
          </div>
          {/* Currency badge */}
          {isUSD && (
            <div className="absolute top-2 right-2 px-2 py-0.5 rounded text-xs font-bold bg-emerald-500 text-white shadow-sm">
              USD
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-4 flex flex-col flex-1">
          {/* Title */}
          <h3 className="font-semibold text-sm text-slate-800 line-clamp-2 mb-1 leading-snug min-h-[2.5rem]">
            {car.title || `${car.brand || ""} ${car.model || ""} ${car.year || ""}`}
          </h3>

          {/* Brand/Model tags */}
          {(car.brand || car.model) && (
            <div className="flex gap-1 mb-2 flex-wrap">
              {car.brand && (
                <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded font-medium">{car.brand}</span>
              )}
              {car.model && (
                <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">{car.model}</span>
              )}
            </div>
          )}

          {/* Price */}
          <p className="text-xl font-bold text-[#4361ee] mb-3 mt-auto">
            {formatPrice(car.price, car.currency)}
          </p>

          {/* Specs grid */}
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs text-slate-500 border-t pt-3">
            {car.year && (
              <span className="flex items-center gap-1.5">
                <Calendar className="h-3 w-3 flex-shrink-0 text-slate-400" />
                {car.year}
              </span>
            )}
            {car.mileage != null && (
              <span className="flex items-center gap-1.5">
                <Gauge className="h-3 w-3 flex-shrink-0 text-slate-400" />
                {formatMileage(car.mileage)}
              </span>
            )}
            {car.fuel_type && (
              <span className="flex items-center gap-1.5">
                <Fuel className="h-3 w-3 flex-shrink-0 text-slate-400" />
                {car.fuel_type}
              </span>
            )}
            {car.transmission && (
              <span className="flex items-center gap-1.5">
                <Settings2 className="h-3 w-3 flex-shrink-0 text-slate-400" />
                {car.transmission}
              </span>
            )}
            {car.location && (
              <span className="flex items-center gap-1.5 col-span-2">
                <MapPin className="h-3 w-3 flex-shrink-0 text-slate-400" />
                {car.location}
              </span>
            )}
          </div>
        </div>
      </Card>
    </Link>
  )
}
