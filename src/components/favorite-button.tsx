"use client"

import { useState, useEffect } from "react"
import { Heart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"

function getSessionId() {
  let id = localStorage.getItem("session_id")
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem("session_id", id)
  }
  return id
}

export function FavoriteButton({ carId }: { carId: number }) {
  const [isFav, setIsFav] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    const sessionId = getSessionId()
    supabase.from("favorites").select("id").eq("car_id", carId).eq("session_id", sessionId).maybeSingle()
      .then(({ data }) => {
        setIsFav(!!data)
        setLoading(false)
      })
  }, [carId])

  const toggle = async () => {
    const supabase = createClient()
    const sessionId = getSessionId()
    if (isFav) {
      await supabase.from("favorites").delete().eq("car_id", carId).eq("session_id", sessionId)
      setIsFav(false)
    } else {
      await supabase.from("favorites").insert({ car_id: carId, session_id: sessionId })
      setIsFav(true)
    }
  }

  return (
    <Button variant="outline" size="icon" onClick={toggle} disabled={loading}
      className={isFav ? "text-red-500 border-red-200 hover:text-red-600" : ""}>
      <Heart className={`h-4 w-4 ${isFav ? "fill-current" : ""}`} />
    </Button>
  )
}
