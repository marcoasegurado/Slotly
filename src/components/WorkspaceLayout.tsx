import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { signOut } from '../lib/session'
import { useSession } from '../lib/hooks'
import { Button } from './Button'
import { Monogram } from './Monogram'

export type WorkspaceArea = 'staff' | 'admin'

interface WorkspaceNavItem {
  to: string
  label: string
  end?: boolean
}

const NAV_ITEMS: Record<WorkspaceArea, WorkspaceNavItem[]> = {
  staff: [
    { to: '/staff', label: 'Dashboard', end: true },
    { to: '/staff/appointments', label: 'Appointments' },
    { to: '/staff/availability', label: 'Availability' },
  ],
  admin: [
    { to: '/admin', label: 'Dashboard', end: true },
    { to: '/admin/appointments', label: 'Appointments' },
    { to: '/admin/services', label: 'Services' },
  ],
}

const LABELS: Record<WorkspaceArea, string> = {
  staff: 'Staff workspace',
  admin: 'Admin workspace',
}

/**
 * One shell for both staff and admin. The sidebar is sticky on desktop and
 * becomes a compact header block on narrow screens, so the same navigation
 * works without a second drawer implementation.
 */
export function WorkspaceLayout({ area }: { area: WorkspaceArea }) {
  const session = useSession()
  const navigate = useNavigate()
  const home = area === 'admin' ? '/admin' : '/staff'
  const label = LABELS[area]

  return (
    <div className="workspace">
      <a className="skip-link" href="#workspace-content">
        Skip to content
      </a>

      <aside className="workspace__sidebar">
        <Link to={home} className="workspace__brand">
          <Monogram size="lg" />
          <span className="workspace__brand-text">
            <span className="workspace__brand-name">Slotly</span>
            <span className="workspace__brand-meta">{label}</span>
          </span>
        </Link>

        <nav className="workspace__nav" aria-label={label}>
          {NAV_ITEMS[area].map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="workspace__sidebar-footer">
          {session ? (
            <div className="workspace__identity">
              <span className="workspace__identity-name">{session.name}</span>
              <span className="workspace__identity-email">{session.email}</span>
            </div>
          ) : null}
          <div className="workspace__sidebar-links">
            <Link to="/change-password">Change password</Link>
            <Link to="/">View public site</Link>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="workspace__signout"
            onClick={() => {
              void signOut().then(() => navigate('/'))
            }}
          >
            Sign out
          </Button>
        </div>
      </aside>

      <div className="workspace__main">
        <main id="workspace-content" className="workspace__content" tabIndex={-1}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
