interface StepperProps {
  steps: string[]
  /** Zero-based index of the active step. */
  current: number
}

/**
 * Booking progress. This is an ordered list, not a navigation landmark: the
 * steps are not links, so a second `<nav>` per page would only add landmark
 * noise (docs/UI_DESIGN.md §2 "Shell and navigation").
 */
export function Stepper({ steps, current }: StepperProps) {
  return (
    <ol className="stepper" aria-label="Booking progress">
      {steps.map((step, index) => {
        const state =
          index < current ? 'complete' : index === current ? 'active' : 'upcoming'
        return (
          <li
            key={step}
            className={state === 'upcoming' ? 'step' : `step step--${state}`}
            aria-current={state === 'active' ? 'step' : undefined}
          >
            {index > 0 ? <span className="step__rule" aria-hidden="true" /> : null}
            <span className="step__marker" aria-hidden="true">
              {state === 'complete' ? '✓' : index + 1}
            </span>
            {step}
          </li>
        )
      })}
    </ol>
  )
}
