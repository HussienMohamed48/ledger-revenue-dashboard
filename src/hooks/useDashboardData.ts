import { useEffect, useState } from 'react'
import { generateAccounts, type Account } from '../lib/dataset'

export type DashboardState =
  | { status: 'loading' }
  | { status: 'ready'; accounts: Account[] }
  | { status: 'error'; message: string }

/**
 * Builds the account book off the first paint, so the shell and the skeleton
 * render immediately instead of waiting on the data pass.
 */
export function useDashboardData(): { state: DashboardState; reload: () => void } {
  const [state, setState] = useState<DashboardState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setState({ status: 'loading' })

    const handle = window.setTimeout(() => {
      try {
        const accounts = generateAccounts()
        if (!cancelled) setState({ status: 'ready', accounts })
      } catch (error) {
        if (!cancelled) {
          setState({
            status: 'error',
            message: error instanceof Error ? error.message : 'The data could not be prepared.',
          })
        }
      }
    }, 80)

    return () => {
      cancelled = true
      window.clearTimeout(handle)
    }
  }, [attempt])

  return { state, reload: () => setAttempt((value) => value + 1) }
}
