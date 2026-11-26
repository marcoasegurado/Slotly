import { Suspense, lazy, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from './components/Layout'
import { LandingPage } from './pages/Landing'
import { RequireStaff } from './components/RequireStaff'
import { RequireAdmin } from './components/RequireAdmin'
import { WorkspaceLayout } from './components/WorkspaceLayout'
import { usePublicData, useSessionLoading } from './lib/hooks'
import { Card } from './components/Card'
import { StateBlock } from './components/StateBlock'
import { Button } from './components/Button'

const SelectServicePage = lazy(() =>
  import('./pages/SelectService').then((m) => ({ default: m.SelectServicePage })),
)
const DateTimePage = lazy(() =>
  import('./pages/DateTime').then((m) => ({ default: m.DateTimePage })),
)
const DetailsPage = lazy(() =>
  import('./pages/Details').then((m) => ({ default: m.DetailsPage })),
)
const RequestReceivedPage = lazy(() =>
  import('./pages/RequestReceived').then((m) => ({
    default: m.RequestReceivedPage,
  })),
)
const SignInPage = lazy(() =>
  import('./pages/SignIn').then((m) => ({ default: m.SignInPage })),
)
const ChangePasswordPage = lazy(() =>
  import('./pages/ChangePassword').then((m) => ({
    default: m.ChangePasswordPage,
  })),
)
const MyAppointmentsPage = lazy(() =>
  import('./pages/MyAppointments').then((m) => ({
    default: m.MyAppointmentsPage,
  })),
)
const BookingDetailPage = lazy(() =>
  import('./pages/BookingDetail').then((m) => ({ default: m.BookingDetailPage })),
)
const GuestCancelPage = lazy(() =>
  import('./pages/GuestCancel').then((m) => ({ default: m.GuestCancelPage })),
)
const NotFoundPage = lazy(() =>
  import('./pages/NotFound').then((m) => ({ default: m.NotFoundPage })),
)
const StaffDashboardPage = lazy(() =>
  import('./pages/staff/StaffDashboard').then((m) => ({
    default: m.StaffDashboardPage,
  })),
)
const StaffAvailabilityPage = lazy(() =>
  import('./pages/staff/StaffAvailability').then((m) => ({
    default: m.StaffAvailabilityPage,
  })),
)
const AppointmentsPage = lazy(() =>
  import('./pages/manage/Appointments').then((m) => ({
    default: m.AppointmentsPage,
  })),
)
const AppointmentDetailPage = lazy(() =>
  import('./pages/manage/AppointmentDetail').then((m) => ({
    default: m.AppointmentDetailPage,
  })),
)
const AdminDashboardPage = lazy(() =>
  import('./pages/admin/AdminDashboard').then((m) => ({
    default: m.AdminDashboardPage,
  })),
)
const AdminServicesPage = lazy(() =>
  import('./pages/admin/AdminServices').then((m) => ({
    default: m.AdminServicesPage,
  })),
)

function ScrollToTop() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, search])
  return null
}

/** The startup probes resolve in a moment; avoid flashing signed-out chrome. */
function BootScreen() {
  return (
    <div className="container main--narrow" style={{ paddingBlock: 'var(--space-12)' }}>
      <p className="meta">Loading Slotly…</p>
    </div>
  )
}

/**
 * The business settings drive every page (timezone, booking window, name). There
 * is no sample fallback, so a failed load is reported instead of hidden.
 */
function PublicDataError({ message }: { message: string }) {
  return (
    <div className="container main--narrow" style={{ paddingBlock: 'var(--space-12)' }}>
      <Card>
        <StateBlock
          icon="!"
          headingLevel={1}
          title="Slotly could not load the business settings"
          actions={
            <Button variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Try again
            </Button>
          }
        >
          {message}
        </StateBlock>
      </Card>
    </div>
  )
}

export function App() {
  const sessionLoading = useSessionLoading()
  const publicData = usePublicData()

  if (sessionLoading || publicData.status === 'loading') return <BootScreen />
  if (publicData.status === 'error' || !publicData.business) {
    return (
      <PublicDataError
        message={
          publicData.error ??
          'The business settings have not been configured yet.'
        }
      />
    )
  }

  return (
    <BrowserRouter>
      <ScrollToTop />
      <Suspense fallback={<BootScreen />}>
        <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/book" element={<SelectServicePage />} />
          <Route path="/book/:serviceId" element={<DateTimePage />} />
          <Route path="/book/:serviceId/details" element={<DetailsPage />} />
          <Route path="/request-received/:reference" element={<RequestReceivedPage />} />
          <Route path="/signin" element={<SignInPage />} />
          <Route path="/change-password" element={<ChangePasswordPage />} />
          <Route path="/appointments" element={<MyAppointmentsPage />} />
          <Route path="/appointments/:id" element={<BookingDetailPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route
          path="/staff"
          element={
            <RequireStaff>
              <WorkspaceLayout area="staff" />
            </RequireStaff>
          }
        >
          <Route index element={<StaffDashboardPage />} />
          <Route
            path="appointments"
            element={<AppointmentsPage area="staff" />}
          />
          <Route
            path="appointments/:reference"
            element={<AppointmentDetailPage area="staff" />}
          />
          <Route path="availability" element={<StaffAvailabilityPage />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireAdmin>
              <WorkspaceLayout area="admin" />
            </RequireAdmin>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route
            path="appointments"
            element={<AppointmentsPage area="admin" />}
          />
          <Route
            path="appointments/:reference"
            element={<AppointmentDetailPage area="admin" />}
          />
          <Route path="services" element={<AdminServicesPage />} />
        </Route>

        <Route path="/cancel/:token" element={<GuestCancelPage />} />
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
