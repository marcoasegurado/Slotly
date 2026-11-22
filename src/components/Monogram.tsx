interface MonogramProps {
  /** `lg` is used in the workspace sidebar; `sm` is the site header default. */
  size?: 'sm' | 'lg'
  className?: string
}

/**
 * Decorative brand mark. It repeats the "S" already present in the wordmark, so
 * it stays out of the accessibility tree; the surrounding link carries the
 * business name (docs/UI_DESIGN.md §2).
 */
export function Monogram({ size = 'sm', className }: MonogramProps) {
  const classes = ['monogram', `monogram--${size}`, className]
    .filter(Boolean)
    .join(' ')
  return (
    <span className={classes} aria-hidden="true">
      S
    </span>
  )
}
