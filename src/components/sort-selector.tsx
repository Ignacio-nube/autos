"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { ChevronDown } from "lucide-react"
import { SORT_OPTIONS } from "@/lib/constants"

export function SortSelector() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const current = searchParams.get("sort_by") || "recent"

  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("sort_by", e.target.value)
    router.push(`/buscar?${params.toString()}`)
  }

  return (
    <div className="relative">
      <select
        value={current}
        onChange={handleChange}
        className="appearance-none bg-white/5 border border-white/10 text-white text-sm rounded-xl pl-3 pr-8 py-2 focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all cursor-pointer"
      >
        {SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value} className="bg-[#111827]">
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500 pointer-events-none" />
    </div>
  )
}
