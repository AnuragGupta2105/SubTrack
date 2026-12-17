import { Layers, PackageOpen, Plus } from 'lucide-react'

export function Brand() {
  return <div className="flex items-center gap-3 text-2xl font-bold tracking-tight">
    <span className="grid size-10 place-items-center rounded-xl bg-emerald-400 text-slate-950"><Layers /></span>SubTrack
  </div>
}

export function Loading() {
  return <div role="status" className="space-y-4 p-6 motion-safe:animate-pulse">
    <span className="sr-only">Loading…</span>
    {[1,2,3].map(i => <div key={i} className="h-16 rounded-xl bg-slate-200" />)}
  </div>
}
export function Failure({ message, retry }) {
  return <div role="alert" className="p-8 text-center"><p>{message}</p>
    <button className="link mt-3" onClick={retry}>Try again</button></div>
}
export function Empty({ children }) {
  return <div className="grid justify-items-center gap-3 px-4 py-10 text-center text-slate-500">
    <PackageOpen size={32} aria-hidden="true" />{children}</div>
}
export function Heading({ title, subtitle, add, children }) {
  return <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
    <div><h1>{title}</h1><p className="mt-1 text-slate-600">{subtitle}</p></div>
    {add && <button className="primary" onClick={add}><Plus size={18} />Add subscription</button>}
    {children}
  </header>
}
