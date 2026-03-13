"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { ChevronLeft, ChevronRight, X, Expand } from "lucide-react"

interface ImageGalleryProps {
  images: string[]
  title: string
  /** Extra px hidden behind a fixed/sticky header so arrows + counter are centered in the VISIBLE area */
  topOffset?: number
  imageHeight?: string
  /** object-fit for main image. Use "contain" to show full car without cropping */
  objectFit?: "cover" | "contain"
}

export function ImageGallery({
  images,
  title,
  topOffset = 0,
  imageHeight = "min(60vh, 500px)",
  objectFit = "cover",
}: ImageGalleryProps) {
  const [current, setCurrent] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const [isTransitioning, setIsTransitioning] = useState(false)
  const touchStartX = useRef<number | null>(null)
  const touchStartY = useRef<number | null>(null)

  const goTo = useCallback((index: number) => {
    if (isTransitioning) return
    setIsTransitioning(true)
    setCurrent(index)
    setTimeout(() => setIsTransitioning(false), 250)
  }, [isTransitioning])

  const prev = useCallback(() => goTo((current - 1 + images.length) % images.length), [current, images.length, goTo])
  const next = useCallback(() => goTo((current + 1) % images.length), [current, images.length, goTo])

  // Keyboard navigation (lightbox)
  useEffect(() => {
    if (!lightbox) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") prev()
      if (e.key === "ArrowRight") next()
      if (e.key === "Escape") setLightbox(false)
    }
    window.addEventListener("keydown", handler)
    return () => window.removeEventListener("keydown", handler)
  }, [lightbox, prev, next])

  // Touch/swipe support
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX
    touchStartY.current = e.touches[0].clientY
  }
  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    const dy = e.changedTouches[0].clientY - touchStartY.current
    // Only horizontal swipes (ignore vertical scrolls)
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
      dx < 0 ? next() : prev()
    }
    touchStartX.current = null
    touchStartY.current = null
  }

  if (!images.length) return null

  // Center arrows in the VISIBLE portion of the image (accounting for header overlap)
  const arrowTopStyle = topOffset > 0
    ? { top: `calc(50% + ${topOffset / 2}px)`, transform: "translateY(-50%)" }
    : undefined
  const arrowClass = topOffset > 0 ? "" : "top-1/2 -translate-y-1/2"

  return (
    <>
      {/* ── Main image ─────────────────────────────────────────────── */}
      <div
        className="relative bg-[#0d1117] overflow-hidden select-none"
        style={{ height: imageHeight }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Images stack — crossfade transition */}
        {images.map((src, i) => (
          <img
            key={src}
            src={src}
            alt={i === 0 ? title : ""}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            fetchPriority={i === 0 ? "high" : "low" as any}
            loading={i === 0 ? "eager" : "lazy"}
            className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
              objectFit === "contain" ? "object-contain" : "object-cover"
            } ${i === current ? "opacity-100 z-10" : "opacity-0 z-0"}`}
            draggable={false}
          />
        ))}

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0a0e1a]/80 via-transparent to-black/30 pointer-events-none z-20" />

        {/* Prev / Next arrows */}
        {images.length > 1 && (
          <>
            <button
              onClick={prev}
              aria-label="Imagen anterior"
              style={arrowTopStyle}
              className={`absolute left-3 z-30 ${arrowClass} w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/75 active:scale-95 text-white flex items-center justify-center transition-all shadow-lg`}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={next}
              aria-label="Imagen siguiente"
              style={arrowTopStyle}
              className={`absolute right-3 z-30 ${arrowClass} w-10 h-10 rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/75 active:scale-95 text-white flex items-center justify-center transition-all shadow-lg`}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        {/* Counter + expand */}
        <div className="absolute bottom-3 right-3 flex items-center gap-2 z-30">
          {images.length > 1 && (
            <span className="bg-black/60 backdrop-blur-sm text-white/80 text-xs px-2.5 py-1 rounded-full tabular-nums">
              {current + 1} / {images.length}
            </span>
          )}
          <button
            onClick={() => setLightbox(true)}
            aria-label="Ver en pantalla completa"
            className="w-9 h-9 rounded-full bg-black/60 backdrop-blur-sm hover:bg-black/80 active:scale-95 text-white flex items-center justify-center transition-all"
          >
            <Expand className="h-4 w-4" />
          </button>
        </div>

        {/* Dot indicators (mobile, few images) */}
        {images.length > 1 && images.length <= 8 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-30">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => goTo(i)}
                aria-label={`Ir a imagen ${i + 1}`}
                className={`rounded-full transition-all duration-200 ${
                  i === current ? "bg-white w-4 h-1.5" : "bg-white/40 w-1.5 h-1.5"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Thumbnail strip ─────────────────────────────────────────── */}
      {images.length > 1 && (
        <div className="flex gap-2 px-4 py-2.5 bg-[#0d1117] overflow-x-auto scrollbar-hide">
          {images.map((url, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Ver imagen ${i + 1}`}
              aria-current={i === current ? "true" : undefined}
              className={`flex-shrink-0 w-16 h-11 rounded-lg overflow-hidden border-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                i === current
                  ? "border-blue-400 scale-105"
                  : "border-transparent opacity-40 hover:opacity-70"
              }`}
            >
              <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" draggable={false} />
            </button>
          ))}
        </div>
      )}

      {/* ── Lightbox ────────────────────────────────────────────────── */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Galería de imágenes"
          className="fixed inset-0 z-[60] bg-black/95 backdrop-blur-sm flex items-center justify-center"
          onClick={() => setLightbox(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Close */}
          <button
            onClick={() => setLightbox(false)}
            aria-label="Cerrar galería"
            className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-all z-10"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={e => { e.stopPropagation(); prev() }}
                aria-label="Imagen anterior"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white flex items-center justify-center transition-all z-10"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                onClick={e => { e.stopPropagation(); next() }}
                aria-label="Imagen siguiente"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 text-white flex items-center justify-center transition-all z-10"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <img
            src={images[current]}
            alt={title}
            className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
            onClick={e => e.stopPropagation()}
            draggable={false}
          />

          {/* Dot nav */}
          {images.length > 1 && (
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 flex gap-2">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={e => { e.stopPropagation(); goTo(i) }}
                  className={`rounded-full transition-all duration-200 ${
                    i === current ? "bg-white w-5 h-1.5" : "bg-white/30 w-1.5 h-1.5"
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
