import { useMemo, type CSSProperties } from 'react'
import {
  ArrowRight,
  Clock3,
  HeartPulse,
  ShieldCheck,
  Sparkles,
  Wind,
  type LucideIcon,
} from 'lucide-react'
import type { AirQuality, NavKey } from '../types'
import { AqiBadge } from './AqiBadge'
import { PollutantCards } from './PollutantCard'
import { formatValue, precaution } from '../utils/aqi'
import { EmptyData } from './EmptyData'
import { PollutionChart } from './PollutionChart'

interface MeterStyle extends CSSProperties {
  '--aqi-progress': string
}

interface NextStepItem {
  target: NavKey
  title: string
  description: string
  ariaLabel: string
  iconClass: string
  icon: LucideIcon
}

const nextSteps: readonly NextStepItem[] = [
  {
    target: 'indoor',
    title: 'Keep indoor air fresh',
    description: 'Ventilate when outdoor conditions improve.',
    ariaLabel: 'Indoor air guidance',
    iconClass: 'step-icon',
    icon: Wind,
  },
  {
    target: 'sustainable',
    title: 'Choose a shared trip',
    description: 'Transit can replace separate car journeys.',
    ariaLabel: 'Sustainable choices',
    iconClass: 'step-icon leaf-step',
    icon: Sparkles,
  },
  {
    target: 'family',
    title: 'Check on loved ones',
    description: 'Plan outdoor time around their needs.',
    ariaLabel: 'Family safety guidance',
    iconClass: 'step-icon heart-step',
    icon: HeartPulse,
  },
]

const tipsByCategory: Record<AirQuality['category'], string[]> = {
  Good: [
    'Choose walking or cycling for short trips when practical.',
    'Keep cooking exhaust clear to refresh indoor air.',
  ],
  Moderate: [
    'Sensitive family members may prefer shorter outdoor exercise.',
    'Try quieter routes away from busy roads for outdoor time.',
  ],
  Poor: [
    'Move vigorous exercise indoors, especially for sensitive groups.',
    'Use transit or combine errands to reduce separate vehicle trips.',
  ],
  'Very Poor': [
    'Limit prolonged outdoor activity and follow local alerts.',
    'Keep windows closed during nearby traffic peaks.',
  ],
  Severe: [
    'Keep outdoor exertion brief and essential.',
    'Reduce indoor smoke and use a well-maintained room-sized air cleaner if available.',
  ],
  Unavailable: [
    'Search a city to load a current air-quality estimate.',
    'Follow local air-quality alerts when live data is unavailable.',
  ],
}

