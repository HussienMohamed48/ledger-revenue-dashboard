interface EmptyStateProps {
  title: string
  body: string
  actionLabel: string
  onAction: () => void
}

export function EmptyState({ title, body, actionLabel, onAction }: EmptyStateProps) {
  return (
    <section className="card state">
      <span className="state__mark" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="44" height="44" focusable="false">
          <rect x="6" y="10" width="36" height="28" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M6 20h36M16 20v18" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="34" cy="29" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="2 3" />
        </svg>
      </span>
      <h2 className="state__title">{title}</h2>
      <p className="state__body">{body}</p>
      <button type="button" className="button" onClick={onAction}>
        {actionLabel}
      </button>
    </section>
  )
}

interface ErrorStateProps {
  message: string
  onRetry: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <section className="card state" role="alert">
      <span className="state__mark state__mark--bad" aria-hidden="true">
        <svg viewBox="0 0 48 48" width="44" height="44" focusable="false">
          <circle cx="24" cy="24" r="17" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M24 15v11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="24" cy="31.5" r="1.4" fill="currentColor" />
        </svg>
      </span>
      <h2 className="state__title">The dashboard could not load its data</h2>
      <p className="state__body">{message}</p>
      <button type="button" className="button" onClick={onRetry}>
        Try again
      </button>
    </section>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="skeleton">
      <p className="sr-only" role="status">
        Preparing the sample account book.
      </p>
      <div className="kpi-grid" aria-hidden="true">
        {[0, 1, 2, 3].map((index) => (
          <div className="kpi kpi--skeleton" key={index}>
            <span className="skeleton__line skeleton__line--short" />
            <span className="skeleton__line skeleton__line--tall" />
            <span className="skeleton__line skeleton__line--mid" />
          </div>
        ))}
      </div>
      <div className="chart-grid" aria-hidden="true">
        <div className="card skeleton__panel" />
        <div className="card skeleton__panel" />
      </div>
      <div className="card skeleton__panel skeleton__panel--short" aria-hidden="true" />
    </div>
  )
}
