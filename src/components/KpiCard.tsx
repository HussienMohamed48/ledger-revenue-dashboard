import { TrendIcon } from './icons'

export type KpiTone = 'up' | 'down' | 'flat'

interface KpiCardProps {
  label: string
  value: string
  change: string
  tone: KpiTone
  goodDirection: 'up' | 'down'
  caption: string
}

export function KpiCard({ label, value, change, tone, goodDirection, caption }: KpiCardProps) {
  const isGood = tone === 'flat' ? null : tone === goodDirection
  const toneClass = isGood === null ? 'delta--flat' : isGood ? 'delta--good' : 'delta--bad'

  return (
    <article className="kpi">
      <header className="kpi__head">
        <h3 className="kpi__label">{label}</h3>
      </header>
      <p className="kpi__value">{value}</p>
      <p className={`kpi__delta ${toneClass}`}>
        <span className="kpi__delta-icon">
          <TrendIcon direction={tone} />
        </span>
        <span>{change}</span>
        <span className="kpi__caption">{caption}</span>
      </p>
    </article>
  )
}
