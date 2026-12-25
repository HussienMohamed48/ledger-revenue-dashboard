import type { Theme } from '../hooks/useTheme'
import { MoonIcon, SunIcon } from './icons'

interface HeaderProps {
  theme: Theme
  onToggleTheme: () => void
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand__mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" focusable="false">
            <path d="M5 3.5h3.2v13.2H19v3.3H5z" fill="currentColor" />
            <path d="M11 7.2h3.2v9.5H11z" fill="currentColor" opacity="0.55" />
          </svg>
        </span>
        <span className="brand__text">
          <span className="brand__name">Ledger</span>
          <span className="brand__tag">Revenue analytics</span>
        </span>
      </div>

      <div className="topbar__actions">
        <span className="badge">Sample data</span>
        <button
          type="button"
          className="icon-button"
          onClick={onToggleTheme}
          aria-pressed={theme === 'dark'}
          aria-label="Dark mode"
        >
          {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </header>
  )
}
