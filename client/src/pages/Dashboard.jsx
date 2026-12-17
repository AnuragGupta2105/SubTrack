import { Link } from 'react-router-dom'
import { CalendarClock, ChartNoAxesCombined, Layers, Wallet } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import { useSubscriptions } from '../hooks/useSubscriptions'
import { dashboard } from '../api/subscriptions'
import { money } from '../utils/format'
import { Charts } from '../components/Charts'
import { Rows, RenewalList } from '../components/Rows'
import { Heading, Loading, Failure } from '../components/Common'

export default function Dashboard() {
  const { user } = useAuth()
  const { data, open, error, retry } = useSubscriptions(dashboard)
  if (error) return <Failure message={error} retry={retry}/>
  if (!data) return <Loading />
  const { stats, rows, renewals } = data
  const metrics = [
    ['Monthly spend', money(stats.monthlyTotal), Wallet, 'green'],
    ['Annual spend', money(stats.annualTotal), ChartNoAxesCombined, 'purple'],
    ['Active subscriptions', stats.totalSubscriptions, Layers, 'blue'],
    ['Renewals in 30 days', renewals.length, CalendarClock, 'amber']
  ]
  return <>
    <Heading title={'Welcome back, ' + user.name.split(' ')[0]} subtitle="Here’s your subscription overview." add={() => open()}/>
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:gap-5 xl:grid-cols-4">
        {metrics.map(([label, value, Icon, color]) => <section className="card metric" key={label}>
          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600">
            {label}<span className={'rounded-xl p-2 ' + color}><Icon size={19}/></span>
          </div><strong className="mt-3 block text-2xl tracking-tight sm:text-3xl">{value}</strong>
        </section>)}
      </div>
      <Charts stats={stats} rows={rows}/>
      <div className="grid items-start gap-5 2xl:grid-cols-[1.5fr_1fr]">
        <section className="card">
          <div className="mb-3 flex items-center justify-between gap-2"><h2>Recent subscriptions</h2>
            <Link className="link" to="/subscriptions">View all</Link></div>
          <Rows rows={rows.slice(0,5)}/>
        </section>
        <section className="card">
          <div className="mb-3 flex items-center justify-between gap-2"><h2>Upcoming renewals</h2>
            <Link className="link" to="/renewals">View all</Link></div>
          <RenewalList rows={renewals.slice(0,4)}/>
        </section>
      </div>
    </div>
  </>
}
