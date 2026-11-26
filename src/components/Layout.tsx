import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom'
import { signOut } from '../lib/session'
import { useBusiness, useSession } from '../lib/hooks'
import { Button } from './Button'
import { Monogram } from './Monogram'

const MENU_ID = 'site-menu'
const WIDE_QUERY = '(min-width: 60rem)'

/**
 * The header switches between an inline row and a native popover menu. The
 * popover attribute is only present in the collapsed layout, so the inline
 * layout is a plain navigation list (docs/UI_DESIGN.md §3).
 */
function useWideHeader(): boolean {
  const [wide, setWide] = useState(() =>
    typeof window === 'undefined'
      ? true
      : window.matchMedia(WIDE_QUERY).matches,
  )

  useEffect(() => {
    const query = window.matchMedia(WIDE_QUERY)
    const update = () => setWide(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return wide
}

interface NavItem {
  to: string
  label: string
  end?: boolean
}

function primaryLinks(role: string | undefined): NavItem[] {
  if (role === 'staff') {
    return [{ to: '/staff', label: 'Staff workspace' }]
  }
  if (role === 'admin') {
    return [{ to: '/admin', label: 'Admin workspace' }]
  }
  return [
    { to: '/book', label: 'Book' },
    { to: '/appointments', label: 'My appointments' },
  ]
}

export function SiteHeader() {
  const business = useBusiness()
  const session = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const wide = useWideHeader()

  const menuRef = useRef<HTMLUListElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)

  // Keep the trigger's expanded state honest and move focus like a menu should:
  // into the list on open, back to the trigger on close.
  useEffect(() => {
    const menu = menuRef.current
    if (!menu) return

    const onToggle = (event: Event) => {
      const open = (event as Event & { newState?: string }).newState === 'open'
      setMenuOpen(open)
      if (open) {
        menu.querySelector<HTMLElement>('a[href], button:not([disabled])')?.focus()
      } else if (menu.contains(document.activeElement)) {
        menuButtonRef.current?.focus()
      }
    }

    menu.addEventListener('toggle', onToggle)
    return () => menu.removeEventListener('toggle', onToggle)
  }, [])

  // Close after navigation and whenever the inline layout takes over.
  useEffect(() => {
    const menu = menuRef.current
    if (!menu) return
    try {
      if (menu.matches(':popover-open')) menu.hidePopover()
    } catch {
      // Popover API unavailable: the list is already rendered inline.
    }
    setMenuOpen(false)
  }, [location.pathname, wide])

  return (
    <header className={`site-header${wide ? ' is-wide' : ''}`}>
      <div className="container site-header__inner">
        <Link to="/" className="brand">
          <Monogram />
          <span className="brand__text">
            <span className="brand__name">{business.businessName}</span>
            <span className="brand__meta">Appointments</span>
          </span>
        </Link>

        <nav className="site-nav" aria-label="Main">
          <button
            ref={menuButtonRef}
            type="button"
            className="site-nav__toggle"
            aria-controls={MENU_ID}
            aria-expanded={menuOpen}
            {...({ popovertarget: MENU_ID, popovertargetaction: 'toggle' } as Record<
              string,
              string
            >)}
          >
            <span className="site-nav__toggle-icon" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
            Menu
          </button>

          <ul
            id={MENU_ID}
            ref={menuRef}
            className="site-menu"
            {...(wide ? {} : ({ popover: 'auto' } as Record<string, string>))}
          >
            {primaryLinks(session?.role).map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} end={item.end}>
                  {item.label}
                </NavLink>
              </li>
            ))}

            {session ? (
              <>
                <li>
                  <NavLink to="/change-password">Change password</NavLink>
                </li>
                <li className="site-menu__identity">
                  <span className="site-menu__name">{session.name}</span>
                  <span className="site-menu__email">{session.email}</span>
                </li>
                <li>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void signOut().then(() => navigate('/'))
                    }}
                  >
                    Sign out
                  </Button>
                </li>
              </>
            ) : (
              <li>
                <NavLink to="/signin">Sign in</NavLink>
              </li>
            )}
          </ul>
        </nav>
      </div>
    </header>
  )
}

export function SiteFooter() {
  const business = useBusiness()
  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <span>
          {business.businessName}
          {business.businessEmail ? ` · ${business.businessEmail}` : ''}
        </span>
        <span className="mono">
          Times shown in {business.timezone.replace('_', ' ')} · Payment at
          the business location
        </span>
      </div>
    </footer>
  )
}

export function SiteShell({ children }: { children: ReactNode }) {
  return (
    <div className="page">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main-content" className="main" tabIndex={-1}>
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}

export function AppLayout() {
  return (
    <SiteShell>
      <Outlet />
    </SiteShell>
  )
}
