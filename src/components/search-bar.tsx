"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

export function SearchBar({ defaultValue = "", size = "default" }: { defaultValue?: string; size?: "default" | "large" }) {
  const [query, setQuery] = useState(defaultValue)
  const router = useRouter()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      router.push(`/buscar?query=${encodeURIComponent(query.trim())}`)
    } else {
      router.push('/buscar')
    }
  }

  const inputClass = size === "large" ? "h-14 text-lg pl-12" : "h-10 pl-10"
  const iconClass = size === "large" ? "h-5 w-5 left-4 top-4.5" : "h-4 w-4 left-3 top-3"
  const btnClass = size === "large" ? "h-14 px-8 text-lg" : "h-10"

  return (
    <form onSubmit={handleSubmit} className="flex gap-2 w-full">
      <div className="relative flex-1">
        <Search className={`absolute ${iconClass} text-muted-foreground`} />
        <Input
          placeholder="Buscar por marca, modelo..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className={`${inputClass} bg-white`}
        />
      </div>
      <Button type="submit" className={`${btnClass} bg-[#4361ee] hover:bg-[#3a56d4]`}>
        Buscar
      </Button>
    </form>
  )
}
