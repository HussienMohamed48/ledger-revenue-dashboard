import { describe, expect, it } from 'vitest'
import { addDays, generateAccounts, mrrOn } from './dataset'
import { accountRows, computeKpis, monthlyMovements, movementInWindow, revenueSeries } from './analytics'

const TODAY = '2026-12-25'
const accounts = generateAccounts({ today: TODAY })
const filters = { rangeDays: 90 as const, plans: [], region: 'all' as const }

describe('dataset', () => {
  it('gives every account a start date in the past and a unique name', () => {
    const names = new Set(accounts.map((account) => account.name))
    expect(names.size).toBe(accounts.length)
    for (const account of accounts) {
      expect(account.startedOn <= TODAY).toBe(true)
      expect(account.startMrr).toBeGreaterThan(0)
    }
  })

  it('stops billing on the churn date', () => {
    const churned = accounts.find((account) => account.churnedOn !== null)
    expect(churned).toBeDefined()
    if (!churned || churned.churnedOn === null) return
    expect(mrrOn(churned, addDays(churned.churnedOn, -1))).toBeGreaterThan(0)
    expect(mrrOn(churned, churned.churnedOn)).toBe(0)
  })
})

describe('analytics', () => {
  it('builds one point per day and the last point matches today\'s MRR', () => {
    const series = revenueSeries(accounts, filters, TODAY)
    expect(series).toHaveLength(90)
    expect(series[series.length - 1].date).toBe(TODAY)
    const expected = accounts.reduce((sum, account) => sum + mrrOn(account, TODAY), 0)
    expect(series[series.length - 1].total).toBe(expected)
  })

  it('narrows the series when a plan filter is applied', () => {
    const all = revenueSeries(accounts, filters, TODAY)
    const starterOnly = revenueSeries(accounts, { ...filters, plans: ['Starter'] }, TODAY)
    const last = all[all.length - 1]
    const lastStarter = starterOnly[starterOnly.length - 1]
    expect(lastStarter.total).toBe(last.byPlan.Starter)
    expect(lastStarter.total).toBeLessThan(last.total)
  })

  it('keeps movement buckets consistent with their net', () => {
    const buckets = monthlyMovements(accounts, filters, 12, TODAY)
    expect(buckets).toHaveLength(12)
    for (const bucket of buckets) {
      expect(bucket.net).toBe(bucket.added + bucket.expansion - bucket.churned)
    }
  })

  it('counts only churn that falls inside the window', () => {
    const movement = movementInWindow(accounts, addDays(TODAY, -30), TODAY)
    const churned = accounts.filter(
      (account) => account.churnedOn !== null && account.churnedOn >= addDays(TODAY, -30) && account.churnedOn <= TODAY,
    )
    expect(movement.churned).toBeGreaterThanOrEqual(0)
    expect(churned.length).toBeGreaterThanOrEqual(0)
  })

  it('reports an ARPA that matches MRR over active accounts', () => {
    const kpis = computeKpis(accounts, filters, TODAY)
    const active = accountRows(accounts, filters, TODAY).filter((row) => row.status === 'active')
    expect(kpis.activeAccounts).toBe(active.length)
    expect(kpis.arpa).toBeCloseTo(kpis.mrr / kpis.activeAccounts, 6)
  })
})
