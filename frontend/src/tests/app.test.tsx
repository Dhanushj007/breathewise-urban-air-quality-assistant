import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from '../App'
import { getAqiCategory } from '../utils/aqi'

function airResponse(city = 'New Delhi') {
  return {
    city,
    country: 'India',
    latitude: 28.61,
    longitude: 77.21,
    timezone: 'Asia/Kolkata',
    source: 'Open-Meteo Air Quality API · CAMS ENSEMBLE',
    source_url: 'https://open-meteo.com/en/docs/air-quality-api',
    status: 'model_estimate',
    updated_at: '2026-01-01T10:00:00Z',
    aqi: 168,
    category: 'Very Poor',
    pollutants: { pm2_5: 85.4, pm10: 120.2, no2: null, o3: 22.4, so2: null, co: 440.1 },
    hourly: [
      { time: '2026-01-01T08:00', aqi: 164, pm2_5: 83, pm10: 118 },
      { time: '2026-01-01T09:00', aqi: 168, pm2_5: 85, pm10: 120 },
    ],
  }
}

describe('BreatheWise workflows', () => {
  it('classifies every requested AQI band without hiding unavailable data', () => {
    expect([0, 51, 101, 151, 201, null].map(getAqiCategory)).toEqual([
      'Good',
      'Moderate',
      'Poor',
      'Very Poor',
      'Severe',
      'Unavailable',
    ])
  })

  it('starts without inventing live air data and loads the searched city', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => airResponse() })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    expect(
      screen.getByRole('heading', { name: /where should we check the air/i }),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
    fireEvent.change(screen.getByRole('textbox', { name: /search city/i }), {
      target: { value: 'New Delhi' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search for city/i }))

    expect(await screen.findByText('Very Poor')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'AQI 168, Very Poor' })).toBeInTheDocument()
    expect(screen.getByText(/model estimates · not local sensor measurements/i)).toBeInTheDocument()
    expect(fetchMock.mock.calls[0]?.[0]).toContain('New%20Delhi')
    vi.unstubAllGlobals()
  })

  it('passes incomplete pollutant data through as unavailable instead of making up values', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => airResponse() }))
    render(<App />)
    fireEvent.change(screen.getByRole('textbox', { name: /search city/i }), {
      target: { value: 'New Delhi' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search for city/i }))
    await screen.findByText('Very Poor')
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
    vi.unstubAllGlobals()
  })

  it('shows the backend Gemini configuration response honestly', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        reply:
          'Gemini is not configured on this server. Add GEMINI_API_KEY to the backend environment to enable the live assistant.',
        provider: 'gemini',
        configured: false,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    fireEvent.click(
      within(screen.getByRole('navigation', { name: 'Primary' })).getByRole('button', {
        name: /AI assistant/i,
      }),
    )
    fireEvent.change(await screen.findByRole('textbox', { name: /ask an air quality question/i }), {
      target: { value: 'What should I do today?' },
    })
    fireEvent.click(screen.getByRole('button', { name: /send message/i }))
    expect(await screen.findByText(/Gemini is not configured on this server/i)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/assistant',
      expect.objectContaining({ method: 'POST' }),
    )
    vi.unstubAllGlobals()
  })

  it('builds a routine using validated, location-specific AQI context', async () => {
    const response = {
      city: 'New Delhi',
      aqi_context: 'Very Poor',
      schedule_context: '9 to 5',
      blocks: [
        {
          period: 'Morning',
          title: 'Plan a cleaner start',
          recommendation: 'Check conditions before leaving.',
          impact: 'Avoid a highly polluted period.',
        },
        {
          period: 'Afternoon',
          title: 'Match activity to the air',
          recommendation: 'Move exercise indoors.',
          impact: 'Reduce outdoor exertion.',
        },
        {
          period: 'Evening',
          title: 'Reset indoor air',
          recommendation: 'Avoid smoke indoors.',
          impact: 'Supports cleaner shared air.',
        },
      ],
    }
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => response })
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /daily routine/i }))
    fireEvent.click(await screen.findByRole('button', { name: /build my daily plan/i }))
    expect(await screen.findByText(/a thoughtful day in new delhi/i)).toBeInTheDocument()
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/routine',
        expect.objectContaining({ method: 'POST' }),
      ),
    )
    vi.unstubAllGlobals()
  })

  it('requests browser location only after the user opts in', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => airResponse('Current location') })
    vi.stubGlobal('fetch', fetchMock)
    const original = Object.getOwnPropertyDescriptor(navigator, 'geolocation')
    const position = {
      coords: {
        latitude: 37.77,
        longitude: -122.42,
        accuracy: 100,
        altitude: null,
        altitudeAccuracy: null,
        heading: null,
        speed: null,
        toJSON: () => ({}),
      },
      timestamp: Date.now(),
      toJSON: () => ({}),
    } as unknown as GeolocationPosition
    const getCurrentPosition = vi.fn((success: PositionCallback) => success(position))
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition },
    })
    render(<App />)

    expect(getCurrentPosition).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: /use my current location/i }))
    expect(getCurrentPosition).toHaveBeenCalledTimes(1)
    expect(await screen.findByText(/Current location/)).toBeInTheDocument()
    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      '/api/air-quality/coordinates?latitude=37.77&longitude=-122.42',
    )

    if (original) Object.defineProperty(navigator, 'geolocation', original)
    else Reflect.deleteProperty(navigator, 'geolocation')
    vi.unstubAllGlobals()
  })

  it('shows invalid-city API errors without replacing them with sample data', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ detail: 'No matching city was found.' }),
      }),
    )
    render(<App />)
    fireEvent.change(screen.getByRole('textbox', { name: /search city/i }), {
      target: { value: 'NoSuchCity' },
    })
    fireEvent.click(screen.getByRole('button', { name: /search for city/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No matching city was found.')
    vi.unstubAllGlobals()
  })
})
