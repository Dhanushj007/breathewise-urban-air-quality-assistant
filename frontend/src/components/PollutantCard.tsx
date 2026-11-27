import { Activity, Droplets, Leaf, Wind, type LucideIcon } from 'lucide-react'
import type { Pollutants } from '../types'
import { formatValue } from '../utils/aqi'
import { pollutantDefinitions, type PollutantKey } from '../utils/pollutants'

const pollutantIcons: Record<PollutantKey, LucideIcon> = {
  pm2_5: Wind,
  pm10: Wind,
  no2: Activity,
  o3: Leaf,
  so2: Droplets,
  co: Activity,
}

export function PollutantCards({ pollutants }: { pollutants: Pollutants }) {
  return (
    <div className="pollutant-grid">
      {pollutantDefinitions.map(({ key, name, description, unit, tone }) => {
        const Icon = pollutantIcons[key]
        return (
          <article className="pollutant-card" key={key}>
            <div className="pollutant-top">
              <div className={`pollutant-icon ${tone}`}>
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
        )
      })}
    </div>
  )
}
