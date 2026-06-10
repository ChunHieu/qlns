import axios from 'axios'
import { clearAccessToken, getAccessToken } from './token'
import { normalizeMessage } from './messages'

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8787',
})

api.interceptors.request.use((config) => {
  const token = getAccessToken()
  if (token) {
    config.headers = config.headers ?? {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      clearAccessToken()
    }
    if (err?.response?.data?.message) {
      err.response.data.message = normalizeMessage(err.response.data.message)
    }
    return Promise.reject(err)
  },
)

