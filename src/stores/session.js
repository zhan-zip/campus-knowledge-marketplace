import { reactive } from 'vue'
import { clearToken, endpoints, getToken, registerUnauthorized, saveToken } from '../lib/api.js'
const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback))
  } catch {
    return fallback
  }
}
export const session = reactive({
  user: null,
  ready: false,
  authOpen: false,
  authMode: 'login',
  authReason: '登录知遇',
  toast: '',
  busy: false,
  favorites: new Set(read('zhiyu-local-favorites', [])),
  productCache: [],
})
let toastTimer
export function notify(message) {
  session.toast = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    session.toast = ''
  }, 1900)
}
export function resetSession() {
  clearToken()
  session.user = null
  session.favorites = new Set(read('zhiyu-local-favorites', []))
}
async function setUser(user) {
  if (!user) {
    resetSession()
    return
  }
  session.user = user
  session.favorites = new Set()
  try {
    const { ids } = await endpoints.favorites()
    if (session.user?.id === user.id) session.favorites = new Set(ids)
  } catch (e) {
    notify(e.message)
  }
}
export async function restoreSession() {
  try {
    if (getToken()) await setUser((await endpoints.me()).user)
  } catch (e) {
    notify(e.message)
  } finally {
    session.ready = true
  }
}
export async function authenticate(values, isSignup) {
  const r = isSignup ? await endpoints.signUp(values) : await endpoints.signIn(values.email, values.password)
  await saveToken(r.token)
  await setUser(r.user)
  session.authOpen = false
  notify(isSignup ? '欢迎来到知遇' : '欢迎回来，' + r.user.name)
}
registerUnauthorized(() => {
  resetSession()
  notify('登录状态已过期，请重新登录')
})
