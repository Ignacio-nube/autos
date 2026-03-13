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
    <div className="min-h-screen bg-[#0a0e1a]">
      {/* Section header */}
      <div className="border-b border-white/[0.06] bg-[#0d1117]">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Heart className="h-6 w-6 text-red-400" />
            Mis favoritos
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tus autos guardados. Los favoritos se guardan en este navegador.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-72 bg-white/5 rounded-2xl animate-pulse border border-white/5" />
            ))}
          </div>
        ) : cars.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
              <Heart className="h-8 w-8 text-slate-600" />
            </div>
            <h2 className="text-xl font-semibold text-white mb-2">Sin favoritos aún</h2>
            <p className="text-slate-500 text-sm max-w-sm mx-auto">
              Guardá autos mientras buscás haciendo click en el corazón para compararlos después.
            </p>
          </div>
        ) : (
          <CarGrid cars={cars} />
        )}
      </div>
    </div>
  )
}
