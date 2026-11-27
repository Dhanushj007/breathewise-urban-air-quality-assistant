import type { Pollutants } from '../types'

export type PollutantKey = keyof Pollutants

export interface PollutantDefinition {
  key: PollutantKey
  name: string
  description: string
  unit: string
  insightDescription: string
  color: string
  tone: string
}

export const pollutantDefinitions: readonly PollutantDefinition[] = [
  {
    key: 'pm2_5',
    name: 'PM2.5',
    description: 'Fine particles',
    unit: 'µg/m³',
    insightDescription: 'Fine particles can reach deep into the lungs.',
    color: '#de8f73',
    tone: 'coral',
  },
  {
    key: 'pm10',
    name: 'PM10',
    description: 'Coarse particles',
    unit: 'µg/m³',
    insightDescription: 'Larger airborne particles from dust and combustion.',
    color: '#e0b54f',
    tone: 'amber',
  },
  {
    key: 'no2',
    name: 'NO₂',
    description: 'Nitrogen dioxide',
    unit: 'µg/m³',
    insightDescription: 'Often associated with traffic and fuel combustion.',
    color: '#9c8bb8',
    tone: 'violet',
  },
  {
    key: 'o3',
    name: 'O₃',
    description: 'Ozone',
    unit: 'µg/m³',
    insightDescription: 'Ground-level ozone can irritate airways.',
    color: '#78a887',
    tone: 'green',
  },
  {
    key: 'so2',
    name: 'SO₂',
    description: 'Sulphur dioxide',
    unit: 'µg/m³',
    insightDescription: 'A gas produced mainly by burning sulfur-containing fuels.',
    color: '#6c9fab',
    tone: 'blue',
  },
  {
    key: 'co',
    name: 'CO',
    description: 'Carbon monoxide',
    unit: 'µg/m³',
    insightDescription: 'A colorless gas from incomplete combustion.',
    color: '#77877e',
    tone: 'slate',
  },
]
