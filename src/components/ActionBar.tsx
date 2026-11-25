import type { ReactNode } from 'react'

interface ActionBarProps {
  /** Accessible name for the action region, e.g. "Booking actions". */
  label: string
  /** Optional context shown beside the buttons on narrow screens. */
  summary?: ReactNode
  children: ReactNode
}

/**
 * Fixed action bar for narrow screens.
 *
 * The full summary/card stays in the document flow; this repeats the primary
 * action so a long slot list or review does not push it below the fold. CSS
 * hides it above the 900px breakpoint, where the inline action is visible
 * (docs/UI_DESIGN.md §7).
 */
export function ActionBar({ label, summary, children }: ActionBarProps) {
  return (
    <div className="action-bar" role="region" aria-label={label}>
      {summary ? <div className="action-bar__summary">{summary}</div> : null}
      <div className="action-bar__actions">{children}</div>
    </div>
  )
}
