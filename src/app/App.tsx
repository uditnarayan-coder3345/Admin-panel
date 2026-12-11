import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Compass } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { AppShell } from '../components/layout/AppShell'
import { ConsoleBackground } from '../components/reactbits'
import { ChakraEmblem } from '../components/brand/ChakraEmblem'
import { EmptyState, PageHeader } from '../components/ui'
import { DashboardPage } from '../pages/Dashboard'
import { ContentPage } from '../pages/Content'
import { MediaPage } from '../pages/Media'
import { UsersPage } from '../pages/Users'
import { InquiriesPage } from '../pages/Inquiries'
import { SettingsPage } from '../pages/Settings'
import { LoginPage } from '../pages/auth/LoginPage'

function Splash() {
  return (
    <div className="relative z-10 flex min-h-screen flex-col items-center justify-center gap-6">
      <ChakraEmblem className="h-20 w-20" spinning />
      <p className="text-[10px] uppercase tracking-[0.4em] text-white/30">Opening console</p>
    </div>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, booting } = useAuth()
  const location = useLocation()
  if (booting) return <Splash />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <>{children}</>
}

function NotFoundPage() {
  return (
    <div>
      <PageHeader
        eyebrow="404"
        title="Page not found"
        description="This address is not part of the console. The link may have changed or the record was removed."
      />
      <EmptyState
        icon={<Compass className="h-5 w-5" />}
        title="Nothing lives at this address"
        level={2}
        description="Return to the overview and continue from there."
        action={
          <Link
            to="/"
            className="inline-flex h-8 items-center rounded-lg bg-gold-300 px-3 text-xs font-medium text-obsidian-950 transition-colors hover:bg-gold-200"
          >
            Back to overview
          </Link>
        }
      />
    </div>
  )
}

export function App() {
  return (
    <>
      <ConsoleBackground />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          element={
            <RequireAuth>
              <AppShell />
            </RequireAuth>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route path="content" element={<ContentPage />} />
          <Route path="media" element={<MediaPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="inquiries" element={<InquiriesPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  )
}
