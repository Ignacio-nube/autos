"use client"

import { useState } from "react"
import { Star } from "lucide-react"

export function ToggleFeaturedBtn({ carId, initialFeatured }: { carId: number; initialFeatured: boolean }) {
  const [featured, setFeatured] = useState(initialFeatured)
  const [loading, setLoading] = useState(false)

  const toggle = async () => {
    setLoading(true)
    const res = await fetch("/api/admin/toggle-featured", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ carId, isFeatured: !featured }),
    })
    const data = await res.json()
    if (data.success) setFeatured(!featured)
    setLoading(false)
  }

  return (
    <button
      onClick={toggle}
      disabled={loading}
      title={featured ? "Quitar destacado" : "Destacar en homepage"}
      className={`p-1.5 rounded-lg transition-all ${
        featured
          ? "bg-yellow-100 text-yellow-600 hover:bg-yellow-200"
          : "text-slate-300 hover:bg-slate-100 hover:text-yellow-500"
      } disabled:opacity-40`}
    >
      <Star className={`h-4 w-4 ${featured ? "fill-yellow-500" : ""}`} />
    </button>
  )
}
