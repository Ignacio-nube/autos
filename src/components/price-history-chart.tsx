"use client"

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { type PriceHistory } from "@/lib/types"
import { formatPrice } from "@/lib/utils"

export function PriceHistoryChart({ history, currency }: { history: PriceHistory[]; currency: string }) {
  if (history.length < 2) return null

  const data = history.map((h) => ({
    date: new Date(h.recorded_at).toLocaleDateString("es-AR", { day: "numeric", month: "short" }),
    price: h.price,
  }))

  return (
    <div className="mt-4">
      <h4 className="text-sm font-medium mb-2">Historial de precios</h4>
      <ResponsiveContainer width="100%" height={200}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="date" fontSize={12} />
          <YAxis fontSize={12} tickFormatter={(v) => currency === 'USD' ? `US$${(v/1000).toFixed(0)}k` : `$${(v/1000000).toFixed(1)}M`} />
          <Tooltip formatter={(value) => [formatPrice(Number(value), currency), "Precio"]} />
          <Line type="monotone" dataKey="price" stroke="#4361ee" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
