"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"

export function SearchBar({ defaultValue = "", size = "default" }: { defaultValue?: string; size?: "default" | "large" }) {
  const [query, setQuery] = useState(defaultValue)
  const router = useRouter()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      router.push(`/buscar?query=${encodeURIComponent(query.trim())}`)
    } else {
      router.push("/buscar")
    }
  }

  const isLarge = size === "large"

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 w-full">
      <div className="relative flex-1">
        <Search
          className={`absolute top-1/2 -translate-y-1/2 pointer-events-none ${
            isLarge ? "left-4 h-5 w-5 text-slate-400" : "left-3 h-4 w-4 text-slate-500"
          }`}
        />
        <input
          type="text"
          placeholder={isLarge ? "Buscá por marca, modelo, versión..." : "Buscar por marca, modelo..."}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Buscar autos"
          className={`w-full rounded-xl border bg-[#111827] text-white placeholder-slate-500 border-white/10 focus:border-blue-500/50 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all duration-200 ${
            isLarge ? "h-14 text-base pl-12 pr-4" : "h-10 text-sm pl-10 pr-3"
          }`}
        />
      </div>
      <button
        type="submit"
        className={`flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-xl transition-all duration-200 shadow-sm shadow-blue-500/20 ${
          isLarge ? "h-14 px-8 text-base" : "h-10 px-5 text-sm"
        }`}
      >
        <Search className={isLarge ? "h-4 w-4" : "h-3.5 w-3.5"} />
        Buscar
      </button>
    </form>
  )
}
