import { Bar, BarChart, CartesianGrid, PieChart, Pie, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { categories, money } from '../utils/format'
import { colors } from './Rows'
import { Empty } from './Common'

export function Charts({ stats, rows }) {
  const groups = Object.entries(stats.categoryBreakdown).map(([name, value]) => ({
    name, value: value.monthly, fill: colors[categories.indexOf(name)]
  })).sort((a,b) => b.value - a.value)
  const top = rows.filter(row => row.isActive).sort((a,b) => b.monthlyEquivalent - a.monthlyEquivalent).slice(0, 6)
  return <div className="grid gap-5 xl:grid-cols-2">
    <section className="card">
      <h2>Spending by category</h2><p className="muted">Monthly equivalent</p>
      {groups.some(group => group.value > 0) ? <div className="mt-3 flex flex-wrap items-center gap-4">
        <div className="relative mx-auto h-56 min-w-0 basis-52 grow">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart><Pie data={groups} dataKey="value" nameKey="name" innerRadius="70%" outerRadius="95%"
              paddingAngle={2} stroke="none" isAnimationActive={false}/></PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 grid place-content-center text-center">
            <strong className="text-2xl">{stats.totalSubscriptions}</strong><span className="muted">Active</span>
          </div>
        </div>
        <ul className="grow space-y-3">{groups.map(g => <li key={g.name} className="flex items-center gap-2">
          <span className="size-2.5 rounded-full" style={{background: g.fill}}/>{g.name}
          <strong className="ml-auto">{money(g.value)}</strong></li>)}</ul>
      </div> : <Empty>No monthly spending yet.</Empty>}
    </section>
    <section className="card">
      <h2>Subscription costs</h2><p className="muted">Highest monthly equivalents · up to six active plans</p>
      {top.length ? <div className="mt-3 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={top} layout="vertical" margin={{ right: 18 }}>
            <CartesianGrid horizontal={false} strokeDasharray="4 4" stroke="#e2e8f0"/>
            <XAxis type="number" tickFormatter={money} tickLine={false} axisLine={false} fontSize={11} />
            <YAxis type="category" dataKey="name" width={85} tickLine={false} axisLine={false} fontSize={12}
              tickFormatter={s => s.length > 11 ? s.slice(0,10) + '…' : s} />
            <Tooltip formatter={money} cursor={{fill:'#f1f5f9'}}/>
            <Bar dataKey="monthlyEquivalent" name="Monthly" fill="#059669" radius={[0,6,6,0]} maxBarSize={20} isAnimationActive={false}/>
          </BarChart>
        </ResponsiveContainer>
        <ul className="sr-only">{top.map(r => <li key={r._id}>{r.name} {money(r.monthlyEquivalent)}</li>)}</ul>
      </div> : <Empty>No active subscriptions yet.</Empty>}
    </section>
  </div>
}
