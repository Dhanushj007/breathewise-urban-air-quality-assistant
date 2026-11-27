import type {
  AirQuality,
  AqiCategory,
  AssistantResponse,
  ChatMessage,
  Preferences,
  RoutineResponse,
} from '../types'

const configuredOrigin = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '')
const apiRoot = configuredOrigin ? `${configuredOrigin}/api` : '/api'

function readErrorDetail(payload: unknown): string | undefined {
  if (typeof payload !== 'object' || payload === null || !('detail' in payload)) {
    return undefined
  }
  return typeof payload.detail === 'string' ? payload.detail : undefined
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${apiRoot}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      signal: init?.signal ?? AbortSignal.timeout(15_000),
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new Error('The request took too long. Please try again.', { cause: error })
    }
    throw new Error('Could not reach BreatheWise. Check that the API is running and try again.', {
      cause: error,
    })
  }
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    throw new Error(readErrorDetail(body) || 'Something went wrong. Please try again.')
  }
  return body as T
}

export interface AssistantRequestPayload {
  message: string
  city: string
  lifestyle: Preferences['lifestyle']
  schedule: string
  current_aqi: number | null
  category: AqiCategory
  pollutants: AirQuality['pollutants'] | null
  history: ChatMessage[]
}

export const api = {
  airQuality: (city: string, signal?: AbortSignal) =>
    request<AirQuality>(`/air-quality?city=${encodeURIComponent(city)}`, signal ? { signal } : {}),
  airQualityCoordinates: (latitude: number, longitude: number, signal?: AbortSignal) =>
    request<AirQuality>(
      `/air-quality/coordinates?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}`,
      signal ? { signal } : {},
    ),
  routine: (city: string, preferences: Preferences, air: AirQuality | null) =>
    request<RoutineResponse>('/routine', {
      method: 'POST',
      body: JSON.stringify({
        city,
        ...preferences,
        current_aqi: air?.aqi ?? null,
        category: air?.category ?? 'Unavailable',
      }),
    }),
  assistant: (payload: AssistantRequestPayload) =>
    request<AssistantResponse>('/assistant', { method: 'POST', body: JSON.stringify(payload) }),
}
