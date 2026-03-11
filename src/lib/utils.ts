import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(price: number | null, currency: string = 'ARS'): string {
  if (price === null) return 'Consultar'
  if (currency === 'USD') {
    return `US$ ${price.toLocaleString('es-AR')}`
  }
  return `$ ${price.toLocaleString('es-AR')}`
}

export function formatMileage(km: number | null): string {
  if (km === null) return '-'
  return `${km.toLocaleString('es-AR')} km`
}

export function formatDate(date: string): string {
  return new Date(date).toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function timeAgo(date: string): string {
  const now = new Date()
  const past = new Date(date)
  const diffMs = now.getTime() - past.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 60) return `hace ${diffMins} min`
  if (diffHours < 24) return `hace ${diffHours}h`
  if (diffDays < 30) return `hace ${diffDays}d`
  return formatDate(date)
}
