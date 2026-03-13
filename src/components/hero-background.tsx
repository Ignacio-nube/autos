"use client"

import { useState, useEffect } from "react"
import Image from "next/image"

const IMAGES = [
  { src: "/hero1.jpeg", alt: "Concesionaria de autos con montañas tucumanas al atardecer" },
  { src: "/hero2.jpeg", alt: "Autos en fila con las montañas verdes de las Yungas tucumanas" },
]

export function HeroBackground({ children }: { children: React.ReactNode }) {
  const [current, setCurrent] = useState(0)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % IMAGES.length)
    }, 8000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="relative min-h-[88vh] flex flex-col overflow-hidden">
      {/* Rotating images */}
      {IMAGES.map((img, i) => (
        <div
          key={img.src}
          className="absolute inset-0"
          style={{
            opacity: !mounted || i === current ? 1 : 0,
            transition: "opacity 1.8s ease-in-out",
            zIndex: i === current ? 1 : 0,
          }}
        >
          <Image
            src={img.src}
            alt={img.alt}
            fill
            priority={i === 0}
            className="object-cover object-center"
            sizes="100vw"
            quality={90}
          />
        </div>
      ))}

      {/* Grain texture overlay */}
      <div
        className="absolute inset-0 z-[2] pointer-events-none opacity-[0.045]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: "repeat",
          backgroundSize: "128px 128px",
        }}
      />

      {/* Gradient overlays */}
      {/* Mobile: strong bottom gradient */}
      <div className="absolute inset-0 z-[3] md:hidden bg-gradient-to-t from-[#020617] via-[#020617]/85 to-[#020617]/40" />
      {/* Desktop: left-heavy gradient so image shows on right */}
      <div
        className="absolute inset-0 z-[3] hidden md:block"
        style={{
          background:
            "linear-gradient(105deg, #020617 0%, #020617 38%, rgba(2,6,23,0.90) 56%, rgba(2,6,23,0.50) 75%, rgba(2,6,23,0.18) 100%)",
        }}
      />
      {/* Top vignette — fades from solid at top (header area) to transparent */}
      <div className="absolute top-0 left-0 right-0 h-40 z-[3] bg-gradient-to-b from-[#020617]/80 via-[#020617]/30 to-transparent" />

      {/* Ambient blue glow — bottom right corner */}
      <div
        className="absolute bottom-0 right-0 z-[3] pointer-events-none"
        style={{
          width: "40%",
          height: "40%",
          background:
            "radial-gradient(ellipse at 80% 90%, rgba(56,189,248,0.07) 0%, rgba(59,130,246,0.05) 40%, transparent 70%)",
        }}
      />

      {/* Image indicators */}
      <div className="absolute bottom-6 right-6 z-20 flex items-center gap-2">
        {IMAGES.map((_, i) => (
          <button
            key={i}
            onClick={() => setCurrent(i)}
            aria-label={`Imagen ${i + 1}`}
            className="h-1.5 rounded-full transition-all duration-500"
            style={{
              width: i === current ? "24px" : "8px",
              backgroundColor:
                i === current ? "rgba(56,189,248,0.9)" : "rgba(255,255,255,0.25)",
            }}
          />
        ))}
      </div>

      {/* Content */}
      <div className="relative z-20 flex-1 flex flex-col">{children}</div>
    </div>
  )
}
