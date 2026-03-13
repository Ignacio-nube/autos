import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"

const inter = Inter({ subsets: ["latin"] })

export const metadata: Metadata = {
  title: "AutosTucumán - Todos los autos en venta de Tucumán",
  description: "Compará precios de autos en venta en Tucumán, Argentina. Datos de MercadoLibre, DeRuedas, AutoCosmos y más fuentes en un solo lugar.",
  keywords: ["autos", "tucumán", "venta", "usados", "precios", "comparar"],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="es" className="dark">
      <body className={`${inter.className} bg-[#020617] min-h-screen flex flex-col`}>
        {children}
      </body>
    </html>
  )
}
