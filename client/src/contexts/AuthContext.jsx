import { createContext, useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { authApi, session } from '../api/http'
import { Failure, Loading } from '../components/Common'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(session.read()))
  const [error, setError] = useState('')
  function logout() {
    session.clear()
    setUser(null)
    setError('')
  }
  async function restore() {
    if (!session.read()) return
    setLoading(true)
    setError('')
    try {
      const result = await authApi.me()
      setUser(result.user)
    } catch (e) {
      if (session.read()) setError(e.message)
    } finally { setLoading(false) }
  }
  useEffect(() => {
    const expire = () => {
      logout()
      toast.error('Session expired. Sign in again.')
    }
    window.addEventListener('session-expired', expire)
    restore()
    return () => window.removeEventListener('session-expired', expire)
  }, [])
  async function signIn(register, fields) {
    const result = await authApi.signIn(register, fields)
    if (!result.token || !result.user?.id) throw new Error('Invalid authentication response')
    session.save(result.token)
    setUser(result.user)
  }
  if (loading) return <Loading />
  if (error) return <div className="p-8 text-center"><Failure message={error} retry={restore} />
    <button className="link" onClick={logout}>Return to sign in</button></div>
  return <AuthContext.Provider value={{ user, signIn, logout }}>{children}</AuthContext.Provider>
}
