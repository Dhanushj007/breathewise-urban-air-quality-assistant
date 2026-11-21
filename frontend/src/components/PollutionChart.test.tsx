import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { HourlyPoint } from '../types'
import { PollutionChart } from './PollutionChart'

const points: HourlyPoint[] = [
  { time: '2026-11-21T08:00', aqi: 120, pm2_5: 40, pm10: 55 },
  { time: '2026-11-21T09:00', aqi: 150, pm2_5: 60, pm10: null },
  { time: '2026-11-21T10:00', aqi: 145, pm2_5: 52, pm10: 61 },
]

describe('PollutionChart', () => {
  it('provides a labelled trend and an accessible table that follows the selected metric', () => {
    render(<PollutionChart points={points} />)

    expect(screen.getByRole('img', { name: /AQI hourly model estimates/ })).toBeInTheDocument()
    expect(screen.getByText('Rising')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'PM2.5' }))
    expect(screen.getByRole('button', { name: 'PM2.5' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByText('View chart data table'))
    const table = screen.getByRole('table', { name: /PM2.5 hourly model estimates/i })
    expect(within(table).getAllByRole('row')).toHaveLength(4)
    expect(within(table).getByText('60.0')).toBeInTheDocument()
  })

  it('explains when hourly trend data is unavailable', () => {
    render(<PollutionChart points={[]} />)

    expect(screen.getByText('Hourly trend is unavailable right now.')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })
})
