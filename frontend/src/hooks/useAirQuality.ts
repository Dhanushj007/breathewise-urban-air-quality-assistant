import { useEffect, useState } from 'react'
import { api } from '../services/api'
import type { AirQuality } from '../types'

interface AirQualityState {
  requestKey: string
  data: AirQuality | null
  loading: boolean
  error: string | null
}

export function useAirQuality(
  city: string,
  coordinates: { latitude: number; longitude: number } | null = null,
  refreshKey = 0,
) {
  const query = city.trim()
  const latitude = coordinates?.latitude
  const longitude = coordinates?.longitude
  const hasCoordinates = latitude != null && longitude != null
  const requestKey = JSON.stringify([query, latitude ?? null, longitude ?? null, refreshKey])
  const [state, setState] = useState<AirQualityState>({
    requestKey: '',
    data: null,
    loading: false,
    error: null,
  })
  useEffect(() => {
    if (!query && !hasCoordinates) return
    let stopped = false
    const controllers = new Set<AbortController>()
    const refresh = (showLoading: boolean) => {
      if (showLoading) {
        setState((current) => ({ ...current, requestKey, loading: true, error: null }))
      }
      const controller = new AbortController()
      controllers.add(controller)
      const request =
        latitude != null && longitude != null
          ? api.airQualityCoordinates(latitude, longitude, controller.signal)
          : api.airQuality(query, controller.signal)
      request
        .then((data) => {
          if (!stopped) setState({ requestKey, data, loading: false, error: null })
        })
        .catch((error: unknown) => {
          if (controller.signal.aborted || stopped) return
          setState((current) => ({
            ...current,
            requestKey,
            loading: false,
            data: null,
            error: error instanceof Error ? error.message : 'Air quality could not be loaded.',
          }))
        })
        .finally(() => controllers.delete(controller))
    }
    refresh(false)
    const timer = window.setInterval(() => refresh(true), 5 * 60 * 1000)
    return () => {
      stopped = true
      window.clearInterval(timer)
      controllers.forEach((controller) => controller.abort())
    }
  }, [hasCoordinates, latitude, longitude, query, refreshKey, requestKey])
  const hasLocation = Boolean(query || hasCoordinates)
  const isCurrent = state.requestKey === requestKey
  return {
    data: isCurrent ? state.data : null,
    loading: hasLocation && (!isCurrent || state.loading),
    error: isCurrent ? state.error : null,
  }
}
