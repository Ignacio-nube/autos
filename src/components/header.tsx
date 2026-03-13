"use client"

import Link from "next/link"
import { useState, useEffect, useLayoutEffect } from "react"
import { Car, Heart, BarChart3, Globe, Menu, X, Search, Plus } from "lucide-react"

// useLayoutEffect en cliente (antes del paint), useEffect en servidor (evita warnings SSR)
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect

const NAV_ITEMS = [
  { href: "/fuentes", icon: Globe, label: "Fuentes" },
  { href: "/comparar", icon: BarChart3, label: "Comparar" },
  { href: "/favoritos", icon: Heart, label: "Favoritos" },
]

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  // useLayoutEffect corre antes del primer paint — sin flash visible
  useIsomorphicLayoutEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24)
    handler() // estado inicial correcto ANTES de pintar
    window.addEventListener("scroll", handler, { passive: true })
    return () => window.removeEventListener("scroll", handler)
  }, [])

  // Close mobile menu on scroll
  useEffect(() => {
    if (scrolled && mobileOpen) setMobileOpen(false)
  }, [scrolled])

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-500 ${
        scrolled
          ? "bg-[#020617]/60 backdrop-blur-xl border-b border-white/[0.08] shadow-lg shadow-black/20"
          : "bg-transparent backdrop-blur-none border-b border-transparent"
      }`}
    >
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center group-hover:bg-blue-500 transition-colors shadow-lg shadow-blue-900/40">
            <Car className="h-4 w-4 text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="font-bold text-white text-sm leading-none drop-shadow-sm">AutosTucumán</p>
            <p className={`text-xs leading-none mt-0.5 transition-colors ${scrolled ? "text-slate-500" : "text-white/50"}`}>
              Agregador de autos
            </p>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-white/20 ${
                scrolled
                  ? "text-slate-400 hover:text-white hover:bg-white/5"
                  : "text-white/70 hover:text-white hover:bg-white/10"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Publicar — desktop */}
          <Link
            href="/publicar"
            className={`hidden md:inline-flex items-center gap-1.5 border px-4 py-1.5 rounded-full text-sm transition-all duration-200 ${
              scrolled
                ? "border-white/20 text-white/80 hover:border-blue-400 hover:text-blue-400"
                : "border-white/25 text-white/80 hover:border-white/60 hover:text-white"
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            Publicar tu auto
          </Link>

          {/* Publicar — mobile */}
          <Link
            href="/publicar"
            className="md:hidden inline-flex items-center gap-1 border border-white/20 text-white/70 hover:border-blue-400 hover:text-blue-400 px-3 py-1.5 rounded-full text-xs transition-all duration-200"
          >
            <Plus className="h-3 w-3" />
            Publicar
          </Link>

          {/* Buscar CTA */}
          <Link
            href="/buscar"
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white transition-all duration-150 shadow-sm shadow-blue-900/40"
          >
            <Search className="h-3.5 w-3.5" />
            Buscar
          </Link>

          {/* Hamburger */}
          <button
            className="md:hidden p-2 text-white/70 hover:text-white transition-colors focus:outline-none rounded-lg"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label={mobileOpen ? "Cerrar menú" : "Abrir menú"}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {mobileOpen && (
        <nav
          className={`md:hidden border-t px-4 py-3 flex flex-col gap-1 transition-all ${
            scrolled
              ? "border-white/[0.08] bg-[#020617]"
              : "border-white/10 bg-[#020617]/95 backdrop-blur-md"
          }`}
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/5 transition-all"
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          ))}
          <Link
            href="/publicar"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-blue-400 hover:bg-white/5 transition-all"
          >
            <Plus className="h-4 w-4" />
            Publicar tu auto
          </Link>
        </nav>
      )}
    </header>
  )
}
