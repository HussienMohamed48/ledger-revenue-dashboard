import { useMemo, useState } from 'react'
import type { AccountRow } from '../lib/analytics'
import { formatCurrency, formatDay, formatNumber } from '../lib/format'
import { SearchIcon } from './icons'

type SortKey = 'name' | 'mrr' | 'seats' | 'startedOn'

interface SortState {
  key: SortKey
  direction: 'asc' | 'desc'
}

const PAGE_SIZE = 8

interface AccountsTableProps {
  rows: AccountRow[]
}

export function AccountsTable({ rows }: AccountsTableProps) {
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortState>({ key: 'startedOn', direction: 'desc' })
  const [expanded, setExpanded] = useState(false)

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = needle
      ? rows.filter((row) =>
          [row.name, row.csm, row.plan, row.region].some((value) => value.toLowerCase().includes(needle)),
        )
      : [...rows]

    filtered.sort((a, b) => {
      const factor = sort.direction === 'asc' ? 1 : -1
      if (sort.key === 'name') return a.name.localeCompare(b.name) * factor
      if (sort.key === 'startedOn') return a.startedOn.localeCompare(b.startedOn) * factor
      return (a[sort.key] - b[sort.key]) * factor
    })

    return filtered
  }, [rows, query, sort])

  const shown = expanded ? visible : visible.slice(0, PAGE_SIZE)
  const totalMrr = visible.reduce((sum, row) => sum + row.mrr, 0)

  const toggleSort = (key: SortKey) => {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'name' ? 'asc' : 'desc' },
    )
  }

  const ariaSort = (key: SortKey) =>
    sort.key === key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'

  const sortableHead = (key: SortKey, label: string, className?: string) => (
    <th scope="col" aria-sort={ariaSort(key)} className={className}>
      <button type="button" className="th-button" onClick={() => toggleSort(key)}>
        {label}
        <span className={sort.key === key ? 'th-button__mark th-button__mark--on' : 'th-button__mark'} aria-hidden="true">
          {sort.key === key && sort.direction === 'asc' ? '↑' : '↓'}
        </span>
      </button>
    </th>
  )

  return (
    <section className="card table-card" aria-labelledby="accounts-heading">
      <header className="card__head card__head--stack">
        <div>
          <h2 id="accounts-heading" className="card__title">
            Accounts
          </h2>
          <p className="card__sub">
            {formatNumber(visible.length)} accounts · {formatCurrency(totalMrr)} MRR
          </p>
        </div>
        <div className="search">
          <span className="search__icon">
            <SearchIcon />
          </span>
          <label className="sr-only" htmlFor="account-search">
            Search accounts
          </label>
          <input
            id="account-search"
            type="search"
            className="search__input"
            placeholder="Search by account, owner or region"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setExpanded(false)
            }}
          />
        </div>
      </header>

      {visible.length === 0 ? (
        <div className="table-empty">
          <span className="table-empty__mark" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="36" height="36" focusable="false">
              <circle cx="18" cy="18" r="10" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="m25.5 25.5 7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <p className="table-empty__title">No accounts match “{query.trim()}”</p>
          <p className="table-empty__body">
            Search covers account name, owner, plan and region. The filters above still apply.
          </p>
          <button type="button" className="link-button" onClick={() => setQuery('')}>
            Clear search
          </button>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="accounts">
            <caption className="sr-only">Accounts in the current filter, with plan, region and monthly revenue</caption>
            <thead>
              <tr>
                {sortableHead('name', 'Account')}
                <th scope="col" className="col-plan">
                  Plan
                </th>
                <th scope="col" className="col-region">
                  Region
                </th>
                {sortableHead('mrr', 'MRR', 'col-mrr')}
                {sortableHead('seats', 'Seats', 'col-seats')}
                <th scope="col" className="col-csm">
                  Owner
                </th>
                {sortableHead('startedOn', 'Since', 'col-started')}
                <th scope="col" className="col-status">
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr key={row.id}>
                  <th scope="row" className="cell-name">
                    {row.name}
                  </th>
                  <td className="col-plan">{row.plan}</td>
                  <td className="col-region">{row.region}</td>
                  <td className="col-mrr">{formatCurrency(row.mrr)}</td>
                  <td className="col-seats">{formatNumber(row.seats)}</td>
                  <td className="col-csm">{row.csm}</td>
                  <td className="col-started">{formatDay(row.startedOn)}</td>
                  <td className="col-status">
                    <span className={row.status === 'active' ? 'pill pill--active' : 'pill pill--churned'}>
                      {row.status === 'active' ? 'Active' : 'Churned'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {visible.length > PAGE_SIZE ? (
        <button type="button" className="link-button table-more" onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Show fewer accounts' : `Show all ${formatNumber(visible.length)} accounts`}
        </button>
      ) : null}
    </section>
  )
}
