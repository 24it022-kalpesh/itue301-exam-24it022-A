import { createContext, useContext, useMemo, useState } from 'react'

const AuthContext = createContext(null)
const API_BASE_URL = `${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/v1`

const readStoredAuth = () => {
  try {
    const storedAuth = window.localStorage.getItem('swiftparcel-auth')
    return storedAuth ? JSON.parse(storedAuth) : { customer: null, token: null, role: null }
  } catch {
    return { customer: null, token: null, role: null }
  }
}

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readStoredAuth)

  const login = async (email, password) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
    const result = await response.json()

    if (!response.ok || !result.success || !result.token || !result.data) {
      throw new Error(result.message || 'Unable to sign in. Please try again.')
    }

    const nextAuth = {
      customer: result.data,
      token: result.token,
      role: result.data.role,
    }
    window.localStorage.setItem('swiftparcel-auth', JSON.stringify(nextAuth))
    setAuth(nextAuth)
    return nextAuth
  }

  const logout = () => {
    window.localStorage.removeItem('swiftparcel-auth')
    setAuth({ customer: null, token: null, role: null })
  }

  const value = useMemo(() => ({ ...auth, login, logout }), [auth])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
