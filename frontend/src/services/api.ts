import type { AirQuality, AssistantResponse, Preferences, RoutineResponse } from '../types'

const configuredOrigin = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/$/, '')
const apiRoot = configuredOrigin ? `${configuredOrigin}/api` : '/api'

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
  const body = (await response.json().catch(() => ({}))) as { detail?: string }
  if (!response.ok) throw new Error(body.detail || 'Something went wrong. Please try again.')
  return body as T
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
  assistant: (payload: {
    message: string
    city: string
    lifestyle: string
    schedule: string
    current_aqi: number | null
    category: string
    pollutants: AirQuality['pollutants'] | null
    history: { role: 'user' | 'assistant'; content: string }[]
  }) => request<AssistantResponse>('/assistant', { method: 'POST', body: JSON.stringify(payload) }),
}
