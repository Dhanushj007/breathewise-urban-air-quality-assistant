import { useEffect, useState } from 'react'
import {
  ArrowRight,
  Bike,
  Check,
  Flame,
  Leaf,
  Recycle,
  Sparkles,
  TrainFront,
  Trees,
} from 'lucide-react'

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

const actionsStorageKey = 'breathewise-actions'
const habitIds = new Set(habits.map(({ id }) => id))

function readCompletedHabits(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(actionsStorageKey) ?? '[]')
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

function saveCompletedHabits(completed: string[]): void {
  try {
    localStorage.setItem(actionsStorageKey, JSON.stringify(completed))
  } catch {
    /* Storage is optional. */
  }
}

export function SustainablePage() {
  const [completed, setCompleted] = useState<string[]>(readCompletedHabits)
  useEffect(() => {
    saveCompletedHabits(completed)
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
        {habits.map(({ id, title, text, icon: Icon, color }) => {
          const isCompleted = completed.includes(id)
          return (
            <article key={id} className={`panel habit-card ${isCompleted ? 'habit-done' : ''}`}>
              <div className={`habit-icon ${color}`}>
                <Icon size={19} />
              </div>
              <button
                className="habit-check"
                onClick={() => toggle(id)}
                aria-label={`${isCompleted ? 'Unmark' : 'Mark'} ${title} as explored`}
                aria-pressed={isCompleted}
              >
                {isCompleted ? <Check size={15} /> : <span />}
              </button>
              <h3>{title}</h3>
              <p>{text}</p>
              <div className="habit-impact">
                <Leaf size={14} /> A practical lower-emission choice
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
