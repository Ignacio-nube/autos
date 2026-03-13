"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { ChevronLeft, ChevronRight } from "lucide-react"

export function Pagination({ totalPages, currentPage }: { totalPages: number; currentPage: number }) {
  const router = useRouter()
  const searchParams = useSearchParams()

  if (totalPages <= 1) return null

  const goToPage = (page: number) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("page", String(page))
    router.push(`/buscar?${params.toString()}`)
  }

  const pages: number[] = []
  const start = Math.max(1, currentPage - 2)
  const end = Math.min(totalPages, currentPage + 2)
  for (let i = start; i <= end; i++) pages.push(i)

  const btnBase = "flex items-center justify-center rounded-xl text-sm font-medium transition-all duration-150 border"
  const btnIcon = `${btnBase} w-9 h-9`
  const btnPage = `${btnBase} min-w-[36px] h-9 px-3`
  const btnActive = "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20"
  const btnInactive = "bg-white/[0.04] border-white/[0.08] text-slate-400 hover:bg-white/[0.08] hover:text-white"
  const btnDisabled = "bg-white/[0.02] border-white/[0.05] text-slate-700 cursor-not-allowed"

  return (
    <div className="flex items-center justify-center gap-1.5 mt-10">
      <button
        className={`${btnIcon} ${currentPage <= 1 ? btnDisabled : btnInactive}`}
        disabled={currentPage <= 1}
        onClick={() => goToPage(currentPage - 1)}
        aria-label="Página anterior"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      {start > 1 && (
        <>
          <button className={`${btnPage} ${btnInactive}`} onClick={() => goToPage(1)}>1</button>
          {start > 2 && <span className="px-1 text-slate-600 text-sm">…</span>}
        </>
      )}

      {pages.map((p) => (
        <button
          key={p}
          className={`${btnPage} ${p === currentPage ? btnActive : btnInactive}`}
          onClick={() => goToPage(p)}
        >
          {p}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span className="px-1 text-slate-600 text-sm">…</span>}
          <button className={`${btnPage} ${btnInactive}`} onClick={() => goToPage(totalPages)}>{totalPages}</button>
        </>
      )}

      <button
        className={`${btnIcon} ${currentPage >= totalPages ? btnDisabled : btnInactive}`}
        disabled={currentPage >= totalPages}
        onClick={() => goToPage(currentPage + 1)}
        aria-label="Página siguiente"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  )
}
