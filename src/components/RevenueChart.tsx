import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { RevenuePoint } from '../lib/analytics'
import { formatCurrency, formatDay, formatFullDay, formatSignedPercent, niceCeil } from '../lib/format'
import { useElementWidth } from '../hooks/useElementWidth'
import { DataTable } from './DataTable'

const PAD_RIGHT = 14
const PAD_TOP = 16
const PAD_BOTTOM = 30

interface RevenueChartProps {
  points: RevenuePoint[]
}

export function RevenueChart({ points }: RevenueChartProps) {
  const [chartRef, width] = useElementWidth<HTMLDivElement>()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const height = width < 420 ? 200 : 248

  const geometry = useMemo(() => {
    const padLeft = width < 420 ? 46 : 60
    const plotWidth = Math.max(40, width - padLeft - PAD_RIGHT)
    const plotHeight = height - PAD_TOP - PAD_BOTTOM
    const max = Math.max(...points.map((point) => point.total), 1)
    const top = niceCeil(max * 1.08)

    const x = (index: number) => padLeft + (points.length === 1 ? 0 : (index / (points.length - 1)) * plotWidth)
    const y = (value: number) => PAD_TOP + (1 - value / top) * plotHeight

    const line = points
      .map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(2)},${y(point.total).toFixed(2)}`)
      .join(' ')
    const area = `${line} L${x(points.length - 1).toFixed(2)},${(height - PAD_BOTTOM).toFixed(2)} L${padLeft},${(height - PAD_BOTTOM).toFixed(2)} Z`

    const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
      value: top * ratio,
      y: PAD_TOP + (1 - ratio) * plotHeight,
    }))

    return { x, y, line, area, ticks, padLeft }
  }, [points, width, height])

  const first = points[0]
  const last = points[points.length - 1]
  const changePct = first.total > 0 ? ((last.total - first.total) / first.total) * 100 : 0
  const active = activeIndex === null ? null : points[activeIndex]
  const compact = width < 420

  const handleMove = (event: MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const relative = ((event.clientX - rect.left) / rect.width) * width
    const ratio = (relative - geometry.padLeft) / Math.max(1, width - geometry.padLeft - PAD_RIGHT)
    const index = Math.round(ratio * (points.length - 1))
    setActiveIndex(Math.min(points.length - 1, Math.max(0, index)))
  }

  const handleKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const step = event.key === 'ArrowRight' ? 1 : -1
      setActiveIndex((current) => {
        const start = current === null ? points.length - 1 : current
        return Math.min(points.length - 1, Math.max(0, start + step))
      })
    }
    if (event.key === 'Escape') setActiveIndex(null)
  }

  const labelIndices = compact ? [0, points.length - 1] : [0, Math.floor((points.length - 1) / 2), points.length - 1]

  return (
    <section className="card chart-card" aria-labelledby="revenue-heading">
      <header className="card__head">
        <div>
          <h2 id="revenue-heading" className="card__title">
            Recurring revenue
          </h2>
          <p className="card__sub">Daily MRR for the accounts in view</p>
        </div>
        <div className="card__stat">
          <span className="card__stat-value">{formatCurrency(last.total)}</span>
          <span className={changePct >= 0 ? 'delta delta--good' : 'delta delta--bad'}>
            {formatSignedPercent(changePct)} over the range
          </span>
        </div>
      </header>

      <div className="chart" ref={chartRef} onMouseLeave={() => setActiveIndex(null)}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart__svg"
          role="img"
          aria-label={`Line chart of daily recurring revenue from ${formatFullDay(first.date)} to ${formatFullDay(last.date)}, starting at ${formatCurrency(first.total)} and ending at ${formatCurrency(last.total)}. Use the arrow keys to read each day.`}
          tabIndex={0}
          onMouseMove={handleMove}
          onKeyDown={handleKey}
          onBlur={() => setActiveIndex(null)}
        >
          <defs>
            <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.16" />
              <stop offset="58%" stopColor="var(--accent)" stopOpacity="0.05" />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {geometry.ticks.map((tick) => (
            <g key={tick.y}>
              <line x1={geometry.padLeft} x2={width - PAD_RIGHT} y1={tick.y} y2={tick.y} className="chart__grid" />
              <text x={geometry.padLeft - 10} y={tick.y + 3.5} className="chart__axis-label" textAnchor="end">
                {formatCurrency(tick.value, true)}
              </text>
            </g>
          ))}

          <path d={geometry.area} fill="url(#revenue-fill)" />
          <path d={geometry.line} className="chart__line" pathLength={1} />

          {labelIndices.map((index) => (
            <text
              key={index}
              x={geometry.x(index)}
              y={height - 8}
              className="chart__axis-label"
              textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}
            >
              {formatDay(points[index].date)}
            </text>
          ))}

          {active && activeIndex !== null ? (
            <g>
              <line
                x1={geometry.x(activeIndex)}
                x2={geometry.x(activeIndex)}
                y1={PAD_TOP}
                y2={height - PAD_BOTTOM}
                className="chart__crosshair"
              />
              <circle cx={geometry.x(activeIndex)} cy={geometry.y(active.total)} r="4.5" className="chart__dot" />
            </g>
          ) : null}
        </svg>

        {active && activeIndex !== null ? (
          <div
            className="chart__tooltip"
            style={{
              left: `${(geometry.x(activeIndex) / width) * 100}%`,
              transform: `translateX(${activeIndex > points.length * 0.72 ? '-104%' : '12px'})`,
            }}
          >
            <span className="chart__tooltip-date">{formatFullDay(active.date)}</span>
            <span className="chart__tooltip-value">{formatCurrency(active.total)}</span>
            <span className="chart__tooltip-meta">
              Starter {formatCurrency(active.byPlan.Starter, true)} · Growth {formatCurrency(active.byPlan.Growth, true)} · Scale{' '}
              {formatCurrency(active.byPlan.Scale, true)}
            </span>
          </div>
        ) : null}
      </div>

      <p className="card__note">Expansion revenue counts from the day the change takes effect. Churn is removed on the cancellation date.</p>

      <DataTable
        caption="Daily recurring revenue"
        head={['Date', 'MRR']}
        rows={points.map((point) => [formatFullDay(point.date), formatCurrency(point.total)])}
      />
    </section>
  )
}
