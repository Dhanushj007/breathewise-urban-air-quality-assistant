import { Activity, Droplets, Leaf, Wind } from 'lucide-react'
import type { Pollutants } from '../types'
import { formatValue } from '../utils/aqi'

const cards = [
  {
    key: 'pm2_5',
    name: 'PM2.5',
    description: 'Fine particles',
    unit: 'µg/m³',
    icon: Wind,
    color: 'coral',
  },
  {
    key: 'pm10',
    name: 'PM10',
    description: 'Coarse particles',
    unit: 'µg/m³',
    icon: Wind,
    color: 'amber',
  },
  {
    key: 'no2',
    name: 'NO₂',
    description: 'Nitrogen dioxide',
    unit: 'µg/m³',
    icon: Activity,
    color: 'violet',
  },
  { key: 'o3', name: 'O₃', description: 'Ozone', unit: 'µg/m³', icon: Leaf, color: 'green' },
  {
    key: 'so2',
    name: 'SO₂',
    description: 'Sulphur dioxide',
    unit: 'µg/m³',
    icon: Droplets,
    color: 'blue',
  },
  {
    key: 'co',
    name: 'CO',
    description: 'Carbon monoxide',
    unit: 'µg/m³',
    icon: Activity,
    color: 'slate',
  },
] as const

export function PollutantCards({ pollutants }: { pollutants: Pollutants }) {
  return (
    <div className="pollutant-grid">
      {cards.map(({ key, name, description, unit, icon: Icon, color }) => (
        <article className="pollutant-card" key={key}>
          <div className="pollutant-top">
            <div className={`pollutant-icon ${color}`}>
              <Icon size={17} />
            </div>
            <span className="value-type">MODEL</span>
          </div>
          <div className="pollutant-value">
            {formatValue(pollutants[key], 1)}
            <span>{unit}</span>
          </div>
          <div className="pollutant-name">{name}</div>
          <div className="pollutant-description">{description}</div>
        </article>
      ))}
    </div>
  )
}
