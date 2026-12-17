import { Link, Navigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { ArrowRight, CalendarDays, ChartPie, Check, Eye, EyeOff, Wallet } from 'lucide-react'
import useAuth from '../hooks/useAuth'
import { Brand } from '../components/Common'

function Password({ confirm, register }) {
  const [show, toggle] = useState(false)
  const id = confirm ? 'confirm' : 'password'
  return <div><label htmlFor={id}>{confirm ? 'Confirm password' : 'Password'}</label>
    <div className="relative"><input id={id} name={id} required minLength={6}
      type={show ? 'text' : 'password'} className="pr-12" placeholder={register ? 'At least 6 characters' : 'Enter your password'}
      autoComplete={register ? 'new-password' : 'current-password'} />
      <button type="button" className="absolute inset-y-0 right-0 px-3 text-slate-500"
        aria-label={(show ? 'Hide ' : 'Show ') + id} onClick={() => toggle(!show)}>
        {show ? <EyeOff size={19} /> : <Eye size={19} />}
      </button>
    </div>
  </div>
}

export default function Account({ register = false }) {
  const { user, signIn } = useAuth()
  const { state } = useLocation()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (user) return <Navigate replace to={state?.from || '/'} />

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = form.get('email').trim()
    const password = form.get('password')
    const name = form.get('name')?.trim()
    if (register && !name) return setError('Enter your name.')
    if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return setError('Enter a valid email address.')
    if (!password.trim() || new TextEncoder().encode(password).length > 72)
      return setError('Use a non-blank password up to 72 bytes.')
    if (register && password !== form.get('confirm')) return setError('Passwords do not match.')
    setBusy(true)
    setError('')
    try { await signIn(register, register ? { name, email, password } : { email, password }) }
    catch (e) { setError(e.message) }
    finally { setBusy(false) }
  }

  return <main className="grid min-h-dvh lg:grid-cols-2">
    <section className="hero flex flex-col justify-between p-6 text-white lg:p-14">
      <Brand />
      <div className="mx-auto hidden w-full max-w-md lg:block">
        <div className="orbit" aria-hidden="true">
          <span><Check size={48}/></span><i><ChartPie /></i><i><CalendarDays /></i><i><Wallet /></i>
        </div>
        <h2 className="mt-10 text-5xl leading-tight tracking-tight">Take control of your <span className="text-emerald-300">subscriptions.</span></h2>
        <p className="mt-4 text-lg text-slate-300">See what you spend and what renews next, all in one place.</p>
      </div>
      <div />
    </section>
    <section className="grid place-items-center bg-white px-6 py-10">
      <form key={String(register)} className="w-full max-w-sm space-y-5" onSubmit={submit}>
        <div className="mb-8"><h1>{register ? 'Create your account' : 'Welcome back'}</h1>
          <p className="mt-2 text-slate-600">{register ? 'Start tracking your subscriptions.' : 'Sign in to your SubTrack account.'}</p></div>
        {register && <label>Name<input name="name" autoComplete="name" placeholder="Your full name" required /></label>}
        <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" required /></label>
        <Password register={register} />
        {register && <Password register confirm />}
        {error && <p role="alert">{error}</p>}
        <button className="primary w-full" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<ArrowRight size={17}/></button>
        <p className="text-center text-slate-600">{register ? 'Already have an account?' : 'New to SubTrack?'}{' '}
          <Link className="link" state={state} to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create account'}</Link></p>
      </form>
    </section>
  </main>
}
