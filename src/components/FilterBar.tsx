import { PLANS, REGIONS, type Plan, type Region } from '../lib/dataset'
import type { Filters, RangeDays } from '../lib/analytics'

const RANGES: { value: RangeDays; label: string }[] = [
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
  { value: 365, label: '12 months' },
]

interface FilterBarProps {
  filters: Filters
  onChange: (next: Filters) => void
}

export function FilterBar({ filters, onChange }: FilterBarProps) {
  const togglePlan = (plan: Plan) => {
    const plans = filters.plans.includes(plan)
      ? filters.plans.filter((item) => item !== plan)
      : [...filters.plans, plan]
    onChange({ ...filters, plans })
  }

  return (
    <div className="filters" role="group" aria-label="Dashboard filters">
      <div className="segmented" role="group" aria-label="Date range">
        {RANGES.map((range) => (
          <button
            key={range.value}
            type="button"
            className="segmented__option"
            aria-pressed={filters.rangeDays === range.value}
            onClick={() => onChange({ ...filters, rangeDays: range.value })}
          >
            {range.label}
          </button>
        ))}
      </div>

      <div className="chips" role="group" aria-label="Plans">
        {PLANS.map((plan) => {
          const active = filters.plans.includes(plan)
          return (
            <button
              key={plan}
              type="button"
              className="chip"
              aria-pressed={active}
              onClick={() => togglePlan(plan)}
            >
              {plan}
            </button>
          )
        })}
      </div>

      <label className="select">
        <span className="sr-only">Region</span>
        <select
          value={filters.region}
          onChange={(event) => onChange({ ...filters, region: event.target.value as Region | 'all' })}
        >
          <option value="all">All regions</option>
          {REGIONS.map((region) => (
            <option key={region} value={region}>
              {region}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
