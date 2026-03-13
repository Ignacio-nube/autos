"use client"

import { useState, useRef } from "react"
import { Car, CheckCircle, Camera, X, Upload, Plus, ImageIcon } from "lucide-react"
import Link from "next/link"
import { createClient } from "@/lib/supabase/client"

const TRUST_BADGES = ["Sin intermediarios", "Gratis", "Solo Tucumán"]

interface UploadedImage {
  file: File
  preview: string
  url?: string
  uploading?: boolean
  error?: string
}

export default function PublicarPage() {
  const [submitted, setSubmitted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [images, setImages] = useState<UploadedImage[]>([])
  const [form, setForm] = useState({
    nombre: "",
    telefono: "",
    email: "",
    marca: "",
    modelo: "",
    anio: "",
    precio: "",
    descripcion: "",
  })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return

    // Limit to 8 photos total
    const remaining = 8 - images.length
    const toAdd = files.slice(0, remaining)

    const newImages: UploadedImage[] = toAdd.map((file) => ({
      file,
      preview: URL.createObjectURL(file),
      uploading: true,
    }))

    setImages((prev) => [...prev, ...newImages])

    // Upload each to Supabase Storage
    const supabase = createClient()
    for (let i = 0; i < toAdd.length; i++) {
      const file = toAdd[i]
      const ext = file.name.split(".").pop()
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`

      const { data, error } = await supabase.storage
        .from("car-submissions")
        .upload(path, file, { cacheControl: "3600", upsert: false })

      const publicUrl = error
        ? undefined
        : supabase.storage.from("car-submissions").getPublicUrl(data.path).data.publicUrl

      setImages((prev) =>
        prev.map((img) =>
          img.preview === newImages[i].preview
            ? { ...img, uploading: false, url: publicUrl, error: error?.message }
            : img
        )
      )
    }

    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const removeImage = (preview: string) => {
    setImages((prev) => prev.filter((img) => img.preview !== preview))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Check if any image is still uploading
    if (images.some((img) => img.uploading)) {
      alert("Esperá a que terminen de subir las fotos.")
      return
    }

    setLoading(true)
    try {
      const image_urls = images.map((img) => img.url).filter(Boolean)

      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, image_urls }),
      })

      const data = await res.json()
      if (data.success) {
        setSubmitted(true)
      } else {
        alert(data.error || "Error al enviar. Intentá de nuevo.")
      }
    } catch {
      alert("Error de conexión. Intentá de nuevo.")
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#0a0e1a]">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-10%,rgba(59,130,246,0.12),transparent)]" />
        <div className="relative container mx-auto px-4 py-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center mx-auto mb-4">
            <Camera className="h-7 w-7 text-blue-400" />
          </div>
          <h1 className="text-3xl md:text-4xl font-extrabold text-white mb-3 tracking-tight">
            Publicá tu auto en AutosTucumán
          </h1>
          <p className="text-slate-400 text-lg max-w-md mx-auto">
            Gratis · Fácil · Llega a miles de compradores en Tucumán
          </p>
        </div>
      </section>

      {/* Form */}
      <section className="container mx-auto px-4 py-10">
        <div className="max-w-2xl mx-auto">
          {submitted ? (
            <div className="bg-[#1a2035] border border-green-500/20 rounded-2xl p-10 text-center">
              <div className="w-16 h-16 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-5">
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">¡Gracias por publicar!</h2>
              <p className="text-slate-400 mb-6">
                Recibimos tu consulta. Te contactamos en menos de 24hs para publicar tu auto.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold px-6 py-2.5 rounded-xl transition-all"
              >
                <Car className="h-4 w-4" />
                Volver al inicio
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Contact */}
              <div className="bg-[#1a2035] border border-white/[0.08] rounded-2xl p-6 md:p-8 space-y-5">
                <h2 className="text-base font-semibold text-white">Datos de contacto</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <Field label="Nombre completo" name="nombre" placeholder="Juan Pérez" value={form.nombre} onChange={handleChange} required />
                  <Field label="Teléfono / WhatsApp" name="telefono" placeholder="+54 381 XXX-XXXX" value={form.telefono} onChange={handleChange} required />
                </div>
                <Field label="Email" name="email" type="email" placeholder="juan@email.com" value={form.email} onChange={handleChange} required />
              </div>

              {/* Vehicle */}
              <div className="bg-[#1a2035] border border-white/[0.08] rounded-2xl p-6 md:p-8 space-y-5">
                <h2 className="text-base font-semibold text-white">Datos del vehículo</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <Field label="Marca" name="marca" placeholder="Toyota, Ford, VW..." value={form.marca} onChange={handleChange} required />
                  <Field label="Modelo" name="modelo" placeholder="Corolla, Ranger..." value={form.modelo} onChange={handleChange} required />
                  <Field label="Año" name="anio" type="number" placeholder="2018" value={form.anio} onChange={handleChange} />
                  <Field label="Precio (ARS)" name="precio" type="number" placeholder="4.000.000" value={form.precio} onChange={handleChange} />
                </div>
                <div>
                  <label className="block text-white/70 text-sm font-medium mb-1.5">
                    Descripción <span className="text-white/30 text-xs">(opcional)</span>
                  </label>
                  <textarea
                    name="descripcion"
                    placeholder="Estado del auto, kilometraje, extras, condiciones de venta..."
                    value={form.descripcion}
                    onChange={handleChange}
                    rows={4}
                    className="w-full bg-white/5 border border-white/10 text-white placeholder:text-white/30 rounded-xl px-4 py-3 text-sm focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all resize-none"
                  />
                </div>
              </div>

              {/* Photos */}
              <div className="bg-[#1a2035] border border-white/[0.08] rounded-2xl p-6 md:p-8 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-semibold text-white">Fotos del auto</h2>
                  <span className="text-xs text-slate-500">{images.length}/8 fotos</span>
                </div>
                <p className="text-xs text-slate-500">Subí hasta 8 fotos. La primera será la foto principal. JPG, PNG o WebP, máx. 10MB cada una.</p>

                {/* Photo grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {images.map((img, idx) => (
                    <div key={img.preview} className="relative aspect-square rounded-xl overflow-hidden bg-white/5 border border-white/10 group">
                      <img src={img.preview} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />

                      {/* Upload overlay */}
                      {img.uploading && (
                        <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-1">
                          <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          <span className="text-white text-xs">Subiendo...</span>
                        </div>
                      )}

                      {/* Error overlay */}
                      {img.error && !img.uploading && (
                        <div className="absolute inset-0 bg-red-900/60 flex items-center justify-center">
                          <span className="text-red-300 text-xs text-center px-2">Error al subir</span>
                        </div>
                      )}

                      {/* Main badge */}
                      {idx === 0 && !img.uploading && (
                        <div className="absolute bottom-1.5 left-1.5 bg-blue-600/90 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                          Principal
                        </div>
                      )}

                      {/* Remove button */}
                      <button
                        type="button"
                        onClick={() => removeImage(img.preview)}
                        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-red-600/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  {/* Add photo button */}
                  {images.length < 8 && (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="aspect-square rounded-xl border-2 border-dashed border-white/15 hover:border-blue-500/40 hover:bg-blue-500/5 flex flex-col items-center justify-center gap-2 transition-all group"
                    >
                      <div className="w-8 h-8 rounded-lg bg-white/5 group-hover:bg-blue-500/10 flex items-center justify-center transition-colors">
                        <Plus className="h-4 w-4 text-slate-500 group-hover:text-blue-400" />
                      </div>
                      <span className="text-xs text-slate-600 group-hover:text-slate-400 transition-colors">Agregar</span>
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileSelect}
                  className="hidden"
                />

                {images.length === 0 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-8 border-2 border-dashed border-white/10 hover:border-blue-500/30 hover:bg-blue-500/5 rounded-xl flex flex-col items-center justify-center gap-3 transition-all group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-white/5 group-hover:bg-blue-500/10 flex items-center justify-center transition-colors">
                      <ImageIcon className="h-6 w-6 text-slate-600 group-hover:text-blue-400" />
                    </div>
                    <div className="text-center">
                      <p className="text-sm text-slate-400 group-hover:text-slate-300 transition-colors font-medium">
                        <Upload className="h-3.5 w-3.5 inline mr-1" />
                        Subir fotos del auto
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">Click para seleccionar o arrastrá aquí</p>
                    </div>
                  </button>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || images.some((img) => img.uploading)}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold px-8 py-4 rounded-xl transition-all duration-200 shadow-sm shadow-blue-500/20 flex items-center justify-center gap-2 text-base"
              >
                {loading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Enviando...
                  </>
                ) : images.some((img) => img.uploading) ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Subiendo fotos...
                  </>
                ) : (
                  "Enviar solicitud →"
                )}
              </button>
            </form>
          )}

          {/* Trust badges */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6">
            {TRUST_BADGES.map((badge) => (
              <span key={badge} className="inline-flex items-center gap-1.5 bg-green-500/10 border border-green-500/20 text-green-400 text-xs px-3 py-1 rounded-full">
                <CheckCircle className="h-3 w-3" />
                {badge}
              </span>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}

function Field({
  label, name, type = "text", placeholder, value, onChange, required,
}: {
  label: string; name: string; type?: string; placeholder?: string
  value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void; required?: boolean
}) {
  return (
    <div>
      <label htmlFor={name} className="block text-white/70 text-sm font-medium mb-1.5">{label}</label>
      <input
        id={name} name={name} type={type} placeholder={placeholder}
        value={value} onChange={onChange} required={required}
        className="w-full bg-white/5 border border-white/10 text-white placeholder:text-white/30 rounded-xl px-4 py-3 text-sm focus:border-blue-500/60 focus:ring-2 focus:ring-blue-500/20 focus:outline-none transition-all"
      />
    </div>
  )
}
