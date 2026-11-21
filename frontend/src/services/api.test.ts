import { afterEach, describe, expect, it, vi } from 'vitest'
import { api } from './api'

afterEach(() => vi.unstubAllGlobals())

describe('API client', () => {
  it('encodes city input before making a request', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ city: 'New Delhi' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await api.airQuality('New Delhi & NCR')

    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/air-quality?city=New%20Delhi%20%26%20NCR')
  })

  it('surfaces safe API validation messages', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({ detail: 'No matching city was found.' }),
      }),
    )

    await expect(api.airQuality('Nowhereville')).rejects.toThrow('No matching city was found.')
  })

  it('uses a generic message for network failures and retains the cause for diagnostics', async () => {
    const cause = new TypeError('network detail')
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(cause))

    let failure: unknown
    try {
      await api.airQuality('Delhi')
    } catch (error) {
      failure = error
    }

    expect(failure).toBeInstanceOf(Error)
    if (!(failure instanceof Error)) throw new Error('Expected a request error.')
    expect(failure.message).toBe(
      'Could not reach BreatheWise. Check that the API is running and try again.',
    )
    expect(failure.cause).toBe(cause)
    expect(failure.message).not.toContain('network detail')
  })

  it('sends personalization context to the backend without any credential fields', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ reply: 'Advice' }) })
    vi.stubGlobal('fetch', fetchMock)

    await api.assistant({
      message: 'How should I commute?',
      city: 'Delhi',
      lifestyle: 'family',
      schedule: '9 AM to 5 PM',
      current_aqi: 168,
      category: 'Very Poor',
      pollutants: null,
      history: [],
    })

    const options = fetchMock.mock.calls[0]?.[1] as RequestInit
    const payload = JSON.parse(String(options.body)) as Record<string, unknown>
    expect(payload).toMatchObject({ city: 'Delhi', lifestyle: 'family', current_aqi: 168 })
    expect(Object.keys(payload).some((key) => /api.?key|secret|token/i.test(key))).toBe(false)
  })
})
