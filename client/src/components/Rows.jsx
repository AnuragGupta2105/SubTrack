import { Pencil, Trash2 } from 'lucide-react'
import { cycle, date, money, categories } from '../utils/format'
import { Empty } from './Common'

export const colors = ['#059669','#6366df','#e99036','#2499c6','#cd5a87','#64748b']
export function Service({ row }) {
  const color = colors[categories.indexOf(row.category)]
  return <div className="flex min-w-0 items-center gap-3">
    <span className="avatar" style={{ background: color + '18', color }}>{row.name[0].toUpperCase()}</span>
    <div className="min-w-0"><strong>{row.name}</strong><p className="muted">{row.category}</p></div>
  </div>
}
export function Rows({ rows, open }) {
  if (!rows.length) return <Empty>No subscriptions to show.</Empty>
  return <table><thead><tr><th>Subscription</th><th>Cost</th><th>Next renewal</th><th>Status</th>
    {open && <th className="text-right">Actions</th>}</tr></thead>
    <tbody>{rows.map(row => <tr key={row._id}>
      <td><Service row={row} /></td>
      <td><strong>{money(row.amount)}</strong><p className="muted">{cycle(row)}</p></td>
      <td>{date(row.nextRenewalDate)}</td>
      <td><span className={'badge ' + (row.isActive ? 'green' : '')}>{row.isActive ? 'Active' : 'Inactive'}</span></td>
      {open && <td><div className="flex justify-end">
        <button className="icon" aria-label={'Edit ' + row.name} onClick={() => open(row)}><Pencil size={17}/></button>
        <button className="icon hover:text-red-700" aria-label={'Delete ' + row.name} onClick={() => open(row, true)}><Trash2 size={17}/></button>
      </div></td>}
    </tr>)}</tbody></table>
}

export function RenewalList({ rows }) {
  if (!rows.length) return <Empty>No active renewals in this period.</Empty>
  return rows.map(row => {
    const n = row.daysUntilRenewal
    return <div key={row._id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 py-4 last:border-0">
      <Service row={row} />
      <div className="flex flex-wrap items-center gap-4">
        <div><strong>{money(row.amount)}</strong><p className="muted">{date(row.nextRenewalDate)}</p></div>
        <span className={'badge ' + (n === 0 ? 'red' : n <= 3 ? 'amber' : '')}>
          {n === 0 ? 'Due today' : n === 1 ? 'Tomorrow' : n + ' days left'}
        </span>
      </div>
    </div>
  })
}