export function Overview({
  air,
  loading,
  onNavigate,
  onRetry,
}: {
  air: AirQuality | null
  loading: boolean
  onNavigate: (key: NavKey) => void
  onRetry: () => void
}) {
  const tips = useMemo(() => tipsByCategory[air?.category ?? 'Unavailable'], [air?.category])
  if (!air && loading)
    return (
      <div
        className="overview-loading"
        role="status"
        aria-live="polite"
        aria-label="Loading air quality"
      >
        <div className="skeleton hero-skeleton" />
        <div className="skeleton row-skeleton" />
        <div className="skeleton row-skeleton" />
      </div>
    )
  if (!air) return <EmptyData retry={onRetry} />
  const percentage = Math.max(0, Math.min(100, ((air.aqi ?? 0) / 500) * 100))
  const meterStyle: MeterStyle = { '--aqi-progress': `${percentage}%` }
  const updated = new Date(air.updated_at)
  const updatedLabel = Number.isNaN(updated.getTime())
    ? 'Time unavailable'
    : updated.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return (
    <div className="overview-stack">
      <div className="overview-hero-grid">
        <section
          className={`hero-aqi-card tone-bg-${air.category.toLowerCase().replace(' ', '-')}`}
          aria-labelledby="air-hero-heading"
        >
          <div className="hero-topline">
            <span className="hero-chip">
              <span className="live-pip" /> MODEL ESTIMATE
            </span>
            <button
              className="more-button"
              onClick={() => onNavigate('insights')}
              aria-label="Explore pollution insights"
            >
              <ArrowRight size={17} />
            </button>
          </div>
          <div className="hero-location">
            <div className="location-marker">
              <span />
            </div>
            <div>
              <h2 id="air-hero-heading">
                {air.city}
                {air.country ? `, ${air.country}` : ''}
              </h2>
              <p>
                {air.timezone} <span>·</span> Air quality now
              </p>
            </div>
          </div>
          <div className="aqi-meter-layout">
            <div
              className="aqi-meter"
              style={meterStyle}
              role="img"
              aria-label={`AQI ${air.aqi ?? 'unavailable'}, ${air.category}`}
            >
              <div className="meter-inner">
                <span>US AQI</span>
                <strong>{formatValue(air.aqi)}</strong>
                <small>{air.aqi == null ? 'No reading' : 'Current estimate'}</small>
              </div>
            </div>
            <div className="aqi-readout">
              <AqiBadge category={air.category} />
              <p>{precaution(air.category)}</p>
              <span className="aqi-range">
                US AQI band · {air.aqi == null ? 'unavailable' : `${Math.round(air.aqi)} / 500`}
              </span>
            </div>
          </div>
          <div className="hero-footer">
            <span>
              <Clock3 size={14} /> Updated {updatedLabel}
            </span>
            <span>Refreshes about every 5 min</span>
          </div>
        </section>
        <section className="panel today-panel">
          <div className="panel-header">
            <div>
              <div className="section-icon peach">
                <HeartPulse size={17} />
              </div>
              <div>
                <h3>For a healthier day</h3>
                <p>Thoughtful steps based on today’s air</p>
              </div>
            </div>
            <span className="today-sparkle">
              <Sparkles size={18} />
            </span>
          </div>
          <div className="tip-list">
            {tips.map((tip, index) => (
              <div className="tip-item" key={tip}>
                <span className={`tip-number tip-${index}`}>0{index + 1}</span>
                <p>{tip}</p>
              </div>
            ))}
          </div>
          <button className="panel-link" onClick={() => onNavigate('routine')}>
            Build my daily plan <ArrowRight size={15} />
          </button>
          <div className="safety-reminder">
            <ShieldCheck size={15} />
            <span>General guidance. Follow local alerts for changing conditions.</span>
          </div>
        </section>
      </div>
      <div className="section-title-row compact-title">
        <div>
          <span className="eyebrow">WHAT’S IN YOUR AIR</span>
          <h2>Pollutants at a glance</h2>
        </div>
        <button className="subtle-link" onClick={() => onNavigate('insights')}>
          See insights <ArrowRight size={14} />
        </button>
      </div>
      <div className="source-disclosure">
        <Wind size={14} />
        <span>
          Open-Meteo / CAMS ENSEMBLE model estimates · Not local sensor measurements · Values show
          µg/m³
        </span>
      </div>
      <PollutantCards pollutants={air.pollutants} />
      <div className="dashboard-lower-grid">
        <PollutionChart points={air.hourly} compact />
        <section className="panel next-steps">
          <div className="panel-header">
            <div>
              <div className="section-icon lavender">
                <Sparkles size={17} />
              </div>
              <div>
                <h3>Make a small difference</h3>
                <p>Practical choices for today</p>
              </div>
            </div>
          </div>
          {nextSteps.map(({ target, title, description, ariaLabel, iconClass, icon: Icon }) => (
            <div className="next-step-item" key={target}>
              <span className={iconClass}>
                <Icon size={16} />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>
              <button onClick={() => onNavigate(target)} aria-label={ariaLabel}>
                <ArrowRight size={15} />
              </button>
            </div>
          ))}
        </section>
      </div>
      <div className="data-attribution">
        <span>Data sources</span>
        <a href={air.source_url} target="_blank" rel="noreferrer">
          Open-Meteo Air Quality API
        </a>
        <span>·</span>
        <a href="https://atmosphere.copernicus.eu/" target="_blank" rel="noreferrer">
          Copernicus Atmosphere Monitoring Service (CAMS ENSEMBLE)
        </a>
        <span>·</span>
        <span>Model data timestamp: {updated.toLocaleString()}</span>
      </div>
    </div>
  )
}
