import type { ReactNode } from 'react'

interface PageHeaderProps {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  /** Buttons, links or a status tag shown opposite the title. */
  actions?: ReactNode
  /** Optional mark above the eyebrow, used by confirmation screens. */
  icon?: ReactNode
}

/**
 * Shared page heading: one `h1`, an optional eyebrow, a lede and an action
 * cluster that stacks below the text on narrow screens.
 */
export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  icon,
}: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        {icon ? <div className="page-header__icon">{icon}</div> : null}
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {description ? <p className="lede">{description}</p> : null}
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </header>
  )
}
