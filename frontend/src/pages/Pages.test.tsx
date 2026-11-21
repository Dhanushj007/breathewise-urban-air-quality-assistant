import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AirQuality, Preferences, RoutineResponse } from '../types'
import { defaultPreferences } from '../utils/preferences'
import { RoutinePage } from './Pages'

afterEach(() => vi.unstubAllGlobals())

const air: AirQuality = {
  city: 'New Delhi',
  country: 'India',
  latitude: 28.61,
  longitude: 77.21,
  timezone: 'Asia/Kolkata',
  source: 'Open-Meteo Air Quality API · CAMS ENSEMBLE',
  source_url: 'https://open-meteo.com/en/docs/air-quality-api',
  status: 'model_estimate',
  updated_at: '2026-11-21T10:00:00Z',
  aqi: 168,
  category: 'Very Poor',
  pollutants: { pm2_5: 85, pm10: 120, no2: null, o3: 22, so2: null, co: 440 },
  hourly: [],
}

const plan: RoutineResponse = {
  city: 'New Delhi',
  aqi_context: 'Very Poor',
  schedule_context: '8 AM to 4 PM',
  recommendation_source: 'rule_based',
  blocks: [
    {
      period: 'Morning',
      title: 'Start indoors',
      recommendation: 'Check the air before leaving.',
      impact: 'Avoids unnecessary exposure.',
    },
    {
      period: 'Afternoon',
      title: 'Choose transit',
      recommendation: 'Use public transport.',
      impact: 'Reduces individual car trips.',
    },
    {
      period: 'Evening',
      title: 'Clearer home air',
      recommendation: 'Avoid indoor smoke.',
      impact: 'Supports shared indoor air.',
    },
  ],
}

function RoutineHarness({ onAsk }: { onAsk: (prompt: string) => void }) {
  const [preferences, setPreferences] = useState<Preferences>(defaultPreferences)
  return (
    <RoutinePage
      city="New Delhi"
      air={air}
      preferences={preferences}
      onPreferences={setPreferences}
      onAskAssistant={onAsk}
    />
  )
}

describe('RoutinePage', () => {
  it('sends the selected lifestyle, schedule, transport and live AQI into the rule-based plan', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => plan })
    vi.stubGlobal('fetch', fetchMock)
    const onAsk = vi.fn()
    render(<RoutineHarness onAsk={onAsk} />)

    fireEvent.change(screen.getByLabelText('Work or school schedule'), {
      target: { value: '8 AM to 4 PM' },
    })
    fireEvent.change(screen.getByLabelText('Outdoor activity'), { target: { value: 'high' } })
    fireEvent.change(screen.getByLabelText('Usual transport'), { target: { value: 'cycle' } })
    fireEvent.change(screen.getByLabelText('Who should the plan consider?'), {
      target: { value: 'outdoor_worker' },
    })
    fireEvent.click(screen.getByRole('button', { name: /build my daily plan/i }))

    expect(
      await screen.findByRole('heading', { name: 'A thoughtful day in New Delhi' }),
    ).toBeInTheDocument()
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit
    expect(JSON.parse(String(options.body))).toMatchObject({
      city: 'New Delhi',
      schedule: '8 AM to 4 PM',
      activity: 'high',
      transport: 'cycle',
      lifestyle: 'outdoor_worker',
      current_aqi: 168,
      category: 'Very Poor',
    })

    fireEvent.click(screen.getByRole('button', { name: /ask ai to adapt this plan/i }))
    await waitFor(() => expect(onAsk).toHaveBeenCalledOnce())
    expect(onAsk.mock.calls[0]?.[0]).toContain('outdoor_worker')
  })
})
