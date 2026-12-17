import axios from 'axios'

const key = 'subtrack.jwt'
export const session = {
  read: () => sessionStorage.getItem(key),
  save: token => sessionStorage.setItem(key, token),
  clear: () => sessionStorage.removeItem(key)
}

const http = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 15000
})

http.interceptors.request.use(config => {
  const token = session.read()
  if (token && !config.public) config.headers.Authorization = 'Bearer ' + token
  return config
})
http.interceptors.response.use(response => {
  if (!response.headers['content-type']?.includes('application/json')) {
    throw new Error('Expected JSON. Check VITE_API_URL.')
  }
  return response.data
}, error => {
  const token = session.read()
  if (token && error.response?.status === 401 &&
      error.config?.headers.Authorization === 'Bearer ' + token) {
    session.clear()
    window.dispatchEvent(new Event('session-expired'))
  }
  throw new Error(error.response?.data?.error || 'Unable to reach SubTrack. Please try again.')
})

export const authApi = {
  signIn: (register, data) => http.post(register ? '/auth/register' : '/auth/login', data, { public: true }),
  me: () => http.get('/auth/me')
}
export default http
