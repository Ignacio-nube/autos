import type { Metadata } from "next"
import { Inter } from "next/font/google"
import "./globals.css"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"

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
    <html lang="es">
      <body className={`${inter.className} bg-[#f8f9fa] min-h-screen flex flex-col`}>
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  )
}
