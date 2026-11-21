import { Activity, CircleAlert, HeartPulse, ShieldCheck, Sparkles, Wind } from 'lucide-react'
import type { AirQuality } from '../types'
import { AqiBadge } from '../components/AqiBadge'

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

export function FamilyPage({ category }: { category: AirQuality['category'] }) {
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
          <AqiBadge category={category} />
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
