import { useState } from 'react'
import { Search } from 'lucide-react'
import { list } from '../api/subscriptions'
import { useSubscriptions, useDebounce } from '../hooks/useSubscriptions'
import { Heading, Failure, Loading } from '../components/Common'
import { Rows } from '../components/Rows'
import { categories } from '../utils/format'

const initial = { search: '', category: '', isActive: '', billingCycle: '', sort: 'createdAt:desc' }

export default function Subscriptions() {
  const [filters, set] = useState(initial)
  const search = useDebounce(filters.search.trim())
  const params = Object.fromEntries(Object.entries({ ...filters, search }).filter(([, value]) => value))
  const { open, data, error, retry } = useSubscriptions(signal => list(params, signal), params)
  function field(key, label) {
    return { value: filters[key], 'aria-label': label, onChange: e => set({ ...filters, [key]: e.target.value }) }
  }
  return <>
    <Heading title="Subscriptions" subtitle="Manage your recurring expenses." add={() => open()} />
    <section className="card">
      <div className="mb-5 grid grid-cols-2 items-center gap-3 xl:grid-cols-[2fr_repeat(4,1fr)_auto]">
        <div className="relative col-span-2 xl:col-span-1">
          <Search className="absolute top-3 left-3 text-slate-400" size={18} />
          <input type="search" className="pl-10" placeholder="Search subscriptions" maxLength={100} {...field('search','Search subscriptions')}/>
        </div>
        <select {...field('category','Category')}><option value="">All categories</option>
          {categories.map(c => <option key={c}>{c}</option>)}</select>
        <select {...field('billingCycle','Billing cycle')}><option value="">All cycles</option>
          <option value="monthly">Monthly</option><option value="annual">Yearly</option></select>
        <select {...field('isActive','Status')}><option value="">All statuses</option>
          <option value="true">Active</option><option value="false">Inactive</option></select>
        <select {...field('sort','Sort by')}>
          <option value="createdAt:desc">Newest first</option><option value="name:asc">Name A–Z</option>
          <option value="amount:desc">Highest cost</option><option value="amount:asc">Lowest cost</option>
          <option value="nextRenewalDate:asc">Renewal date</option>
        </select>
        <button className="link py-2" onClick={() => set(initial)}>Reset</button>
      </div>
      {error ? <Failure message={error} retry={retry}/> : data ? <Rows rows={data} open={open}/> : <Loading />}
    </section>
  </>
}
