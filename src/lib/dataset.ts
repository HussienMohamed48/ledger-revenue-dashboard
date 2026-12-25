/**
 * Sample subscription data for the Ledger dashboard.
 *
 * The data is generated from a fixed seed so every build shows the same numbers.
 * It is synthetic, but internally consistent: daily MRR is the sum of the
 * accounts that were live on that day, and every account carries the events
 * (start, expansion, churn) that produced it.
 */

export type Plan = 'Starter' | 'Growth' | 'Scale'
export type Region = 'Europe' | 'North America' | 'MEA' | 'APAC'
export type AccountStatus = 'active' | 'churned'

export interface Expansion {
  date: string
  mrr: number
}

export interface Account {
  id: string
  name: string
  plan: Plan
  region: Region
  seats: number
  status: AccountStatus
  startedOn: string
  churnedOn: string | null
  lastActive: string
  csm: string
  startMrr: number
  expansions: Expansion[]
  currentMrr: number
}

export const PLANS: readonly Plan[] = ['Starter', 'Growth', 'Scale']
export const REGIONS: readonly Region[] = ['Europe', 'North America', 'MEA', 'APAC']

const DAY_MS = 86_400_000

export function todayISO(): string {
  const now = new Date()
  const utc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return new Date(utc).toISOString().slice(0, 10)
}

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS)
}

/** Small deterministic PRNG (mulberry32) so the sample data never shifts. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function pick<T>(rand: () => number, items: readonly T[]): T {
  return items[Math.floor(rand() * items.length)] as T
}

function weightedPlan(rand: () => number): Plan {
  const roll = rand()
  if (roll < 0.5) return 'Starter'
  if (roll < 0.85) return 'Growth'
  return 'Scale'
}

function weightedRegion(rand: () => number): Region {
  const roll = rand()
  if (roll < 0.35) return 'Europe'
  if (roll < 0.65) return 'North America'
  if (roll < 0.85) return 'MEA'
  return 'APAC'
}

const COMPANY_PREFIX = [
  'Northwind', 'Aster', 'Brightline', 'Cobalt', 'Delta', 'Elm', 'Fjord', 'Granite',
  'Harbor', 'Ionic', 'Juniper', 'Kestrel', 'Lumen', 'Meridian', 'Nimbus', 'Orchid',
  'Pinecone', 'Quartz', 'Rivet', 'Solstice', 'Tessera', 'Umbra', 'Vela', 'Willow',
  'Xenon', 'Yarrow', 'Zephyr', 'Aurora', 'Basalt', 'Cinder', 'Dune', 'Ember',
]

const COMPANY_SUFFIX = [
  'Labs', 'Health', 'Logistics', 'Analytics', 'Studio', 'Systems', 'Robotics',
  'Foods', 'Fintech', 'Retail', 'Media', 'Cloud', 'Works', 'Group',
]

const CSMS = ['Mariam Fathy', 'Omar Adel', 'Sara Kamal', 'Youssef Nabil', 'Dina Sherif', 'Hana Mostafa']

const PLAN_SEATS: Record<Plan, [number, number]> = {
  Starter: [2, 8],
  Growth: [8, 25],
  Scale: [25, 90],
}

const PLAN_BASE: Record<Plan, number> = { Starter: 49, Growth: 199, Scale: 799 }
const PLAN_SEAT_RATE: Record<Plan, number> = { Starter: 8, Growth: 12, Scale: 18 }

function uniqueName(rand: () => number, used: Set<string>): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const name = `${pick(rand, COMPANY_PREFIX)} ${pick(rand, COMPANY_SUFFIX)}`
    if (!used.has(name)) {
      used.add(name)
      return name
    }
  }
  const fallback = `${pick(rand, COMPANY_PREFIX)} ${used.size + 1}`
  used.add(fallback)
  return fallback
}

export interface GenerateOptions {
  seed?: number
  months?: number
  today?: string
}

/**
 * Builds the account book: a cohort of new accounts each month, occasional
 * expansions, and churn that depends on plan tier.
 */
export function generateAccounts(options: GenerateOptions = {}): Account[] {
  const { seed = 20261225, months = 24, today = todayISO() } = options
  const rand = mulberry32(seed)
  const accounts: Account[] = []
  const usedNames = new Set<string>()
  const horizonStart = addDays(today, -months * 30)

  for (let month = 0; month < months; month += 1) {
    const monthStart = addDays(horizonStart, month * 30)
    const cohort = 4 + Math.floor(month * 0.3) + (rand() < 0.3 ? 1 : 0)
    for (let index = 0; index < cohort; index += 1) {
      const plan = weightedPlan(rand)
      const region = weightedRegion(rand)
      const startedOn = addDays(monthStart, Math.floor(rand() * 30))
      if (startedOn > today) continue
      const [minSeats, maxSeats] = PLAN_SEATS[plan]
      const seats = minSeats + Math.floor(rand() * (maxSeats - minSeats + 1))
      const startMrr = Math.round(PLAN_BASE[plan] + seats * PLAN_SEAT_RATE[plan])
      accounts.push({
        id: `acc-${(accounts.length + 1).toString().padStart(3, '0')}`,
        name: uniqueName(rand, usedNames),
        plan,
        region,
        seats,
        status: 'active',
        startedOn,
        churnedOn: null,
        lastActive: today,
        csm: pick(rand, CSMS),
        startMrr,
        expansions: [],
        currentMrr: startMrr,
      })
    }
  }

  for (const account of accounts) {
    const age = daysBetween(account.startedOn, today)

    const expansionCount = rand() < 0.42 ? (rand() < 0.25 ? 2 : 1) : 0
    for (let expansion = 0; expansion < expansionCount; expansion += 1) {
      if (age <= 60) break
      const at = addDays(account.startedOn, 45 + Math.floor(rand() * (age - 45)))
      if (at >= today) continue
      account.expansions.push({ date: at, mrr: Math.round(account.startMrr * (0.08 + rand() * 0.22)) })
      account.seats += 1 + Math.floor(rand() * 4)
    }
    account.expansions.sort((a, b) => a.date.localeCompare(b.date))

    const churnRisk =
      account.plan === 'Starter' ? 0.05 : account.plan === 'Growth' ? 0.028 : account.plan === 'Scale' ? 0.015 : 0.02
    let churnedOn: string | null = null
    for (let day = 60; day < age; day += 30) {
      if (rand() < churnRisk) {
        churnedOn = addDays(account.startedOn, day + Math.floor(rand() * 30))
        break
      }
    }

    if (churnedOn !== null && churnedOn <= today) {
      account.churnedOn = churnedOn
      account.status = 'churned'
      account.lastActive = addDays(churnedOn, -Math.floor(rand() * 12))
    } else {
      account.lastActive = addDays(today, -Math.floor(rand() * 16))
    }

    account.currentMrr = mrrOn(account, today)
  }

  return accounts
}

/** MRR for one account on a given day: 0 before it started and after it churned. */
export function mrrOn(account: Account, date: string): number {
  if (date < account.startedOn) return 0
  if (account.churnedOn !== null && date >= account.churnedOn) return 0
  let mrr = account.startMrr
  for (const expansion of account.expansions) {
    if (expansion.date <= date) mrr += expansion.mrr
  }
  return mrr
}

/** MRR an account was paying the day before it churned. */
export function churnedMrr(account: Account): number {
  if (account.churnedOn === null) return 0
  return mrrOn(account, addDays(account.churnedOn, -1))
}
