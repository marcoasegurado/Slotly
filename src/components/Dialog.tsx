import { useEffect, useId, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'

interface DialogProps {
  open: boolean
  title: string
  children: ReactNode
  onClose: () => void
  footer: ReactNode
}

/**
 * Native modal dialog.
 *
 * `showModal()` supplies the top layer, an inert page, focus containment,
 * `Esc`/back-gesture dismissal and focus return to the invoker, so this
 * component deliberately does not rebuild any of them (docs/UI_DESIGN.md §2).
 * The only extra behaviour is light dismiss: a press that starts and ends on
 * the backdrop, outside the dialog box, closes it.
 */
export function Dialog({ open, title, children, onClose, footer }: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose
  const pressedOutside = useRef(false)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    // `Esc` fires `cancel`; keep the parent in charge so a busy action can
    // refuse the close and the dialog stays open.
    const requestClose = (event: Event) => {
      event.preventDefault()
      onCloseRef.current()
    }

    dialog.addEventListener('cancel', requestClose)
    return () => dialog.removeEventListener('cancel', requestClose)
  }, [])

  const isOutside = (event: ReactPointerEvent<HTMLDialogElement>): boolean => {
    const rect = event.currentTarget.getBoundingClientRect()
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby={titleId}
      onPointerDown={(event) => {
        pressedOutside.current =
          event.target === event.currentTarget && isOutside(event)
      }}
      onPointerUp={(event) => {
        if (
          pressedOutside.current &&
          event.target === event.currentTarget &&
          isOutside(event)
        ) {
          onClose()
        }
        pressedOutside.current = false
      }}
    >
      <div className="stack stack--tight">
        <h2 id={titleId} className="dialog__title">
          {title}
        </h2>
        <div className="secondary text-sm">{children}</div>
      </div>
      <div className="dialog__actions">{footer}</div>
    </dialog>
  )
}
