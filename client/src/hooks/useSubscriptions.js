import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'

export function useDebounce(value) {
  const [result, set] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => set(value), 250)
    return () => clearTimeout(timer)
  }, [value])
  return result
}

// Every query input is serialized into the key. Cancel stale requests on navigation or filter changes.
export function useSubscriptions(load, query) {
  const { revision, open } = useOutletContext()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState({})
  const key = JSON.stringify([query, revision, attempt])
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    load(signal).then(data => {
      if (!signal.aborted) setResult({ key, data })
    }).catch(e => {
      if (!signal.aborted) setResult({ key, error: e.message })
    })
    return () => controller.abort()
  }, [key])
  return { ...(result.key === key ? result : {}), retry: () => setAttempt(n => n + 1), open }
}
