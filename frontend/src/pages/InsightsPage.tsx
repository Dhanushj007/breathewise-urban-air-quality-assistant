import { ArrowRight, Leaf, Sparkles, Wind } from 'lucide-react'
import type { AirQuality } from '../types'
import { AqiBadge } from '../components/AqiBadge'
import { PollutionChart } from '../components/PollutionChart'
import { formatValue } from '../utils/aqi'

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
