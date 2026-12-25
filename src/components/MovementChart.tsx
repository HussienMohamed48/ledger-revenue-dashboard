import { useMemo, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { MovementBucket } from '../lib/analytics'
import { formatCurrency, formatMonth, niceCeil } from '../lib/format'
import { useElementWidth } from '../hooks/useElementWidth'
import { DataTable } from './DataTable'

const PAD_RIGHT = 14
const PAD_TOP = 18
const PAD_BOTTOM = 30

interface MovementChartProps {
  buckets: MovementBucket[]
}

export function MovementChart({ buckets }: MovementChartProps) {
  const [chartRef, width] = useElementWidth<HTMLDivElement>()
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  const height = width < 420 ? 200 : 248

  const geometry = useMemo(() => {
    const padLeft = width < 420 ? 46 : 60
    const plotWidth = Math.max(40, width - padLeft - PAD_RIGHT)
    const plotHeight = height - PAD_TOP - PAD_BOTTOM
    const maxPositive = Math.max(...buckets.map((bucket) => bucket.added + bucket.expansion), 1)
    const maxNegative = Math.max(...buckets.map((bucket) => bucket.churned), 1)
    const top = niceCeil(maxPositive * 1.1)
    const bottom = niceCeil(maxNegative * 1.15)
    const zeroY = PAD_TOP + (top / (top + bottom)) * plotHeight
    const scale = (value: number) => (value / (top + bottom)) * plotHeight
    const slot = plotWidth / Math.max(1, buckets.length)
    const barWidth = Math.max(5, Math.min(28, slot * 0.52))

    return { padLeft, plotWidth, top, bottom, zeroY, scale, slot, barWidth }
  }, [buckets, width, height])

  const x = (index: number) => geometry.padLeft + geometry.slot * index + geometry.slot / 2
  const active = activeIndex === null ? null : buckets[activeIndex]
  const labelStep = width < 480 ? 2 : 1

  const handleMove = (event: MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const relative = ((event.clientX - rect.left) / rect.width) * width
    const index = Math.floor((relative - geometry.padLeft) / geometry.slot)
    setActiveIndex(Math.min(buckets.length - 1, Math.max(0, index)))
  }

  const handleKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault()
      const step = event.key === 'ArrowRight' ? 1 : -1
      setActiveIndex((current) => {
        const start = current === null ? buckets.length - 1 : current
        return Math.min(buckets.length - 1, Math.max(0, start + step))
      })
    }
    if (event.key === 'Escape') setActiveIndex(null)
  }

  const ticks = [1, 0.5, 0, -0.5, -1].map((ratio) => {
    const value = ratio >= 0 ? geometry.top * ratio : geometry.bottom * ratio
    return { value, y: geometry.zeroY - geometry.scale(value) }
  })

  const totalAdded = buckets.reduce((sum, bucket) => sum + bucket.added + bucket.expansion, 0)
  const totalChurned = buckets.reduce((sum, bucket) => sum + bucket.churned, 0)
  const net = totalAdded - totalChurned

  return (
    <section className="card chart-card" aria-labelledby="movement-heading">
      <header className="card__head">
        <div>
          <h2 id="movement-heading" className="card__title">
            Revenue movement
          </h2>
          <p className="card__sub">New and expansion against churn, last 12 months</p>
        </div>
        <div className="card__stat">
          <span className="card__stat-value">{formatCurrency(net, true)}</span>
          <span className={net >= 0 ? 'delta delta--good' : 'delta delta--bad'}>net new MRR</span>
        </div>
      </header>

      <ul className="legend" aria-label="Chart legend">
        <li className="legend__item">
          <span className="legend__swatch legend__swatch--added" aria-hidden="true" />
          New
        </li>
        <li className="legend__item">
          <span className="legend__swatch legend__swatch--expansion" aria-hidden="true" />
          Expansion
        </li>
        <li className="legend__item">
          <span className="legend__swatch legend__swatch--churned" aria-hidden="true" />
          Churned
        </li>
      </ul>

      <div className="chart" ref={chartRef} onMouseLeave={() => setActiveIndex(null)}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="chart__svg"
          role="img"
          aria-label={`Bar chart of monthly new, expansion and churned revenue for the last 12 months. ${formatCurrency(totalAdded)} added and ${formatCurrency(totalChurned)} churned over the period.`}
          tabIndex={0}
          onMouseMove={handleMove}
          onKeyDown={handleKey}
          onBlur={() => setActiveIndex(null)}
        >
          {ticks.map((tick) => (
            <g key={tick.y}>
              <line x1={geometry.padLeft} x2={width - PAD_RIGHT} y1={tick.y} y2={tick.y} className="chart__grid" />
              <text x={geometry.padLeft - 10} y={tick.y + 3.5} className="chart__axis-label" textAnchor="end">
                {formatCurrency(tick.value, true)}
              </text>
            </g>
          ))}

          <line
            x1={geometry.padLeft}
            x2={width - PAD_RIGHT}
            y1={geometry.zeroY}
            y2={geometry.zeroY}
            className="chart__baseline"
          />

          {buckets.map((bucket, index) => {
            const addedHeight = geometry.scale(bucket.added)
            const expansionHeight = geometry.scale(bucket.expansion)
            const churnedHeight = geometry.scale(bucket.churned)
            const isActive = activeIndex === index

            return (
              <g key={bucket.key} className={isActive ? 'bar-group bar-group--active' : 'bar-group'}>
                <rect
                  x={x(index) - geometry.barWidth / 2}
                  y={geometry.zeroY - addedHeight}
                  width={geometry.barWidth}
                  height={Math.max(0, addedHeight)}
                  rx="2"
                  className="bar bar--added"
                />
                <rect
                  x={x(index) - geometry.barWidth / 2}
                  y={geometry.zeroY - addedHeight - expansionHeight}
                  width={geometry.barWidth}
                  height={Math.max(0, expansionHeight)}
                  rx="2"
                  className="bar bar--expansion"
                />
                <rect
                  x={x(index) - geometry.barWidth / 2}
                  y={geometry.zeroY}
                  width={geometry.barWidth}
                  height={Math.max(0, churnedHeight)}
                  rx="2"
                  className="bar bar--churned"
                />
                {index % labelStep === 0 || index === buckets.length - 1 ? (
                  <text x={x(index)} y={height - 8} className="chart__axis-label" textAnchor="middle">
                    {formatMonth(bucket.key)}
                  </text>
                ) : null}
              </g>
            )
          })}
        </svg>

        {active && activeIndex !== null ? (
          <div
            className="chart__tooltip"
            style={{
              left: `${(x(activeIndex) / width) * 100}%`,
              transform: `translateX(${activeIndex > buckets.length * 0.72 ? '-104%' : '-50%'})`,
            }}
          >
            <span className="chart__tooltip-date">{formatMonth(active.key)}</span>
            <span className="chart__tooltip-value">{formatCurrency(active.net)} net</span>
            <span className="chart__tooltip-meta">
              New {formatCurrency(active.added, true)} · Expansion {formatCurrency(active.expansion, true)} · Churned{' '}
              {formatCurrency(active.churned, true)}
            </span>
          </div>
        ) : null}
      </div>

      <p className="card__note">Bars show MRR added and lost in each calendar month, whatever range is selected above.</p>

      <DataTable
        caption="Monthly revenue movement"
        head={['Month', 'New', 'Expansion', 'Churned', 'Net']}
        rows={buckets.map((bucket) => [
          bucket.key,
          formatCurrency(bucket.added),
          formatCurrency(bucket.expansion),
          formatCurrency(bucket.churned),
          formatCurrency(bucket.net),
        ])}
      />
    </section>
  )
}
