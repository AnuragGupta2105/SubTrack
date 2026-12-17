import { Navigate, Route, Routes } from 'react-router-dom'
import { lazy, Suspense } from 'react'
import Account from './pages/Account'
import Subscriptions from './pages/Subscriptions'
import Renewals from './pages/Renewals'
import Profile from './pages/Profile'
import ProtectedRoute from './routes/ProtectedRoute'
import { Loading } from './components/Common'

const Dashboard = lazy(() => import('./pages/Dashboard'))

export default function App() {
  return <Suspense fallback={<Loading />}>
    <Routes>
      <Route path="/login" element={<Account key="login" />} />
      <Route path="/register" element={<Account key="register" register />} />
      <Route element={<ProtectedRoute />}>
        <Route index element={<Dashboard />} />
        <Route path="subscriptions" element={<Subscriptions />} />
        <Route path="renewals" element={<Renewals />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </Suspense>
}
