import { CalendarDays, ChartColumn, Clock, LayoutDashboard, ListChecks, LogOut } from 'lucide-react'
import { Navigate, NavLink, Outlet } from 'react-router'
import { useSession } from '../lib/session.tsx'
import { Avatar } from './ui.tsx'

const LINKS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/entries', label: 'Time entries', icon: ListChecks },
  { to: '/shifts', label: 'Shifts', icon: CalendarDays },
  { to: '/reports', label: 'Reports', icon: ChartColumn },
]

/** Sidebar with labels on desktop, icons only on tablets. */
export const Layout = () => {
  const { session, signOut } = useSession()
  if (!session) return <Navigate to="/login" replace />
  const { user } = session
  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 flex h-dvh w-[76px] shrink-0 flex-col gap-8 border-r border-line bg-surface p-4 lg:w-60">
        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-on-primary"><Clock className="size-6" aria-hidden /></span>
          <span className="hidden text-lg font-bold tracking-tight lg:block">Time Tracker</span>
        </div>
        <nav className="grid gap-1">
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              title={label}
              className={({ isActive }) =>
                `flex h-11 items-center justify-center gap-3 rounded-xl px-3 font-medium transition lg:justify-start ${
                  isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-canvas hover:text-ink'}`}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="sr-only lg:not-sr-only">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto grid gap-3 border-t border-line pt-4">
          <div className="flex items-center justify-center gap-3 lg:justify-start">
            <Avatar name={user.name} url={user.avatar_url} />
            <div className="hidden min-w-0 lg:block">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-[13px] text-muted capitalize">{user.role}</p>
            </div>
          </div>
          <button type="button" onClick={signOut} title="Log out" className="flex h-11 items-center justify-center gap-3 rounded-xl px-3 font-medium text-muted transition hover:bg-danger-soft hover:text-danger lg:justify-start">
            <LogOut className="size-5 shrink-0" aria-hidden />
            <span className="sr-only lg:not-sr-only">Log out</span>
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 lg:p-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6"><Outlet /></div>
      </main>
    </div>
  )
}
