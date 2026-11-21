import { AirVent, ArrowDown, Check, CircleAlert, CookingPot, Wind } from 'lucide-react'
import type { AirQuality } from '../types'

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

export function IndoorPage({ category }: { category: AirQuality['category'] }) {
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
