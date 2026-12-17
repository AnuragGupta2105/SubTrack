import http from './http.js'

const path = '/subscriptions'
export const list = (params, signal) => http.get(path, { params, signal })
export const upcoming = (days, signal) => http.get(path + '/upcoming', { params: { days }, signal })
export const save = (id, body) => id ? http.put(path + '/' + id, body) : http.post(path, body)
export const remove = id => http.delete(path + '/' + id)

export async function dashboard(signal) {
  const [stats, rows, renewals] = await Promise.all([
    http.get(path + '/stats', { signal }), list({ sort: 'createdAt:desc' }, signal), upcoming(30, signal)
  ])
  return { stats, rows, renewals }
}
