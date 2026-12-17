import { Navigate, useLocation } from 'react-router-dom'
import useAuth from '../hooks/useAuth'
import Layout from '../components/Layout'

export default function ProtectedRoute() {
  const { user } = useAuth()
  const { pathname } = useLocation()
  return user ? <Layout key={user.id} /> : <Navigate replace to="/login" state={{ from: pathname }} />
}
