"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { Car, LayoutDashboard, Globe, FileText, LogOut, ExternalLink, Code2, Star } from "lucide-react"

const navItems = [
  { href: "/admin", icon: LayoutDashboard, label: "Dashboard", exact: true },
  { href: "/admin/publicaciones", icon: Star, label: "Publicaciones", exact: false, badge: true },
  { href: "/admin/sources", icon: Globe, label: "Fuentes" },
  { href: "/admin/scrapers", icon: Code2, label: "Scrapers" },
  { href: "/admin/cars", icon: Car, label: "Autos" },
  { href: "/admin/logs", icon: FileText, label: "Logs de scraping" },
]

export function AdminSidebar() {
  const pathname = usePathname()
  const router = useRouter()

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" })
    router.push("/admin/login")
    router.refresh()
  }

  return (
    <aside className="fixed inset-y-0 left-0 w-64 bg-[#0f172a] border-r border-slate-800 flex flex-col z-50">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800">
        <div className="w-8 h-8 rounded-lg bg-[#4361ee] flex items-center justify-center">
          <Car className="h-4 w-4 text-white" />
        </div>
        <div>
          <p className="font-bold text-white text-sm">AutosTucumán</p>
          <p className="text-xs text-slate-400">Admin Panel</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-[#4361ee] text-white"
                  : "text-slate-400 hover:text-white hover:bg-slate-800"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          )
        })}

        <div className="pt-2 border-t border-slate-800 mt-2">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <ExternalLink className="h-4 w-4" />
            Ver sitio web
          </Link>
        </div>
      </nav>

      {/* Logout */}
      <div className="px-3 pb-4">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          Cerrar sesión
        </button>
      </div>
    </aside>
  )
}
