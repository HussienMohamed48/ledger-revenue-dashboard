import { addDays, churnedMrr, mrrOn, todayISO, type Account, type Plan, type Region } from './dataset'

export type RangeDays = 30 | 90 | 365

export interface Filters {
  rangeDays: RangeDays
  /** Empty means every plan. */
  plans: Plan[]
  region: Region | 'all'
}

export const DEFAULT_FILTERS: Filters = { rangeDays: 90, plans: [], region: 'all' }

const DAY_MS = 86_400_000

export function filterAccounts(accounts: Account[], filters: Filters): Account[] {
  return accounts.filter((account) => {
    const planMatches = filters.plans.length === 0 || filters.plans.includes(account.plan)
    const regionMatches = filters.region === 'all' || account.region === filters.region
    return planMatches && regionMatches
  })
}

export function totalMrr(accounts: Account[], date: string): number {
  return accounts.reduce((sum, account) => sum + mrrOn(account, date), 0)
}

export function rangeDates(rangeDays: number, today = todayISO()): string[] {
  const dates: string[] = []
  for (let offset = rangeDays - 1; offset >= 0; offset -= 1) {
    dates.push(addDays(today, -offset))
  }
  return dates
}

export interface RevenuePoint {
  date: string
  total: number
  byPlan: Record<Plan, number>
}

/** Daily MRR for the selected plans and region over the selected range. */
export function revenueSeries(accounts: Account[], filters: Filters, today = todayISO()): RevenuePoint[] {
  const scoped = filterAccounts(accounts, filters)
  return rangeDates(filters.rangeDays, today).map((date) => {
    const byPlan: Record<Plan, number> = { Starter: 0, Growth: 0, Scale: 0 }
    for (const account of scoped) {
      byPlan[account.plan] += mrrOn(account, date)
    }
    return { date, total: byPlan.Starter + byPlan.Growth + byPlan.Scale, byPlan }
  })
}

export interface MovementTotals {
  added: number
  expansion: number
  churned: number
  net: number
}

/** New, expansion and churned MRR between two dates (inclusive). */
export function movementInWindow(accounts: Account[], from: string, to: string): MovementTotals {
  let added = 0
  let expansion = 0
  let churned = 0

  for (const account of accounts) {
    if (account.startedOn >= from && account.startedOn <= to) added += account.startMrr
    for (const event of account.expansions) {
      if (event.date >= from && event.date <= to) expansion += event.mrr
    }
    if (account.churnedOn !== null && account.churnedOn >= from && account.churnedOn <= to) {
      churned += churnedMrr(account)
    }
  }

  return { added, expansion, churned, net: added + expansion - churned }
}

export interface MovementBucket extends MovementTotals {
  key: string
}

/** Monthly movement buckets, newest last, always the trailing `months` calendar months. */
export function monthlyMovements(
  accounts: Account[],
  filters: Filters,
  months = 12,
  today = todayISO(),
): MovementBucket[] {
  const scoped = filterAccounts(accounts, filters)
  const buckets: MovementBucket[] = []

  for (let offset = months - 1; offset >= 0; offset -= 1) {
    const anchor = new Date(`${today}T00:00:00Z`)
    const first = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - offset, 1))
    const next = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - offset + 1, 1))
    const start = first.toISOString().slice(0, 10)
    const end = new Date(next.getTime() - DAY_MS).toISOString().slice(0, 10)
    buckets.push({ key: start.slice(0, 7), ...movementInWindow(scoped, start, end) })
  }

  return buckets
}

export interface KpiSet {
  mrr: number
  mrrChangePct: number
  activeAccounts: number
  activeAccountsChangePct: number
  churnRate30: number
  churnRate30Change: number
  arpa: number
  arpaChangePct: number
  netNewMrr: number
  addedMrr: number
  expansionMrr: number
  churnedMrr: number
  startDate: string
  endDate: string
}

function percentChange(current: number, previous: number): number {
  if (previous === 0) return current === 0 ? 0 : 100
  return ((current - previous) / previous) * 100
}

/** Headline numbers for the selected range, compared with the range just before it. */
export function computeKpis(accounts: Account[], filters: Filters, today = todayISO()): KpiSet {
  const scoped = filterAccounts(accounts, filters)
  const startDate = addDays(today, -(filters.rangeDays - 1))
  const previousEnd = addDays(startDate, -1)

  const mrr = totalMrr(scoped, today)
  const previousMrr = totalMrr(scoped, previousEnd)
  const activeAccounts = scoped.filter((account) => mrrOn(account, today) > 0).length
  const previousAccounts = scoped.filter((account) => mrrOn(account, previousEnd) > 0).length

  const movement = movementInWindow(scoped, startDate, today)

  const churnWindowStart = addDays(today, -30)
  const churnMovement = movementInWindow(scoped, churnWindowStart, today)
  const churnBase = totalMrr(scoped, addDays(churnWindowStart, -1))
  const previousChurnStart = addDays(churnWindowStart, -30)
  const previousChurnMovement = movementInWindow(scoped, previousChurnStart, churnWindowStart)
  const previousChurnBase = totalMrr(scoped, addDays(previousChurnStart, -1))
  const churnRate30 = churnBase > 0 ? (churnMovement.churned / churnBase) * 100 : 0
  const previousChurnRate = previousChurnBase > 0 ? (previousChurnMovement.churned / previousChurnBase) * 100 : 0

  const arpa = activeAccounts > 0 ? mrr / activeAccounts : 0
  const previousArpa = previousAccounts > 0 ? previousMrr / previousAccounts : 0

  return {
    mrr,
    mrrChangePct: percentChange(mrr, previousMrr),
    activeAccounts,
    activeAccountsChangePct: percentChange(activeAccounts, previousAccounts),
    churnRate30,
    churnRate30Change: churnRate30 - previousChurnRate,
    arpa,
    arpaChangePct: percentChange(arpa, previousArpa),
    netNewMrr: movement.net,
    addedMrr: movement.added,
    expansionMrr: movement.expansion,
    churnedMrr: movement.churned,
    startDate,
    endDate: today,
  }
}

export interface AccountRow {
  id: string
  name: string
  plan: Plan
  region: Region
  seats: number
  mrr: number
  status: 'active' | 'churned'
  startedOn: string
  lastActive: string
  csm: string
}

export function accountRows(accounts: Account[], filters: Filters, today = todayISO()): AccountRow[] {
  return filterAccounts(accounts, filters).map((account) => ({
    id: account.id,
    name: account.name,
    plan: account.plan,
    region: account.region,
    seats: account.seats,
    mrr: mrrOn(account, today),
    status: account.churnedOn !== null && account.churnedOn <= today ? 'churned' : 'active',
    startedOn: account.startedOn,
    lastActive: account.lastActive,
    csm: account.csm,
  }))
}
