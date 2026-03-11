import Link from "next/link"
import { Car, Heart, BarChart3, Search } from "lucide-react"
import { Button } from "@/components/ui/button"

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b bg-[#1a1a2e] text-white">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-bold text-xl">
          <Car className="h-6 w-6 text-[#4361ee]" />
          <span>AutosTucumán</span>
        </Link>
        <nav className="hidden md:flex items-center gap-6">
          <Link href="/buscar" className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white transition-colors">
            <Search className="h-4 w-4" />
            Buscar
          </Link>
          <Link href="/comparar" className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white transition-colors">
            <BarChart3 className="h-4 w-4" />
            Comparar
          </Link>
          <Link href="/favoritos" className="flex items-center gap-1.5 text-sm text-gray-300 hover:text-white transition-colors">
            <Heart className="h-4 w-4" />
            Favoritos
          </Link>
        </nav>
        <div className="flex md:hidden items-center gap-2">
          <Link href="/buscar">
            <Button variant="ghost" size="icon" className="text-white"><Search className="h-5 w-5" /></Button>
          </Link>
          <Link href="/favoritos">
            <Button variant="ghost" size="icon" className="text-white"><Heart className="h-5 w-5" /></Button>
          </Link>
        </div>
      </div>
    </header>
  )
}
