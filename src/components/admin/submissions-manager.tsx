"use client"

import { useState } from "react"
import { CheckCircle, X, Star, StarOff, Phone, Mail, Car, Calendar, DollarSign, Clock, ChevronDown, ChevronUp, ImageIcon } from "lucide-react"

interface Submission {
  id: string
  nombre: string
  telefono: string
  email: string
  marca: string
  modelo: string
  anio: number | null
  precio: number | null
  descripcion: string | null
  image_urls: string[]
  status: "pending" | "approved" | "rejected"
  is_featured: boolean
  admin_notes: string | null
  approved_car_id: number | null
  created_at: string
}

export function SubmissionsManager({ initialSubmissions }: { initialSubmissions: Submission[] }) {
  const [submissions, setSubmissions] = useState(initialSubmissions)
  const [loading, setLoading] = useState<Record<string, string>>({})
  const [tab, setTab] = useState<"pending" | "approved" | "rejected">("pending")
  const [expanded, setExpanded] = useState<string | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [imageModal, setImageModal] = useState<{ urls: string[]; idx: number } | null>(null)

  const filtered = submissions.filter((s) => s.status === tab)

  const act = async (id: string, action: string, extra?: object) => {
    setLoading((p) => ({ ...p, [id]: action }))
    const res = await fetch("/api/admin/submissions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action, admin_notes: notes[id] || null, ...extra }),
    })
    const data = await res.json()
    if (data.success) {
      setSubmissions((prev) =>
        prev.map((s) => {
          if (s.id !== id) return s
          if (action === "approve") return { ...s, status: "approved", approved_car_id: data.car_id }
          if (action === "reject") return { ...s, status: "rejected" }
          if (action === "toggle_featured") return { ...s, is_featured: data.is_featured }
          return s
        })
      )
    } else {
      alert(data.error || "Error")
    }
    setLoading((p) => { const n = { ...p }; delete n[id]; return n })
  }

  const tabs = [
    { key: "pending", label: "Pendientes", color: "text-yellow-400" },
    { key: "approved", label: "Aprobados", color: "text-green-400" },
    { key: "rejected", label: "Rechazados", color: "text-red-400" },
  ] as const

  const fmt = (n: number | null) => n != null ? `$${n.toLocaleString("es-AR")}` : "—"
  const fmtDate = (s: string) => new Date(s).toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

  return (
    <>
      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-slate-200">
        {tabs.map((t) => {
          const count = submissions.filter((s) => s.status === t.key).length
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
                tab === t.key
                  ? "border-[#4361ee] text-[#4361ee]"
                  : "border-transparent text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
              {count > 0 && (
                <span className={`ml-2 text-xs font-bold px-1.5 py-0.5 rounded-full ${
                  tab === t.key ? "bg-[#4361ee]/15 text-[#4361ee]" : "bg-slate-100 text-slate-500"
                }`}>
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-slate-400">
          <Car className="h-10 w-10 mx-auto mb-3 opacity-30" />
          <p className="text-sm">No hay publicaciones {tab === "pending" ? "pendientes" : tab === "approved" ? "aprobadas" : "rechazadas"}</p>
        </div>
      )}

      <div className="space-y-4">
        {filtered.map((sub) => {
          const isOpen = expanded === sub.id
          const isLoading = !!loading[sub.id]

          return (
            <div key={sub.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              {/* Header row */}
              <div className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-4 min-w-0">
                  {/* Thumbnail */}
                  <div
                    className="w-14 h-14 rounded-lg bg-slate-100 overflow-hidden shrink-0 cursor-pointer"
                    onClick={() => sub.image_urls?.length > 0 && setImageModal({ urls: sub.image_urls, idx: 0 })}
                  >
                    {sub.image_urls?.[0] ? (
                      <img src={sub.image_urls[0]} alt="foto" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <ImageIcon className="h-5 w-5 text-slate-300" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-slate-800 text-sm">
                        {sub.marca} {sub.modelo} {sub.anio ? `(${sub.anio})` : ""}
                      </p>
                      {sub.precio != null && (
                        <span className="text-xs font-bold text-[#4361ee]">{fmt(sub.precio)}</span>
                      )}
                      {sub.is_featured && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-yellow-600 bg-yellow-50 border border-yellow-200 px-2 py-0.5 rounded-full">
                          <Star className="h-3 w-3 fill-yellow-500" />
                          Destacado
                        </span>
                      )}
                      {sub.image_urls?.length > 0 && (
                        <span className="text-xs text-slate-400">{sub.image_urls.length} foto{sub.image_urls.length > 1 ? "s" : ""}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 truncate">{sub.nombre} · {sub.telefono}</p>
                    <p className="text-xs text-slate-400">{fmtDate(sub.created_at)}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 ml-3">
                  {tab === "pending" && (
                    <>
                      <button
                        onClick={() => act(sub.id, "approve")}
                        disabled={isLoading}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-600 hover:bg-green-700 text-white transition-colors disabled:opacity-50"
                      >
                        <CheckCircle className="h-3.5 w-3.5" />
                        {loading[sub.id] === "approve" ? "Aprobando..." : "Aprobar"}
                      </button>
                      <button
                        onClick={() => act(sub.id, "reject")}
                        disabled={isLoading}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-100 hover:bg-red-200 text-red-700 transition-colors disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" />
                        Rechazar
                      </button>
                    </>
                  )}
                  {tab === "approved" && (
                    <button
                      onClick={() => act(sub.id, "toggle_featured")}
                      disabled={isLoading}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                        sub.is_featured
                          ? "bg-yellow-100 hover:bg-yellow-200 text-yellow-700"
                          : "bg-slate-100 hover:bg-slate-200 text-slate-600"
                      }`}
                    >
                      {sub.is_featured ? <StarOff className="h-3.5 w-3.5" /> : <Star className="h-3.5 w-3.5" />}
                      {loading[sub.id] === "toggle_featured" ? "..." : sub.is_featured ? "Quitar destacado" : "Destacar"}
                    </button>
                  )}
                  <button
                    onClick={() => setExpanded(isOpen ? null : sub.id)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {/* Expanded detail */}
              {isOpen && (
                <div className="border-t border-slate-100 px-5 py-4 bg-slate-50/50 space-y-4">
                  {/* Contact & Car info */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Contacto</p>
                      <p className="flex items-center gap-2 text-slate-700">
                        <span className="font-medium text-slate-800">{sub.nombre}</span>
                      </p>
                      <p className="flex items-center gap-2 text-slate-600">
                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                        <a href={`tel:${sub.telefono}`} className="hover:text-blue-600">{sub.telefono}</a>
                      </p>
                      <p className="flex items-center gap-2 text-slate-600">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        <a href={`mailto:${sub.email}`} className="hover:text-blue-600">{sub.email}</a>
                      </p>
                    </div>
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Vehículo</p>
                      <p className="flex items-center gap-2 text-slate-700">
                        <Car className="h-3.5 w-3.5 text-slate-400" />
                        {sub.marca} {sub.modelo}
                      </p>
                      {sub.anio && (
                        <p className="flex items-center gap-2 text-slate-600">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {sub.anio}
                        </p>
                      )}
                      {sub.precio != null && (
                        <p className="flex items-center gap-2 text-slate-600">
                          <DollarSign className="h-3.5 w-3.5 text-slate-400" />
                          {fmt(sub.precio)} ARS
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  {sub.descripcion && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Descripción</p>
                      <p className="text-sm text-slate-600 leading-relaxed">{sub.descripcion}</p>
                    </div>
                  )}

                  {/* Photos */}
                  {sub.image_urls?.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                        Fotos ({sub.image_urls.length})
                      </p>
                      <div className="flex gap-2 flex-wrap">
                        {sub.image_urls.map((url, i) => (
                          <button
                            key={url}
                            type="button"
                            onClick={() => setImageModal({ urls: sub.image_urls, idx: i })}
                            className="w-20 h-20 rounded-lg overflow-hidden bg-slate-100 hover:opacity-80 transition-opacity"
                          >
                            <img src={url} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Admin notes + actions */}
                  {tab === "pending" && (
                    <div>
                      <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Nota interna (opcional)</p>
                      <textarea
                        value={notes[sub.id] || ""}
                        onChange={(e) => setNotes((p) => ({ ...p, [sub.id]: e.target.value }))}
                        placeholder="Razón del rechazo, observaciones..."
                        rows={2}
                        className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-[#4361ee]/30"
                      />
                    </div>
                  )}

                  {sub.admin_notes && (
                    <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      <p className="text-xs font-semibold text-amber-700 mb-0.5">Nota admin</p>
                      <p className="text-sm text-amber-800">{sub.admin_notes}</p>
                    </div>
                  )}

                  {tab === "approved" && sub.approved_car_id && (
                    <div className="flex items-center gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                      <CheckCircle className="h-3.5 w-3.5" />
                      <span>Publicado en la web — Car ID #{sub.approved_car_id}</span>
                      <a href={`/auto/${sub.approved_car_id}`} target="_blank" className="ml-auto underline hover:no-underline">Ver publicación</a>
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Image lightbox */}
      {imageModal && (
        <div
          className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          onClick={() => setImageModal(null)}
        >
          <button
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
            onClick={() => setImageModal(null)}
          >
            <X className="h-5 w-5" />
          </button>

          <img
            src={imageModal.urls[imageModal.idx]}
            alt="Vista ampliada"
            className="max-w-full max-h-[80vh] rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />

          {imageModal.urls.length > 1 && (
            <div className="absolute bottom-6 flex gap-2" onClick={(e) => e.stopPropagation()}>
              {imageModal.urls.map((url, i) => (
                <button
                  key={url}
                  onClick={() => setImageModal({ ...imageModal, idx: i })}
                  className={`w-12 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                    i === imageModal.idx ? "border-blue-400 opacity-100" : "border-transparent opacity-50 hover:opacity-75"
                  }`}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  )
}
