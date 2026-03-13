import Link from "next/link"
import { Button } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="container mx-auto px-4 py-24 text-center">
      <h1 className="text-4xl font-bold mb-4">Auto no encontrado</h1>
      <p className="text-muted-foreground mb-6">Este listado ya no está disponible o fue eliminado.</p>
      <Link href="/buscar">
        <Button className="bg-[#4361ee] hover:bg-[#3a56d4]">Buscar autos</Button>
      </Link>
    </div>
  )
}
