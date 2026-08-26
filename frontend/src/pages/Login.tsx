import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'

export default function Login() {
  const { login, user, token, loading } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get('redirect')
  const app = searchParams.get('app')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const registered = searchParams.get('registered') === '1'

  useEffect(() => {
    if (!loading && user && token) {
      if (redirect) {
        const sep = redirect.includes('?') ? '&' : '?'
        window.location.href = `${redirect}${sep}token=${token}`
      } else navigate('/')
    }
  }, [loading, user, token, redirect, navigate])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { token: loginToken } = await login(username.trim(), password)
      if (redirect) {
        const sep = redirect.includes('?') ? '&' : '?'
        window.location.href = `${redirect}${sep}token=${loginToken}`
      } else navigate('/')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-brand-100 via-slate-50 to-brand-50 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Maxan Sistemas</h1>
          <p className="text-sm text-slate-500 mt-1">
            {app ? `Acceso para ${app}` : 'Inicia sesión en tu cuenta'}
          </p>
        </div>
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          {registered && (
            <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-700">
              Registro exitoso. Ya puedes iniciar sesión.
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-1">
                Usuario o correo
              </label>
              <input
                id="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
                Contraseña
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-brand-600 hover:bg-brand-700 disabled:opacity-50 text-white font-medium py-2 text-sm transition-colors"
            >
              {submitting ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-slate-500">
            ¿No tienes cuenta?{' '}
            <Link to="/register" className="text-brand-600 hover:underline font-medium">
              Créate una cuenta
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
