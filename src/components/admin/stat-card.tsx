import { type LucideIcon } from "lucide-react"

interface StatCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  color?: "blue" | "green" | "yellow" | "red" | "purple"
  trend?: { value: number; label: string }
}

const colorMap = {
  blue: { bg: "bg-blue-50", icon: "text-[#4361ee] bg-blue-100", border: "border-blue-200" },
  green: { bg: "bg-green-50", icon: "text-green-600 bg-green-100", border: "border-green-200" },
  yellow: { bg: "bg-yellow-50", icon: "text-yellow-600 bg-yellow-100", border: "border-yellow-200" },
  red: { bg: "bg-red-50", icon: "text-red-600 bg-red-100", border: "border-red-200" },
  purple: { bg: "bg-purple-50", icon: "text-purple-600 bg-purple-100", border: "border-purple-200" },
}

export function StatCard({ title, value, subtitle, icon: Icon, color = "blue", trend }: StatCardProps) {
  const colors = colorMap[color]
  return (
    <div className={`bg-white rounded-xl border p-6 shadow-sm`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-3xl font-bold text-slate-900 mt-1">{value}</p>
          {subtitle && <p className="text-sm text-slate-500 mt-1">{subtitle}</p>}
          {trend && (
            <p className={`text-xs mt-2 font-medium ${trend.value >= 0 ? "text-green-600" : "text-red-500"}`}>
              {trend.value >= 0 ? "↑" : "↓"} {Math.abs(trend.value)} {trend.label}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${colors.icon}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </div>
  )
}
