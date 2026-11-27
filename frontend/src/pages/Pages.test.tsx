import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { AirQuality, Preferences, RoutineResponse } from '../types'
import { defaultPreferences } from '../utils/preferences'
import { FamilyPage } from './FamilyPage'
import { IndoorPage } from './IndoorPage'
import { InsightsPage } from './InsightsPage'
import { RoutinePage } from './RoutinePage'
import { SustainablePage } from './SustainablePage'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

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

describe('IndoorPage', () => {
  it('shows room-specific steps and ventilation guidance', () => {
    render(<IndoorPage category="Severe" />)

    expect(screen.getByRole('heading', { name: 'Living room' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Kitchen' })).toBeInTheDocument()
    expect(screen.getByText(/exhaust fan that vents outdoors/i)).toBeInTheDocument()
    expect(
      screen.getByText(/Ventilate when the outdoor air is relatively cleaner/i),
    ).toBeInTheDocument()
    expect(screen.getByText('Severe')).toBeInTheDocument()
  })
})

describe('SustainablePage', () => {
  it('tracks and persists selected actions on this device', async () => {
    render(<SustainablePage />)

    const progress = screen.getByRole('progressbar', { name: 'Sustainable actions explored' })
    expect(progress).toHaveAttribute('aria-valuenow', '0')

    fireEvent.click(screen.getByRole('button', { name: 'Mark Choose a shared ride as explored' }))

    expect(
      screen.getByRole('button', { name: 'Unmark Choose a shared ride as explored' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => {
      expect(JSON.parse(localStorage.getItem('breathewise-actions') ?? '[]')).toContain('transit')
    })
  })
})

describe('FamilyPage', () => {
  it('shows general guidance for the listed sensitive groups', () => {
    render(<FamilyPage category="Severe" />)

    expect(screen.getByRole('heading', { name: 'Children' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Older adults' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Outdoor workers' })).toBeInTheDocument()
    expect(
      screen.getByText(/does not diagnose conditions or recommend medicines/i),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Severe')).toHaveLength(2)
  })
})

describe('InsightsPage', () => {
  it('shows measured-source context, pollutant availability, and hourly trend data', () => {
    const airWithTrend: AirQuality = {
      ...air,
      hourly: [
        { time: '2026-11-21T08:00', aqi: 150, pm2_5: 72, pm10: 100 },
        { time: '2026-11-21T09:00', aqi: 160, pm2_5: 80, pm10: 108 },
        { time: '2026-11-21T10:00', aqi: 168, pm2_5: 85, pm10: 120 },
      ],
    }
    render(<InsightsPage air={airWithTrend} />)

    expect(screen.getByRole('heading', { name: /New Delhi, India/ })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /AQI hourly model estimates/ })).toBeInTheDocument()
    expect(screen.getByText('Fine particles can reach deep into the lungs.')).toBeInTheDocument()
    expect(screen.getAllByText('Unavailable').length).toBeGreaterThan(0)
    expect(
      screen.getByText(/No personal savings or avoided emissions are quantified/i),
    ).toBeInTheDocument()
  })

  it('explains when location data is unavailable', () => {
    render(<InsightsPage air={null} />)

    expect(
      screen.getByRole('heading', { name: 'Pollution insights are waiting' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Search for a city to see current model estimates/i),
    ).toBeInTheDocument()
  })
})
