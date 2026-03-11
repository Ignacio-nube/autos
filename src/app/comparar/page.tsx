import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PriceComparisonWidget } from "@/components/price-comparison"

export default function CompararPage() {
  return (
    <div className="container mx-auto px-4 py-6">
      <h1 className="text-2xl font-bold mb-2">Comparar precios</h1>
      <p className="text-muted-foreground mb-6">
        Compará precios de un mismo modelo entre diferentes fuentes para encontrar la mejor oferta.
      </p>
      <Card>
        <CardHeader>
          <CardTitle>Seleccioná marca y modelo</CardTitle>
        </CardHeader>
        <CardContent>
          <PriceComparisonWidget />
        </CardContent>
      </Card>
    </div>
  )
}
