"use client"

import { useState, useEffect } from "react"
import { Heart } from "lucide-react"
import { CarGrid } from "@/components/car-grid"
import { createClient } from "@/lib/supabase/client"
import { type Car } from "@/lib/types"

export default function FavoritosPage() {
  const [cars, setCars] = useState<Car[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const sessionId = localStorage.getItem("session_id")
    if (!sessionId) {
      setLoading(false)
      return
    }

    const supabase = createClient()
    supabase
      .from("favorites")
      .select("car_id, cars(*, sources(name, slug))")
      .eq("session_id", sessionId)
      .then(({ data }) => {
        if (data) {
          const mapped = data
            .map((f: any) => {
              const car = f.cars as any
              if (!car) return null
              const source = car.sources as any
              return {
                ...car,
                source_name: source?.name,
                source_slug: source?.slug,
              }
            })
            .filter(Boolean) as Car[]
          setCars(mapped)
        }
        setLoading(false)
      })
  }, [])

  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
        <Heart className="h-6 w-6 text-red-500" />
        Mis favoritos
      </h1>
      <p className="text-muted-foreground mb-6">
        Tus autos guardados. Los favoritos se guardan en este navegador.
      </p>
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-72 bg-white rounded-lg animate-pulse" />
          ))}
        </div>
      ) : (
        <CarGrid cars={cars} />
      )}
    </div>
  )
}
