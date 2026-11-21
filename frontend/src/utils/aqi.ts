import type { AqiCategory } from '../types'

export function getAqiCategory(value: number | null | undefined): AqiCategory {
  if (value == null || !Number.isFinite(value)) return 'Unavailable'
  if (value <= 50) return 'Good'
  if (value <= 100) return 'Moderate'
  if (value <= 150) return 'Poor'
  if (value <= 200) return 'Very Poor'
  return 'Severe'
}

export function getAqiTone(category: AqiCategory): string {
  const tones: Record<AqiCategory, string> = {
    Good: 'good',
    Moderate: 'moderate',
    Poor: 'poor',
    'Very Poor': 'very-poor',
    Severe: 'severe',
    Unavailable: 'unknown',
  }
  return tones[category]
}

export function formatValue(value: number | null | undefined, digits = 0): string {
  return value == null || !Number.isFinite(value) ? '—' : value.toFixed(digits)
}

export function precaution(category: AqiCategory): string {
  switch (category) {
    case 'Good':
      return 'Enjoy normal outdoor activity while conditions remain similar.'
    case 'Moderate':
      return 'Sensitive groups may choose shorter outdoor exertion near busy roads.'
    case 'Poor':
      return 'Reduce vigorous outdoor activity, especially for sensitive groups.'
    case 'Very Poor':
      return 'Limit prolonged outdoor exertion and follow local health alerts.'
    case 'Severe':
      return 'Keep outdoor activity brief and essential; move exercise indoors.'
    default:
      return 'Live AQI is unavailable. Check local authority updates before outdoor activity.'
  }
}
