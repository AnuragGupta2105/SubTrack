import { useState } from 'react'
import { upcoming } from '../api/subscriptions'
import { useSubscriptions } from '../hooks/useSubscriptions'
import { Heading, Loading, Failure } from '../components/Common'
import { RenewalList } from '../components/Rows'

export default function Renewals() {
  const [days, setDays] = useState(30)
  const { data, error, retry } = useSubscriptions(signal => upcoming(days, signal), days)
  return <>
    <Heading title="Upcoming renewals" subtitle="Active subscriptions by renewal date, in UTC.">
      <select aria-label="Renewal window" className="w-auto" value={days} onChange={e => setDays(Number(e.target.value))}>
        {[0, 7, 30, 90, 365].map(n => <option key={n} value={n}>{n ? 'Next ' + n + ' days' : 'Today'}</option>)}
      </select>
    </Heading>
    <section className="card">{error ? <Failure message={error} retry={retry}/> :
      data ? <RenewalList rows={data}/> : <Loading />}</section>
  </>
}
