import { type Car } from "@/lib/types"
import { CarCard } from "./car-card"

export function CarGrid({ cars, avgPrice }: { cars: Car[]; avgPrice?: number }) {
  if (cars.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg">No se encontraron autos</p>
        <p className="text-sm mt-1">Intentá con otros filtros o términos de búsqueda</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {cars.map((car) => (
        <CarCard key={car.id} car={car} avgPrice={avgPrice} />
      ))}
    </div>
  )
}
