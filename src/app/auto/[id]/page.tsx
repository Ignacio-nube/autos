import { notFound } from "next/navigation"
import Link from "next/link"
import { createClient } from "@/lib/supabase/server"
import { formatPrice, formatMileage, formatDate } from "@/lib/utils"
import { SourceBadge } from "@/components/source-badge"
import { FavoriteButton } from "@/components/favorite-button"
import { PriceHistoryChart } from "@/components/price-history-chart"
import { CarGrid } from "@/components/car-grid"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Calendar, Gauge, Fuel, Settings2, MapPin, ExternalLink, Palette, DoorOpen } from "lucide-react"
import { type PriceHistory } from "@/lib/types"

interface PageProps {
  params: Promise<{ id: string }>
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

  // Get price history
  const { data: priceHistory } = await supabase
    .from("price_history")
    .select("*")
    .eq("car_id", car.id)
    .order("recorded_at", { ascending: true })

  // Get similar cars
  const { data: similarResult } = await supabase.rpc("search_cars", {
    p_brand: car.brand,
    p_model: car.model,
    p_per_page: 4,
    p_page: 1,
    p_sort_by: "recent",
  })
  const similarCars = (similarResult?.data || []).filter((c: { id: number }) => c.id !== car.id).slice(0, 4)

  const specs = [
    { icon: Calendar, label: "Año", value: car.year },
    { icon: Gauge, label: "Kilómetros", value: car.mileage ? formatMileage(car.mileage) : null },
    { icon: Fuel, label: "Combustible", value: car.fuel_type },
    { icon: Settings2, label: "Transmisión", value: car.transmission },
    { icon: DoorOpen, label: "Puertas", value: car.doors },
    { icon: Palette, label: "Color", value: car.color },
    { icon: MapPin, label: "Ubicación", value: car.location },
  ].filter((s) => s.value)

  return (
    <div className="container mx-auto px-4 py-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Image */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-lg overflow-hidden border">
            <div className="aspect-[16/10] relative bg-gray-100">
              {car.image_url ? (
                <img src={car.image_url} alt={car.title || "Auto"} className="object-cover w-full h-full" />
              ) : (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <Settings2 className="h-16 w-16" />
                </div>
              )}
            </div>
          </div>

          {/* Description */}
          {car.description && (
            <Card className="mt-4">
              <CardHeader><CardTitle className="text-base">Descripción</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{car.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Price History */}
          {priceHistory && priceHistory.length > 1 && (
            <Card className="mt-4">
              <CardHeader><CardTitle className="text-base">Historial de precios</CardTitle></CardHeader>
              <CardContent>
                <PriceHistoryChart history={priceHistory as PriceHistory[]} currency={car.currency} />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between gap-2 mb-2">
                {source && <SourceBadge name={source.name} slug={source.slug} />}
                <FavoriteButton carId={car.id} />
              </div>
              <h1 className="text-xl font-bold mt-3 mb-2">
                {car.title || `${car.brand} ${car.model} ${car.year}`}
              </h1>
              {car.version && <p className="text-sm text-muted-foreground mb-3">{car.version}</p>}
              <p className="text-3xl font-bold text-[#4361ee] mb-4">
                {formatPrice(car.price, car.currency)}
              </p>
              {car.source_url && (
                <Link href={car.source_url} target="_blank" rel="noopener noreferrer">
                  <Button className="w-full bg-[#4361ee] hover:bg-[#3a56d4]">
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Ver en {source?.name || "fuente"}
                  </Button>
                </Link>
              )}
              <p className="text-xs text-muted-foreground mt-3">
                Visto por primera vez: {formatDate(car.first_seen_at)} · Última vez: {formatDate(car.last_seen_at)}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Especificaciones</CardTitle></CardHeader>
            <CardContent>
              <div className="space-y-3">
                {specs.map((spec, i) => (
                  <div key={i} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <spec.icon className="h-4 w-4" />
                      {spec.label}
                    </span>
                    <span className="font-medium">{spec.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {car.seller_name && (
            <Card>
              <CardHeader><CardTitle className="text-base">Vendedor</CardTitle></CardHeader>
              <CardContent>
                <p className="text-sm font-medium">{car.seller_name}</p>
                {car.seller_type && (
                  <Badge variant="outline" className="mt-1">{car.seller_type}</Badge>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Similar cars */}
      {similarCars.length > 0 && (
        <section className="mt-12">
          <h2 className="text-lg font-semibold mb-4">Autos similares</h2>
          <CarGrid cars={similarCars} />
        </section>
      )}
    </div>
  )
}
