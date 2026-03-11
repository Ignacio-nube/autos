import { Badge } from "@/components/ui/badge"
import { SOURCE_COLORS } from "@/lib/constants"

export function SourceBadge({ name, slug }: { name: string; slug: string }) {
  const color = SOURCE_COLORS[slug] || '#666'
  return (
    <Badge style={{ backgroundColor: color, color: color === '#FFE600' ? '#000' : '#fff' }}>
      {name}
    </Badge>
  )
}
