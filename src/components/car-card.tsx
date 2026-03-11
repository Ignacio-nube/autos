import Link from "next/link"
import Image from "next/image"
import { Calendar, Gauge, Fuel, Settings2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { type Car } from "@/lib/types"
import { formatPrice, formatMileage } from "@/lib/utils"
import { SOURCE_COLORS } from "@/lib/constants"

export function CarCard({ car }: { car: Car }) {
  const sourceColor = SOURCE_COLORS[car.source_slug || ''] || '#666'

  return (
    <Link href={`/auto/${car.id}`}>
      <Card className="group overflow-hidden hover:shadow-lg transition-shadow h-full">
        <div className="aspect-[16/10] relative bg-gray-100 overflow-hidden">
          {car.image_url ? (
            <img
              src={car.image_url}
              alt={car.title || 'Auto'}
              className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="flex items-center justify-center h-full text-gray-400">
              <Settings2 className="h-12 w-12" />
            </div>
          )}
          <Badge
            className="absolute top-2 right-2 text-xs font-medium"
            style={{ backgroundColor: sourceColor, color: sourceColor === '#FFE600' ? '#000' : '#fff' }}
          >
            {car.source_name || 'Fuente'}
          </Badge>
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm line-clamp-2 mb-2 min-h-[2.5rem]">
            {car.title || `${car.brand} ${car.model} ${car.year}`}
          </h3>
          <p className="text-xl font-bold text-[#4361ee] mb-3">
            {formatPrice(car.price, car.currency)}
          </p>
          <div className="grid grid-cols-2 gap-1.5 text-xs text-muted-foreground">
            {car.year && (
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{car.year}</span>
            )}
            {car.mileage !== null && (
              <span className="flex items-center gap-1"><Gauge className="h-3 w-3" />{formatMileage(car.mileage)}</span>
            )}
            {car.fuel_type && (
              <span className="flex items-center gap-1"><Fuel className="h-3 w-3" />{car.fuel_type}</span>
            )}
            {car.transmission && (
              <span className="flex items-center gap-1"><Settings2 className="h-3 w-3" />{car.transmission}</span>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  )
}
