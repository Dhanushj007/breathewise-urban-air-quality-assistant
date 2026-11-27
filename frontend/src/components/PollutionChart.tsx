import { useMemo, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, BarChart3 } from 'lucide-react'
import type { HourlyPoint } from '../types'
import { formatValue } from '../utils/aqi'

type Metric = 'aqi' | 'pm2_5' | 'pm10'

const metrics: readonly Metric[] = ['aqi', 'pm2_5', 'pm10']

const metricInfo: Record<Metric, { label: string; unit: string; color: string }> = {
  aqi: { label: 'AQI', unit: 'index', color: '#4f8060' },
  pm2_5: { label: 'PM2.5', unit: 'µg/m³', color: '#b65e42' },
  pm10: { label: 'PM10', unit: 'µg/m³', color: '#916900' },
}

const chartWidth = 720
const chartHeight = 260
const plot = { left: 48, right: 16, top: 18, bottom: 34 }
const innerWidth = chartWidth - plot.left - plot.right
const innerHeight = chartHeight - plot.top - plot.bottom

interface ChartPoint {
  time: string
  label: string
  value: number
  x: number
  y: number
}

function buildChartModel(points: HourlyPoint[], metric: Metric) {
  const validPoints = points.flatMap((point) => {
    const value = point[metric]
    return value == null ? [] : [{ time: point.time, label: point.time.slice(11, 16), value }]
  })

  const values = validPoints.map((point) => point.value)
  const first = values[0]
  const last = values.at(-1)
  const direction = first != null && last != null ? last - first : 0
  const trend = direction > 2 ? 'Rising' : direction < -2 ? 'Falling' : 'Mostly steady'
  const max = Math.max(1, ...values)

  const chartPoints: ChartPoint[] = validPoints.map((point, index) => ({
    ...point,
    x:
      plot.left +
      (validPoints.length <= 1 ? innerWidth / 2 : (index * innerWidth) / (validPoints.length - 1)),
    y: plot.top + innerHeight - (point.value / max) * innerHeight,
  }))

  const line = chartPoints
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(' ')
  const lastPoint = chartPoints.at(-1)
  const area = lastPoint
    ? `${line} L ${lastPoint.x.toFixed(2)} ${chartHeight - plot.bottom} L ${plot.left} ${chartHeight - plot.bottom} Z`
    : ''

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((fraction) => ({
    value: max * fraction,
    y: plot.top + innerHeight - fraction * innerHeight,
  }))

  const tickIndexes =
    chartPoints.length <= 4
      ? chartPoints.map((_, index) => index)
      : [
          ...new Set([
            0,
            Math.round((chartPoints.length - 1) / 3),
            Math.round(((chartPoints.length - 1) * 2) / 3),
            chartPoints.length - 1,
          ]),
        ]

  return { chartPoints, direction, trend, line, area, ticks, tickIndexes }
}

export function PollutionChart({
  points,
  compact = false,
}: {
  points: HourlyPoint[]
  compact?: boolean
}) {
  const [metric, setMetric] = useState<Metric>('aqi')
  const { chartPoints, direction, trend, line, area, ticks, tickIndexes } = useMemo(
    () => buildChartModel(points, metric),
    [points, metric],
  )
  const activeMetric = metricInfo[metric]
  const title = `${activeMetric.label} hourly model estimates`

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
          {metrics.map((value) => (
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
      {chartPoints.length > 1 ? (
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
            <span>Last {chartPoints.length} model time steps</span>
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
              {ticks.map((tick) => (
                <g key={tick.value} aria-hidden="true">
                  <line
                    x1={plot.left}
                    x2={chartWidth - plot.right}
                    y1={tick.y}
                    y2={tick.y}
                    className="chart-gridline"
                  />
                  <text
                    x={plot.left - 8}
                    y={tick.y + 4}
                    textAnchor="end"
                    className="chart-axis-label"
                  >
                    {formatValue(tick.value, 0)}
                  </text>
                </g>
              ))}
              {tickIndexes.map((index) => {
                const point = chartPoints[index]
                if (!point) return null
                return (
                  <text
                    key={index}
                    x={point.x}
                    y={chartHeight - 8}
                    textAnchor="middle"
                    className="chart-axis-label"
                    aria-hidden="true"
                  >
                    {point.label}
                  </text>
                )
              })}
              <path d={area} fill={activeMetric.color} opacity="0.12" aria-hidden="true" />
              <path
                d={line}
                fill="none"
                stroke={activeMetric.color}
                strokeWidth="3"
                strokeLinejoin="round"
                strokeLinecap="round"
                aria-hidden="true"
              />
              {chartPoints.map((point, index) => (
                <circle
                  key={`${point.time}-${index}`}
                  cx={point.x}
                  cy={point.y}
                  r="3.5"
                  fill={activeMetric.color}
                  stroke="white"
                  strokeWidth="1.5"
                >
                  <title>{`${point.label}: ${formatValue(point.value, 1)} ${activeMetric.unit}`}</title>
                </circle>
              ))}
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
                    <th scope="col">{activeMetric.label}</th>
                    <th scope="col">Unit</th>
                  </tr>
                </thead>
                <tbody>
                  {chartPoints.map((point, index) => (
                    <tr key={`${point.time}-${index}`}>
                      <th scope="row">{point.time}</th>
                      <td>{formatValue(point.value, 1)}</td>
                      <td>{activeMetric.unit}</td>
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
