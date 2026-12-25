import { useMemo, useState } from 'react'
import { AccountsTable } from './components/AccountsTable'
import { ErrorBoundary } from './components/ErrorBoundary'
import { FilterBar } from './components/FilterBar'
import { Header } from './components/Header'
import { KpiCard, type KpiTone } from './components/KpiCard'
import { MovementChart } from './components/MovementChart'
import { RevenueChart } from './components/RevenueChart'
import { DashboardSkeleton, EmptyState, ErrorState } from './components/States'
import { useDashboardData } from './hooks/useDashboardData'
import { useTheme } from './hooks/useTheme'
import {
  DEFAULT_FILTERS,
  accountRows,
  computeKpis,
  filterAccounts,
  monthlyMovements,
  revenueSeries,
  type Filters,
} from './lib/analytics'
import {
  formatCurrency,
  formatFullDay,
  formatNumber,
  formatPercent,
  formatPoints,
  formatSignedPercent,
} from './lib/format'

const RANGE_LABEL: Record<Filters['rangeDays'], string> = {
  30: 'the last 30 days',
  90: 'the last 90 days',
  365: 'the last 12 months',
}

function toneFor(value: number, threshold = 0.05): KpiTone {
  if (value > threshold) return 'up'
  if (value < -threshold) return 'down'
  return 'flat'
}

export function App() {
  const [theme, toggleTheme] = useTheme()
  const { state, reload } = useDashboardData()
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)

  const accounts = state.status === 'ready' ? state.accounts : []

  const scoped = useMemo(() => filterAccounts(accounts, filters), [accounts, filters])
  const kpis = useMemo(() => computeKpis(accounts, filters), [accounts, filters])
  const series = useMemo(() => revenueSeries(accounts, filters), [accounts, filters])
  const movements = useMemo(() => monthlyMovements(accounts, filters), [accounts, filters])
  const rows = useMemo(() => accountRows(accounts, filters), [accounts, filters])

  const resetFilters = () => setFilters(DEFAULT_FILTERS)
  const filtered = scoped.length === 0 && state.status === 'ready'

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to dashboard
      </a>

      <Header theme={theme} onToggleTheme={toggleTheme} />

      <main id="main" className="container">
        <div className="page-head">
          <div className="page-head__titles">
            <h1>Revenue overview</h1>
            <p className="page-head__sub">
              {state.status === 'ready'
                ? `${formatNumber(scoped.length)} accounts in view · ${RANGE_LABEL[filters.rangeDays]} · updated ${formatFullDay(kpis.endDate)}`
                : 'Subscription revenue, retention and account health in one view'}
            </p>
          </div>
          <FilterBar filters={filters} onChange={setFilters} />
        </div>

        {state.status === 'loading' ? <DashboardSkeleton /> : null}

        {state.status === 'error' ? <ErrorState message={state.message} onRetry={reload} /> : null}

        {state.status === 'ready' ? (
          <ErrorBoundary>
            {filtered ? (
              <EmptyState
                title="No accounts match these filters"
                body="Nothing in the book matches this combination of plan and region. Widen the filters to bring the numbers back."
                actionLabel="Reset filters"
                onAction={resetFilters}
              />
            ) : (
              <>
                <section className="kpi-grid" aria-label="Headline metrics">
                  <KpiCard
                    label="Monthly recurring revenue"
                    value={formatCurrency(kpis.mrr)}
                    change={formatSignedPercent(kpis.mrrChangePct)}
                    tone={toneFor(kpis.mrrChangePct, 0.5)}
                    goodDirection="up"
                    caption="vs previous period"
                  />
                  <KpiCard
                    label="Active accounts"
                    value={formatNumber(kpis.activeAccounts)}
                    change={formatSignedPercent(kpis.activeAccountsChangePct)}
                    tone={toneFor(kpis.activeAccountsChangePct, 0.5)}
                    goodDirection="up"
                    caption="vs previous period"
                  />
                  <KpiCard
                    label="MRR churn"
                    value={formatPercent(kpis.churnRate30)}
                    change={formatPoints(kpis.churnRate30Change)}
                    tone={toneFor(kpis.churnRate30Change, 0.1)}
                    goodDirection="down"
                    caption="30 days, vs prior 30"
                  />
                  <KpiCard
                    label="Average revenue per account"
                    value={formatCurrency(kpis.arpa)}
                    change={formatSignedPercent(kpis.arpaChangePct)}
                    tone={toneFor(kpis.arpaChangePct, 0.5)}
                    goodDirection="up"
                    caption="vs previous period"
                  />
                </section>

                <section className="movement-strip" aria-label="Net new revenue in this period">
                  <div>
                    <span className="movement-strip__label">Net new MRR</span>
                    <span
                      className={
                        kpis.netNewMrr >= 0
                          ? 'movement-strip__value delta--good'
                          : 'movement-strip__value delta--bad'
                      }
                    >
                      {formatCurrency(kpis.netNewMrr)}
                    </span>
                  </div>
                  <dl className="movement-strip__breakdown">
                    <div>
                      <dt>New</dt>
                      <dd>{formatCurrency(kpis.addedMrr)}</dd>
                    </div>
                    <div>
                      <dt>Expansion</dt>
                      <dd>{formatCurrency(kpis.expansionMrr)}</dd>
                    </div>
                    <div>
                      <dt>Churned</dt>
                      <dd>{formatCurrency(kpis.churnedMrr)}</dd>
                    </div>
                  </dl>
                </section>

                <div className="chart-grid">
                  <RevenueChart points={series} />
                  <MovementChart buckets={movements} />
                </div>

                <AccountsTable rows={rows} />
              </>
            )}
          </ErrorBoundary>
        ) : null}
      </main>

      <footer className="footer">
        <p>
          Ledger is a front-end demo. The account book is generated from a fixed seed, so the numbers are consistent but not
          real.
        </p>
        <p className="footer__meta">React · TypeScript · Vite</p>
      </footer>
    </div>
  )
}
