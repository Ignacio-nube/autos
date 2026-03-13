import { PriceComparisonWidget } from "@/components/price-comparison"

export default function CompararPage() {
  return (
    <div className="min-h-screen bg-[#0a0e1a]">
      {/* Section header */}
      <div className="border-b border-white/[0.06] bg-[#0d1117]">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-2xl font-bold text-white">Comparar precios</h1>
          <p className="text-sm text-slate-500 mt-1">
            Compará precios de un mismo modelo entre diferentes fuentes para encontrar la mejor oferta.
          </p>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="max-w-3xl mx-auto bg-[#111827] border border-white/[0.08] rounded-2xl p-6 md:p-8">
          <h2 className="text-base font-semibold text-white mb-5">Seleccioná marca y modelo</h2>
          <PriceComparisonWidget />
        </div>
      </div>
    </div>
  )
}
