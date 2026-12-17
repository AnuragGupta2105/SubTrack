import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { CalendarClock, CircleUserRound, LayoutDashboard, LogOut, WalletCards } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import { initials } from '../utils/format'
import { Brand } from './Common'
import Editor from './Editor'

const links = [
  ['/', 'Dashboard', LayoutDashboard], ['/subscriptions', 'Subscriptions', WalletCards],
  ['/renewals', 'Renewals', CalendarClock], ['/profile', 'Profile', CircleUserRound]
]

export default function Layout() {
  const { user, logout } = useAuth()
  const [dialog, setDialog] = useState(null)
  const [revision, refresh] = useState(0)
  const { pathname } = useLocation()
  useEffect(() => {
    let day = new Date().toISOString().slice(0, 10)
    function checkDate() {
      const today = new Date().toISOString().slice(0, 10)
      if (today !== day) {
        day = today
        refresh(n => n + 1)
      }
    }
    const timer = setInterval(checkDate, 60000)
    window.addEventListener('focus', checkDate)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', checkDate)
    }
  }, [])
  useEffect(() => {
    document.title = links.find(([url]) => url === pathname)?.[1] + ' · SubTrack'
    window.scrollTo(0, 0)
  }, [pathname])
  function open(row = {}, deleting = false) { setDialog({ row, deleting }) }
  return <>
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Main navigation">
        {links.map(([url, name, Icon]) => <NavLink key={url} to={url} end><Icon size={20} />{name}</NavLink>)}
      </nav>
      <div className="mt-auto hidden border-t border-white/10 pt-6 lg:block">
        <div className="flex items-center gap-3"><span className="avatar">{initials(user.name)}</span>
          <div className="min-w-0"><p className="truncate font-semibold">{user.name}</p>
            <p className="truncate text-xs text-slate-300">{user.email}</p></div></div>
        <button className="mt-5 flex items-center gap-3 py-2 text-slate-300 hover:text-white" onClick={logout}><LogOut size={18}/>Sign out</button>
      </div>
    </aside>
    <main className="px-4 pt-7 pb-28 sm:px-8 lg:ml-60 lg:py-10 xl:px-12">
      <div className="mx-auto max-w-[1440px]"><Outlet context={{ revision, open }} /></div>
    </main>
    {dialog && <Editor {...dialog} close={() => setDialog(null)} saved={() => refresh(n => n + 1)} />}
  </>
}
