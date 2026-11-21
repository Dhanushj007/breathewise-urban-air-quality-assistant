import { renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useAirQuality } from './useAirQuality'

afterEach(() => vi.unstubAllGlobals())

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: async () => body }
}

describe('useAirQuality', () => {
  it('does not request or imply live data until a location is provided', () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useAirQuality('  '))

    expect(result.current).toEqual({ data: null, loading: false, error: null })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('shows pending state and loads the searched city', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ city: 'New Delhi', aqi: 168 }))
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useAirQuality(' New Delhi '))
    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.data?.city).toBe('New Delhi'))
    expect(result.current).toMatchObject({ loading: false, error: null })
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/air-quality?city=New%20Delhi')
  })

  it('uses explicit coordinates and gives a safe error on API failure', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        jsonResponse({ detail: 'Air quality data is temporarily unavailable.' }, false),
      )
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useAirQuality('', { latitude: 28.61, longitude: 77.21 }))

    await waitFor(() =>
      expect(result.current.error).toBe('Air quality data is temporarily unavailable.'),
    )
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/api/air-quality/coordinates?latitude=28.61')
    expect(result.current.data).toBeNull()
  })
})
