import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import toast from 'react-hot-toast'
import { remove, save } from '../api/subscriptions'
import { categories } from '../utils/format'

export default function Editor({ row, deleting, close, saved }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const action = deleting ? 'Delete' : row._id ? 'Edit' : 'Add'
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = form.get('name')?.trim()
    if (!deleting && !name) return setError('Enter a subscription name.')
    setBusy(true)
    setError('')
    try {
      if (deleting) await remove(row._id)
      else await save(row._id, {
        name, category: form.get('category'), amount: Number(form.get('amount')),
        billingCycle: form.get('billingCycle'),
        nextRenewalDate: form.get('nextRenewalDate') === row.nextRenewalDate?.slice(0, 10)
          ? row.nextRenewalDate : form.get('nextRenewalDate'),
        isActive: form.has('isActive'), notes: form.get('notes').trim()
      })
      toast.success(deleting ? 'Subscription deleted' : 'Subscription saved')
      saved()
      close()
    } catch (e) { setError(e.message); setBusy(false) }
  }
  return <dialog ref={ref} aria-labelledby="editor-title" onCancel={event => {
    event.preventDefault()
    if (!busy) close()
  }}>
    <form className="space-y-5" onSubmit={submit}>
      <div className="flex items-center justify-between">
        <h2 id="editor-title">{action} subscription</h2>
        <button type="button" aria-label="Close" className="icon" disabled={busy} onClick={close}><X size={19}/></button>
      </div>
      {deleting ? <p>Delete <strong>{row.name}</strong>? This cannot be undone.</p> : <>
        <label>Subscription name<input required name="name" defaultValue={row.name} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label>Category<select name="category" defaultValue={row.category}>
            {categories.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>Amount (₹)<input type="number" name="amount" required min="0" max="1000000000000"
            step="0.01" defaultValue={row.amount} /></label>
          <label>Billing cycle<select name="billingCycle" defaultValue={row.billingCycle}>
            <option value="monthly">Monthly</option><option value="annual">Yearly</option></select></label>
          <label>Next renewal (UTC)<input required name="nextRenewalDate" type="date"
            defaultValue={row.nextRenewalDate?.slice(0,10)} /></label>
        </div>
        <label>Notes (optional)<textarea rows={2} name="notes" defaultValue={row.notes} /></label>
        <label className="flex items-center gap-2"><input type="checkbox" name="isActive" defaultChecked={row.isActive ?? true}/>Active</label>
      </>}
      {error && <p role="alert">{error}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" className="secondary" disabled={busy} onClick={close}>Cancel</button>
        <button className={deleting ? 'danger' : 'primary'} disabled={busy}>{busy ? 'Please wait…' : deleting ? 'Delete' : 'Save subscription'}</button>
      </div>
    </form>
  </dialog>
}
