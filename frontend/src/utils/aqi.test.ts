import { describe, expect, it } from 'vitest'
import { formatValue, getAqiCategory, precaution } from './aqi'

describe('AQI helpers', () => {
  it.each([
    [0, 'Good'],
    [50, 'Good'],
    [51, 'Moderate'],
    [100, 'Moderate'],
    [101, 'Poor'],
    [150, 'Poor'],
    [151, 'Very Poor'],
    [200, 'Very Poor'],
    [201, 'Severe'],
    [null, 'Unavailable'],
    [Number.NaN, 'Unavailable'],
    [Number.POSITIVE_INFINITY, 'Unavailable'],
  ] as const)('classifies %s as %s', (value, category) => {
    expect(getAqiCategory(value)).toBe(category)
  })

  it('formats measured values and marks missing values as unavailable', () => {
    expect(formatValue(12.345, 1)).toBe('12.3')
    expect(formatValue(null)).toBe('—')
    expect(formatValue(Number.NaN)).toBe('—')
  })

  it('changes general precautions by AQI category without prescribing treatment', () => {
    expect(precaution('Good')).toContain('normal outdoor activity')
    expect(precaution('Severe')).toContain('move exercise indoors')
    expect(precaution('Unavailable')).toContain('Live AQI is unavailable')
  })
})
