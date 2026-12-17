import { LogOut } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import { Heading } from '../components/Common'
import { initials } from '../utils/format'

export default function Profile() {
  const { user, logout } = useAuth()
  return <>
    <Heading title="Profile" subtitle="Your SubTrack account" />
    <section className="card max-w-lg space-y-6">
      <span className="avatar">{initials(user.name)}</span>
      <div><p className="muted">Name</p><h2>{user.name}</h2></div>
      <div><p className="muted">Email address</p>{user.email}</div>
      <button className="secondary" onClick={logout}><LogOut size={18}/>Sign out</button>
    </section>
  </>
}
