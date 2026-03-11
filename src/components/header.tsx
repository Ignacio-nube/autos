import Link from "next/link"
import { Car, Heart, BarChart3, Search, Globe } from "lucide-react"

export function Header() {
  return (
    <header className="sticky top-0 z-50 bg-[#0f172a] border-b border-slate-800">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-[#4361ee] flex items-center justify-center group-hover:bg-[#3a56d4] transition-colors">
            <Car className="h-4 w-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="font-bold text-white text-sm leading-none">AutosTucumán</p>
            <p className="text-xs text-slate-500 leading-none mt-0.5">Agregador de autos</p>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {[
            { href: "/buscar", icon: Search, label: "Buscar" },
            { href: "/fuentes", icon: Globe, label: "Fuentes" },
            { href: "/comparar", icon: BarChart3, label: "Comparar" },
            { href: "/favoritos", icon: Heart, label: "Favoritos" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Mobile nav */}
        <div className="flex md:hidden items-center gap-1">
          {[
            { href: "/buscar", icon: Search },
            { href: "/fuentes", icon: Globe },
            { href: "/favoritos", icon: Heart },
          ].map((item) => (
            <Link key={item.href} href={item.href} className="p-2 text-slate-400 hover:text-white">
              <item.icon className="h-5 w-5" />
            </Link>
          ))}
        </div>
      </div>
    </header>
  )
}
