"use client"

import { useState } from "react"
import { Share2, Check, Copy } from "lucide-react"

interface ShareButtonProps {
  title: string
  className?: string
}

export function ShareButton({ title, className = "" }: ShareButtonProps) {
  const [copied, setCopied] = useState(false)

  const share = async () => {
    const url = window.location.href

    if (navigator.share) {
      try {
        await navigator.share({ title, url })
        return
      } catch {
        // fallback to clipboard
      }
    }

    await navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <button
      onClick={share}
      aria-label="Compartir"
      className={`inline-flex items-center gap-1.5 bg-black/55 backdrop-blur-md hover:bg-black/75 text-white text-sm font-medium px-3.5 py-2 rounded-xl transition-all border border-white/10 shadow-lg ${className}`}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-green-400" />
          <span className="text-green-400">¡Copiado!</span>
        </>
      ) : (
        <>
          <Share2 className="h-4 w-4" />
          Compartir
        </>
      )}
    </button>
  )
}
