import Link from "next/link"
import { Car } from "lucide-react"

export function Footer() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#020617] text-slate-500 py-12">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 mb-10">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center">
                <Car className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-white">AutosTucumán</span>
            </div>
            <p className="text-sm leading-relaxed max-w-xs">
              Agregador de autos en venta de Tucumán, Argentina. Comparamos precios de múltiples fuentes en un solo lugar.
            </p>
          </div>

          {/* Navigation */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-600 mb-4">Navegación</p>
            <nav className="space-y-2.5 text-sm">
              <div><Link href="/buscar" className="hover:text-slate-300 transition-colors">Buscar autos</Link></div>
              <div><Link href="/comparar" className="hover:text-slate-300 transition-colors">Comparar</Link></div>
              <div><Link href="/fuentes" className="hover:text-slate-300 transition-colors">Fuentes</Link></div>
              <div><Link href="/favoritos" className="hover:text-slate-300 transition-colors">Favoritos</Link></div>
              <div>
                <Link href="/publicar" className="hover:text-blue-400 transition-colors text-blue-400/70">
                  Publicar tu auto
                </Link>
              </div>
            </nav>
          </div>

          {/* Legal */}
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-600 mb-4">Legal</p>
            <div className="space-y-2 text-sm leading-relaxed">
              <p>Datos recopilados de fuentes públicas disponibles en internet.</p>
              <p>No somos intermediarios ni tenemos relación con los vendedores.</p>
              <p className="text-slate-600 text-xs mt-4">© {new Date().getFullYear()} AutosTucumán. Todos los derechos reservados.</p>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.05] pt-6">
          <p className="text-xs text-slate-700 text-center">
            Hecho con ❤️ en Tucumán · Los precios mostrados son referenciales y pueden variar.
          </p>
        </div>
      </div>
    </footer>
  )
}
