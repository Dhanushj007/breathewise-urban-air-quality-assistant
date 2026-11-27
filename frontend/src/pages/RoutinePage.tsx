import { useState, type FormEvent } from 'react'
import { Activity, ArrowRight, Check, CircleAlert, Leaf, Sparkles } from 'lucide-react'
import type { AirQuality, Preferences, RoutineResponse } from '../types'
import { api } from '../services/api'
import { AqiBadge } from '../components/AqiBadge'
import { isActivity, isLifestyle, isTransport } from '../utils/preferences'

function buildAssistantPlanPrompt(city: string, preferences: Preferences): string {
  return `Adapt my rule-based plan for ${city}. Use my schedule (${preferences.schedule}), activity level (${preferences.activity}), transport (${preferences.transport}), and lifestyle (${preferences.lifestyle}). Use the current air-quality context supplied separately and clearly say when data is unavailable. Give practical morning, afternoon, and evening steps with qualitative impacts. Do not invent numerical savings.`
}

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

  function updatePreference<K extends keyof Preferences>(key: K, value: Preferences[K]) {
    onPreferences({ ...preferences, [key]: value })
  }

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
              onChange={(event) => updatePreference('schedule', event.target.value)}
              maxLength={120}
              placeholder="e.g. 9 AM – 5 PM"
            />
          </label>
          <div className="field-row">
            <label className="field-label">
              Outdoor activity
              <select
                value={preferences.activity}
                onChange={(event) => {
                  const next = event.target.value
                  if (isActivity(next)) updatePreference('activity', next)
                }}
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
                onChange={(event) => {
                  const next = event.target.value
                  if (isTransport(next)) updatePreference('transport', next)
                }}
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
              onChange={(event) => {
                const next = event.target.value
                if (isLifestyle(next)) updatePreference('lifestyle', next)
              }}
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
                      onAskAssistant(buildAssistantPlanPrompt(result.city, preferences))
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
