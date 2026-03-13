import { AdminSidebar } from "@/components/admin/sidebar"

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#0f172a] flex">
      <AdminSidebar />
      <div className="flex-1 pl-64 min-h-screen">
        <main className="p-8 text-slate-100">{children}</main>
      </div>
    </div>
  )
}
