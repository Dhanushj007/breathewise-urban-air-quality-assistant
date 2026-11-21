import { useEffect, useState, type FormEvent } from 'react'
import {
  Activity,
  AirVent,
  ArrowDown,
  ArrowRight,
  Bike,
  Check,
  CircleAlert,
  CookingPot,
  Flame,
  HeartPulse,
  Leaf,
  Recycle,
  ShieldCheck,
  Sparkles,
  TrainFront,
  Trees,
  Wind,
} from 'lucide-react'
import type { AirQuality, Preferences, RoutineResponse } from '../types'
import { api } from '../services/api'
import { AqiBadge } from '../components/AqiBadge'
import { formatValue } from '../utils/aqi'
import { PollutionChart } from '../components/PollutionChart'

export function RoutinePage({
  city,
  air,
  preferences,
  onPreferences,
  onAskAssistant,
}: {
  city: string
  air: AirQuality | null
  preferences: Preferences
  onPreferences: (value: Preferences) => void
  onAskAssistant: (prompt: string) => void
}) {
  const [generated, setGenerated] = useState<{
    contextKey: string
    result: RoutineResponse
  } | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const contextKey = JSON.stringify([city, air?.updated_at, air?.aqi, air?.category, preferences])
  const result = generated?.contextKey === contextKey ? generated.result : null

  async function generate(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError('')
    try {
      const nextResult = await api.routine(city, preferences, air)
      setGenerated({ contextKey, result: nextResult })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your routine could not be generated.')
    } finally {
      setLoading(false)
    }
  }

  const field = (name: keyof Preferences, value: string) =>
    onPreferences({ ...preferences, [name]: value })
  return (
    <div className="page-stack">
      <div className="routine-intro panel">
        <div className="routine-intro-icon">
          <Activity size={22} />
        </div>
        <div>
          <span className="eyebrow">RULE-BASED DAILY PLAN</span>
          <h2>Little adjustments. A more considered day.</h2>
          <p>
            This schedule-aware plan uses your preferences and the available AQI. For conversational
            AI guidance, ask the assistant.
          </p>
        </div>
      </div>
      <div className="routine-layout">
        <form className="panel routine-form" onSubmit={generate}>
          <div className="form-section-heading">
            <div className="section-icon lavender">
              <Sparkles size={17} />
            </div>
            <div>
              <h3>Your day, your way</h3>
              <p>Personalize your recommendations</p>
            </div>
          </div>
          <label className="field-label">
            Work or school schedule
            <input
              value={preferences.schedule}
              onChange={(event) => field('schedule', event.target.value)}
              maxLength={120}
              placeholder="e.g. 9 AM – 5 PM"
            />
          </label>
          <div className="field-row">
            <label className="field-label">
              Outdoor activity
              <select
                value={preferences.activity}
                onChange={(event) => field('activity', event.target.value)}
              >
                <option value="light">Light</option>
                <option value="moderate">Moderate</option>
                <option value="high">High intensity</option>
              </select>
            </label>
            <label className="field-label">
              Usual transport
              <select
                value={preferences.transport}
                onChange={(event) => field('transport', event.target.value)}
              >
                <option value="transit">Public transport</option>
                <option value="car">Personal car</option>
                <option value="walk">Walking</option>
                <option value="cycle">Cycling</option>
                <option value="remote">Remote / no commute</option>
              </select>
            </label>
          </div>
          <label className="field-label">
            Who should the plan consider?
            <select
              value={preferences.lifestyle}
              onChange={(event) => field('lifestyle', event.target.value)}
            >
              <option value="family">Family household</option>
              <option value="student">Student</option>
              <option value="outdoor_worker">Outdoor worker</option>
              <option value="sensitive">Respiratory sensitivity</option>
              <option value="general">General adult</option>
            </select>
          </label>
          <div className="routine-air-context">
            {air ? (
              <>
                <AqiBadge category={air.category} compact />
                <span>
                  Using latest {air.category.toLowerCase()} estimate for {air.city}
                </span>
              </>
            ) : (
              <>
                <CircleAlert size={16} />
                <span>No current AQI loaded. Plan will use cautious general guidance.</span>
              </>
            )}
          </div>
          <button className="primary-button" disabled={loading}>
            {loading ? 'Building your plan…' : 'Build my daily plan'} <ArrowRight size={16} />
          </button>
          {error && (
            <p role="alert" className="inline-error">
              {error}
            </p>
          )}
        </form>
        <div className="routine-results">
          {result ? (
            <>
              <div className="results-caption">
                <div>
                  <span className="eyebrow">RULE-BASED PLAN</span>
                  <h3>A thoughtful day in {result.city}</h3>
                </div>
                <div className="routine-result-actions">
                  <span>AQI context: {result.aqi_context}</span>
                  <button
                    type="button"
                    className="routine-ai-button"
                    onClick={() =>
                      onAskAssistant(
                        `Adapt my rule-based plan for ${result.city}. Use my schedule (${preferences.schedule}), activity level (${preferences.activity}), transport (${preferences.transport}), and lifestyle (${preferences.lifestyle}). Use the current air-quality context supplied separately and clearly say when data is unavailable. Give practical morning, afternoon, and evening steps with qualitative impacts. Do not invent numerical savings.`,
                      )
                    }
                  >
                    <Sparkles size={14} aria-hidden="true" /> Ask AI to adapt this plan
                  </button>
                </div>
              </div>
              {result.blocks.map((block, index) => (
                <article key={block.period} className="panel routine-block">
                  <div className={`period-number period-${index + 1}`}>0{index + 1}</div>
                  <div className="routine-block-copy">
                    <span>{block.period.toUpperCase()}</span>
                    <h3>{block.title}</h3>
                    <p>{block.recommendation}</p>
                    <div className="impact-note">
                      <Leaf size={14} />
                      {block.impact}
                    </div>
                  </div>
                </article>
              ))}
            </>
          ) : (
            <div className="panel routine-empty">
              <div className="empty-orbit">
                <Activity size={28} />
              </div>
              <h3>Your day, made more breathable</h3>
              <p>
                Share a little about your routine and we’ll shape simple, practical ideas around it.
              </p>
              <div className="empty-steps">
                <span>
                  <Check size={14} /> Air-aware suggestions
                </span>
                <span>
                  <Check size={14} /> Lower-emission options
                </span>
                <span>
                  <Check size={14} /> Morning to evening
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const indoorRooms = [
  {
    title: 'Living room',
    icon: AirVent,
    tag: 'EVERYDAY COMFORT',
    items: [
      'Dust surfaces with a damp cloth to keep particles from becoming airborne.',
      'Keep windows closed while outdoor pollution is high; ventilate when local air improves.',
      'If you use a portable cleaner, match its clean-air delivery rate to the room and maintain its filter.',
    ],
  },
  {
    title: 'Kitchen',
    icon: CookingPot,
    tag: 'COOKING AIR',
    items: [
      'Run an exhaust fan that vents outdoors while cooking, and leave it on briefly afterward.',
      'Use lids and favor lower-smoke cooking methods when practical.',
      'Never use an outdoor fuel-burning grill or generator indoors.',
    ],
  },
  {
    title: 'Bedroom',
    icon: Wind,
    tag: 'RESTFUL SPACE',
    items: [
      'Keep a smoke-free room: avoid incense, candles, and tobacco smoke.',
      'Wash bedding regularly and reduce dust-catching clutter where possible.',
      'Position an air cleaner so airflow is not blocked; replace filters as the manufacturer directs.',
    ],
  },
]

export function IndoorPage({ category }: { category: string }) {
  return (
    <div className="page-stack">
      <div className="wide-feature panel indoor-feature">
        <div className="feature-art indoor-art">
          <div className="art-window">
            <div className="art-sun" />
            <div className="art-hill" />
            <div className="art-hill second" />
          </div>
          <div className="art-plant">
            <span />
            <span />
            <span />
            <i />
          </div>
        </div>
        <div className="feature-copy">
          <span className="eyebrow">YOUR HOME, YOUR HEALTHIER HAVEN</span>
          <h2>Indoor air deserves a little care, too.</h2>
          <p>
            Outdoor AQI doesn’t measure the air inside your home. Everyday sources like cooking,
            smoke, dust, and poor ventilation can affect indoor air independently.
          </p>
          <div className="feature-note">
            <CircleAlert size={16} />
            <span>
              Outdoor estimate for today: <strong>{category}</strong>. Let conditions guide when you
              ventilate.
            </span>
          </div>
        </div>
      </div>
      <div className="section-title-row">
        <div>
          <span className="eyebrow">ROOM BY ROOM</span>
          <h2>Small resets for cleaner air</h2>
        </div>
        <span className="section-aside">Practical, no-cost first steps</span>
      </div>
      <div className="room-grid">
        {indoorRooms.map(({ title, icon: Icon, tag, items }, index) => (
          <article className="panel room-card" key={title}>
            <div className={`room-icon room-${index}`}>
              <Icon size={19} />
            </div>
            <span className="room-tag">{tag}</span>
            <h3>{title}</h3>
            <ul>
              {items.map((item) => (
                <li key={item}>
                  <Check size={15} />
                  {item}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      <div className="ventilation-banner">
        <div className="vent-icon">
          <Wind size={22} />
        </div>
        <div>
          <strong>A simple ventilation rule of thumb</strong>
          <p>
            Ventilate when the outdoor air is relatively cleaner. On severe smog days, keep openings
            closed and follow local guidance. If you rely on combustion heating, never block
            required vents.
          </p>
        </div>
        <ArrowDown size={19} />
      </div>
    </div>
  )
}

const habits = [
  {
    id: 'transit',
    title: 'Choose a shared ride',
    text: 'A bus, train, or shared ride can mean fewer individual car trips competing for road space.',
    icon: TrainFront,
    color: 'mint',
  },
  {
    id: 'combine',
    title: 'Combine nearby errands',
    text: 'One planned trip avoids repeated cold starts and unnecessary time spent idling.',
    icon: ArrowRight,
    color: 'peach',
  },
  {
    id: 'walk',
    title: 'Walk or cycle when air allows',
    text: 'Active travel can replace short car journeys on days when outdoor conditions are suitable.',
    icon: Bike,
    color: 'yellow',
  },
  {
    id: 'energy',
    title: 'Use energy thoughtfully',
    text: 'Switching off unused lights and equipment reduces avoidable energy demand.',
    icon: Leaf,
    color: 'lavender',
  },
  {
    id: 'waste',
    title: 'Reduce and reuse',
    text: 'Less waste means fewer resources used across production, transport, and disposal.',
    icon: Recycle,
    color: 'blue',
  },
  {
    id: 'smoke',
    title: 'Keep waste smoke-free',
    text: 'Never burn household waste; it releases harmful pollution into the air communities share.',
    icon: Flame,
    color: 'coral',
  },
]

const habitIds = new Set(habits.map(({ id }) => id))

function readCompletedHabits(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem('breathewise-actions') ?? '[]')
    return Array.isArray(stored)
      ? [
          ...new Set(
            stored.filter((id): id is string => typeof id === 'string' && habitIds.has(id)),
          ),
        ]
      : []
  } catch {
    return []
  }
}

export function SustainablePage() {
  const [completed, setCompleted] = useState<string[]>(readCompletedHabits)
  useEffect(() => {
    try {
      localStorage.setItem('breathewise-actions', JSON.stringify(completed))
    } catch {
      /* Storage is optional. */
    }
  }, [completed])
  const toggle = (id: string) =>
    setCompleted((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    )
  return (
    <div className="page-stack">
      <div className="wide-feature panel sustainable-feature">
        <div className="sustainable-art">
          <div className="sun-disc" />
          <div className="leaf-stem stem-one" />
          <div className="leaf-stem stem-two" />
          <div className="leaf-stem stem-three" />
          <div className="feature-ground" />
        </div>
        <div className="feature-copy">
          <span className="eyebrow">A KINDER FOOTPRINT, ONE DAY AT A TIME</span>
          <h2>Better for the air we share.</h2>
          <p>
            Small, practical shifts can reduce avoidable emissions and help your household make
            choices that support cleaner communities.
          </p>
          <div className="benefit-strip">
            <span>
              <Trees size={16} /> Shared community benefit
            </span>
            <span>
              <Leaf size={16} /> No made-up savings
            </span>
          </div>
        </div>
      </div>
      <div className="action-summary panel">
        <div className="action-progress">
          <div
            className="progress-ring"
            role="progressbar"
            aria-label="Sustainable actions explored"
            aria-valuemin={0}
            aria-valuemax={habits.length}
            aria-valuenow={completed.length}
          >
            <span>
              {completed.length}
              <small>/ {habits.length}</small>
            </span>
          </div>
          <div>
            <strong>Your actions, at your pace</strong>
            <p>Choose the ideas that fit your day. Every action is saved on this device.</p>
          </div>
        </div>
        <div className="impact-clarity">
          <Sparkles size={17} aria-hidden="true" />
          <span>We explain the direction of impact, not unsupported numerical savings.</span>
        </div>
      </div>
      <div className="section-title-row">
        <div>
          <span className="eyebrow">PICK WHAT WORKS FOR YOU</span>
          <h2>Everyday greener habits</h2>
        </div>
        <span className="section-aside" role="status" aria-live="polite">
          {completed.length} of {habits.length} explored
        </span>
      </div>
      <div className="habit-grid">
        {habits.map(({ id, title, text, icon: Icon, color }) => (
          <article
            key={id}
            className={`panel habit-card ${completed.includes(id) ? 'habit-done' : ''}`}
          >
            <div className={`habit-icon ${color}`}>
              <Icon size={19} />
            </div>
            <button
              className="habit-check"
              onClick={() => toggle(id)}
              aria-label={`${completed.includes(id) ? 'Unmark' : 'Mark'} ${title} as explored`}
              aria-pressed={completed.includes(id)}
            >
              {completed.includes(id) ? <Check size={15} /> : <span />}
            </button>
            <h3>{title}</h3>
            <p>{text}</p>
            <div className="habit-impact">
              <Leaf size={14} /> A practical lower-emission choice
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

const familyGroups = [
  {
    title: 'Children',
    icon: Sparkles,
    accent: 'peach',
    text: 'Consider shorter, less strenuous outdoor play when air quality worsens. Encourage indoor activities during local pollution alerts and check conditions before school or sports.',
  },
  {
    title: 'Older adults',
    icon: HeartPulse,
    accent: 'rose',
    text: 'Plan errands for times when air is relatively cleaner and take breaks indoors. Follow public health alerts, especially during winter inversion and smog episodes.',
  },
  {
    title: 'Outdoor workers',
    icon: Activity,
    accent: 'yellow',
    text: 'Check workplace air-quality procedures and local alerts. Where feasible, discuss exposure controls, task rotation, rest breaks, and properly selected protective equipment with your employer.',
  },
  {
    title: 'Respiratory sensitivities',
    icon: Wind,
    accent: 'lavender',
    text: 'Keep personal care plans available and know where to find local air alerts. Reduce strenuous outdoor activity when pollution is elevated and seek clinical advice for health concerns.',
  },
]

export function FamilyPage({ category }: { category: string }) {
  return (
    <div className="page-stack">
      <div className="family-alert panel">
        <div className="family-alert-icon">
          <ShieldCheck size={23} />
        </div>
        <div>
          <span className="eyebrow">A LITTLE EXTRA CARE ON HAZY DAYS</span>
          <h2>Make space for the people who need it.</h2>
          <p>
            Today’s available AQI context: <strong>{category}</strong>. Air-quality estimates can
            change, so check local alerts before making plans.
          </p>
        </div>
        <div className="family-condition">
          <span>LIVE CONTEXT</span>
          <AqiBadge category={category as AirQuality['category']} />
        </div>
      </div>
      <div className="section-title-row">
        <div>
          <span className="eyebrow">GENERAL PRECAUTIONS</span>
          <h2>Care that meets people where they are</h2>
        </div>
      </div>
      <div className="family-grid">
        {familyGroups.map(({ title, icon: Icon, accent, text }) => (
          <article className="panel family-card" key={title}>
            <div className={`family-icon ${accent}`}>
              <Icon size={20} />
            </div>
            <span className="family-tag">AIR QUALITY CONSIDERATIONS</span>
            <h3>{title}</h3>
            <p>{text}</p>
            <div className="family-card-footer">
              <ShieldCheck size={15} /> Follow local public health advice
            </div>
          </article>
        ))}
      </div>
      <div className="medical-note">
        <CircleAlert size={18} />
        <p>
          <strong>General information, not medical advice.</strong> BreatheWise does not diagnose
          conditions or recommend medicines. For symptoms or personal health questions, contact a
          healthcare professional or emergency service as appropriate.
        </p>
      </div>
    </div>
  )
}

export function InsightsPage({ air }: { air: AirQuality | null }) {
  const pollutants = air?.pollutants
  const breakdown = [
    {
      key: 'PM2.5',
      value: pollutants?.pm2_5 ?? null,
      text: 'Fine particles can reach deep into the lungs.',
      color: '#de8f73',
    },
    {
      key: 'PM10',
      value: pollutants?.pm10 ?? null,
      text: 'Larger airborne particles from dust and combustion.',
      color: '#e0b54f',
    },
    {
      key: 'NO₂',
      value: pollutants?.no2 ?? null,
      text: 'Often associated with traffic and fuel combustion.',
      color: '#9c8bb8',
    },
    {
      key: 'O₃',
      value: pollutants?.o3 ?? null,
      text: 'Ground-level ozone can irritate airways.',
      color: '#78a887',
    },
    {
      key: 'SO₂',
      value: pollutants?.so2 ?? null,
      text: 'A gas produced mainly by burning sulfur-containing fuels.',
      color: '#6c9fab',
    },
    {
      key: 'CO',
      value: pollutants?.co ?? null,
      text: 'A colorless gas from incomplete combustion.',
      color: '#77877e',
    },
  ]
  return (
    <div className="page-stack">
      {!air ? (
        <div className="panel insight-no-data">
          <div className="empty-orbit">
            <Wind size={28} />
          </div>
          <h2>Pollution insights are waiting</h2>
          <p>
            Search for a city to see current model estimates and the latest hourly values available.
          </p>
        </div>
      ) : (
        <>
          <div className="insights-header panel">
            <div className="insight-aqi-icon">
              <Wind size={21} />
            </div>
            <div>
              <span className="eyebrow">LOCATION SNAPSHOT</span>
              <h2>
                {air.city}
                {air.country ? `, ${air.country}` : ''}
              </h2>
              <p>
                US AQI estimate <strong>{formatValue(air.aqi)}</strong> ·{' '}
                <AqiBadge category={air.category} compact />
              </p>
            </div>
            <div className="insights-data-kind">
              <span className="live-pip" /> MODEL ESTIMATE
            </div>
          </div>
          <div className="insights-chart-grid">
            <PollutionChart points={air.hourly} />
            <div className="panel transparency-card">
              <div className="section-icon lavender">
                <Sparkles size={17} />
              </div>
              <span className="eyebrow">READING THE DATA</span>
              <h3>Clear context matters.</h3>
              <p>
                These are Open-Meteo air quality model values based on CAMS ENSEMBLE atmospheric
                data. They provide a broad location estimate and may differ from nearby monitoring
                stations.
              </p>
              <div className="transparency-detail">
                <strong>Source update</strong>
                <span>{new Date(air.updated_at).toLocaleString()}</span>
              </div>
              <div className="transparency-detail">
                <strong>Location</strong>
                <span>
                  {air.latitude.toFixed(2)}, {air.longitude.toFixed(2)}
                </span>
              </div>
              <a href={air.source_url} target="_blank" rel="noreferrer">
                About this data <ArrowRight size={14} />
              </a>
            </div>
          </div>
          <div className="section-title-row">
            <div>
              <span className="eyebrow">CURRENT POLLUTANT BREAKDOWN</span>
              <h2>What’s contributing to the picture?</h2>
            </div>
            <span className="section-aside">µg/m³ · values may be unavailable</span>
          </div>
          <div className="breakdown-list panel">
            {breakdown.map((item) => (
              <div className="breakdown-row" key={item.key}>
                <div className="breakdown-label">
                  <span style={{ background: item.color }} />
                  <strong>{item.key}</strong>
                  <small>{item.text}</small>
                </div>
                <div className="breakdown-value">
                  {formatValue(item.value, 1)}
                  <span> µg/m³</span>
                </div>
                <div className="breakdown-bar">
                  <span
                    style={{
                      background: item.color,
                      width:
                        item.value == null
                          ? '0%'
                          : `${Math.max(4, Math.min(100, (item.value / 180) * 100))}%`,
                    }}
                  />
                </div>
                {item.value == null && <span className="unavailable-label">Unavailable</span>}
              </div>
            ))}
          </div>
        </>
      )}
      <div className="impact-transparency">
        <Leaf size={17} />
        <div>
          <strong>Environmental impact, honestly explained</strong>
          <p>
            We describe likely direction of impact for sustainable actions. No personal savings or
            avoided emissions are quantified without verified trip and energy data.
          </p>
        </div>
      </div>
    </div>
  )
}
