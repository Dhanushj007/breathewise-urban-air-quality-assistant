export type AqiCategory = 'Good' | 'Moderate' | 'Poor' | 'Very Poor' | 'Severe' | 'Unavailable'

export interface Pollutants {
  pm2_5: number | null
  pm10: number | null
  no2: number | null
  o3: number | null
  so2: number | null
  co: number | null
}

export interface HourlyPoint {
  time: string
  aqi: number | null
  pm2_5: number | null
  pm10: number | null
}

export interface AirQuality {
  city: string
  country: string
  latitude: number
  longitude: number
  timezone: string
  source: string
  source_url: string
  status: 'model_estimate'
  updated_at: string
  aqi: number | null
  category: AqiCategory
  pollutants: Pollutants
  hourly: HourlyPoint[]
}

export interface RoutineBlock {
  period: 'Morning' | 'Afternoon' | 'Evening'
  title: string
  recommendation: string
  impact: string
}

export interface RoutineResponse {
  city: string
  aqi_context: string
  schedule_context: string
  blocks: RoutineBlock[]
  recommendation_source: 'rule_based'
}

export type AssistantProvider = 'gemini' | 'development_mock' | 'unavailable'

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface AssistantResponse {
  reply: string
  provider: AssistantProvider
  configured: boolean
}

export type NavKey =
  'overview' | 'assistant' | 'routine' | 'indoor' | 'sustainable' | 'family' | 'insights'

export interface Preferences {
  schedule: string
  activity: 'light' | 'moderate' | 'high'
  transport: 'transit' | 'car' | 'walk' | 'cycle' | 'remote'
  lifestyle: 'family' | 'student' | 'outdoor_worker' | 'sensitive' | 'general'
}
