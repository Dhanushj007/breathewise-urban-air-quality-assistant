import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BarChart3 } from 'lucide-react'
import type { HourlyPoint } from '../types'
import { formatValue } from '../utils/aqi'

type Metric = 'aqi' | 'pm2_5' | 'pm10'

const metricInfo: Record<Metric, { label: string; unit: string; color: string }> = {
  aqi: { label: 'AQI', unit: 'index', color: '#4f8060' },
  pm2_5: { label: 'PM2.5', unit: 'µg/m³', color: '#b65e42' },
  pm10: { label: 'PM10', unit: 'µg/m³', color: '#916900' },
}

const chartWidth = 720
const chartHeight = 260
const plot = { left: 48, right: 16, top: 18, bottom: 34 }

export function PollutionChart({
  points,
  compact = false,
}: {
  points: HourlyPoint[]
  compact?: boolean
}) {
  const [metric, setMetric] = useState<Metric>('aqi')
  const chartData = useMemo(
    () =>
      points
        .map((point) => ({
          ...point,
          label: point.time.slice(11, 16),
        }))
        .filter((point) => point[metric] != null),
    [points, metric],
  )
  const values = chartData.map((point) => point[metric] as number)
  const first = values[0]
  const last = values.at(-1)
  const direction = first != null && last != null ? last - first : 0
  const trend = direction > 2 ? 'Rising' : direction < -2 ? 'Falling' : 'Mostly steady'
  const max = Math.max(1, ...values)
  const min = 0
  const range = max - min || 1
  const innerWidth = chartWidth - plot.left - plot.right
  const innerHeight = chartHeight - plot.top - plot.bottom
  const coordinate = (value: number, index: number) => ({
    x:
      plot.left +
      (chartData.length <= 1 ? innerWidth / 2 : (index * innerWidth) / (chartData.length - 1)),
    y: plot.top + innerHeight - ((value - min) / range) * innerHeight,
  })
  const line = values
    .map((value, index) => {
      const { x, y } = coordinate(value, index)
      return `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')
  const area = values.length
    ? `${line} L ${coordinate(values.at(-1) ?? 0, values.length - 1).x.toFixed(2)} ${chartHeight - plot.bottom} L ${plot.left} ${chartHeight - plot.bottom} Z`
    : ''
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => max * fraction)
  const tickIndexes =
    chartData.length <= 4
      ? chartData.map((_, index) => index)
      : [
          ...new Set([
            0,
            Math.round((chartData.length - 1) / 3),
            Math.round(((chartData.length - 1) * 2) / 3),
            chartData.length - 1,
          ]),
        ]
  const title = `${metricInfo[metric].label} hourly model estimates`

  return (
    <section
      className={`panel chart-panel${compact ? ' chart-compact' : ''}`}
      aria-labelledby="trend-heading"
    >
      <div className="panel-header chart-heading-row">
        <div>
          <div className="section-icon mint" aria-hidden="true">
            <BarChart3 size={17} />
          </div>
          <div>
            <h3 id="trend-heading">Air quality trend</h3>
            <p>Recent hourly model estimates</p>
          </div>
        </div>
        <div className="chart-controls" role="group" aria-label="Chart pollutant">
          {(['aqi', 'pm2_5', 'pm10'] as Metric[]).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setMetric(value)}
              className={metric === value ? 'selected' : ''}
              aria-pressed={metric === value}
            >
              {metricInfo[value].label}
            </button>
          ))}
        </div>
      </div>
      {chartData.length > 1 ? (
        <>
          <div className="trend-summary">
            <span className="trend-pill">
              {direction > 2 ? (
                <ArrowUpRight size={14} aria-hidden="true" />
              ) : (
                <ArrowDownRight size={14} aria-hidden="true" />
              )}
              {trend}
            </span>
            <span>Last {chartData.length} model time steps</span>
          </div>
          <div className="chart-wrap">
            <svg
              className="pollution-svg"
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              role="img"
              aria-labelledby="pollution-chart-title pollution-chart-description"
              preserveAspectRatio="none"
            >
              <title id="pollution-chart-title">{title}</title>
              <desc id="pollution-chart-description">
                {trend}. Values are Open-Meteo model estimates. A data table follows the chart.
              </desc>
              {ticks.map((tick) => {
                const y = plot.top + innerHeight - (tick / range) * innerHeight
                return (
                  <g key={tick} aria-hidden="true">
                    <line
                      x1={plot.left}
                      x2={chartWidth - plot.right}
                      y1={y}
                      y2={y}
                      className="chart-gridline"
                    />
                    <text x={plot.left - 8} y={y + 4} textAnchor="end" className="chart-axis-label">
                      {formatValue(tick, 0)}
                    </text>
                  </g>
                )
              })}
              {tickIndexes.map((index) => {
                const location = coordinate(values[index] ?? 0, index)
                return (
                  <text
                    key={index}
                    x={location.x}
                    y={chartHeight - 8}
                    textAnchor="middle"
                    className="chart-axis-label"
                    aria-hidden="true"
                  >
                    {chartData[index]?.label}
                  </text>
                )
              })}
              <path d={area} fill={metricInfo[metric].color} opacity="0.12" aria-hidden="true" />
              <path
                d={line}
                fill="none"
                stroke={metricInfo[metric].color}
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              />
              {chartData.map((point, index) => {
                const value = point[metric]
                if (value == null) return null
                const location = coordinate(value, index)
                return (
                  <circle
                    key={`${point.time}-${index}`}
                    cx={location.x}
                    cy={location.y}
                    r="3.5"
                    fill={metricInfo[metric].color}
                    stroke="white"
                    strokeWidth="1.5"
                  >
                    <title>{`${point.label}: ${formatValue(value, 1)} ${metricInfo[metric].unit}`}</title>
                  </circle>
                )
              })}
            </svg>
          </div>
          <details className="chart-data-details">
            <summary>View chart data table</summary>
            <div className="chart-table-scroll">
              <table>
                <caption>{title}; Open-Meteo model estimates</caption>
                <thead>
                  <tr>
                    <th scope="col">Time</th>
                    <th scope="col">{metricInfo[metric].label}</th>
                    <th scope="col">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((point, index) => (
                    <tr key={`${point.time}-${index}`}>
                      <th scope="row">{point.time}</th>
                      <td>{formatValue(point[metric], 1)}</td>
                      <td>{metricInfo[metric].unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      ) : (
        <div className="chart-empty">
          <BarChart3 size={24} aria-hidden="true" />
          <p>Hourly trend is unavailable right now.</p>
          <span>Try refreshing later for recent model values.</span>
        </div>
      )}
      <p className="chart-source-note">
        Trend values are model output from Open-Meteo, not station-verified historical readings.
      </p>
    </section>
  )
}
