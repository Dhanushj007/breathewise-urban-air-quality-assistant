import { getAqiTone } from '../utils/aqi'
import type { AqiCategory } from '../types'

export function AqiBadge({
  category,
  compact = false,
}: {
  category: AqiCategory
  compact?: boolean
}) {
  return (
    <span className={`aqi-badge tone-${getAqiTone(category)}${compact ? ' compact' : ''}`}>
      <span className="tone-dot" aria-hidden="true" />
      {category}
    </span>
  )
}
