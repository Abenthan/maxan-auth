import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Logo from '../components/Logo'
import PasswordField from '../components/PasswordField'
import { useAuth } from '../context/AuthContext'
import { errorMessage } from '../lib/api'
import { appDestino, puedeIrA } from '../lib/apps'
import { authLink, readAuthContext, redirectWithToken } from '../lib/redirect'
import { usePageMeta } from '../lib/seo'

export default function Login() {
  const { login, logout, user, token, loading } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { app, redirect } = readAuthContext(searchParams)
  const destino = appDestino(app, redirect)
  // Con sesión pero sin acceso a la app de destino: no se redirige (la app lo
  // rechazaría y volvería aquí, en bucle); se muestra un aviso.
  const sinAcceso = Boolean(user && redirect && !puedeIrA(user, app, redirect))
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const registered = searchParams.get('registered') === '1'
  const passwordReset = searchParams.get('reset') === '1'
  const passwordChanged = searchParams.get('changed') === '1'
  const errorId = 'login-error'

  usePageMeta({
    title: 'Iniciar sesión — Maxan Sistemas',
    description: 'Accede con tu cuenta de Maxan Sistemas al ERP, la tienda y los servicios.',
    path: '/login',
  })

  useEffect(() => {
    if (!loading && user && token && !sinAcceso) {
      if (redirect) window.location.assign(redirectWithToken(redirect, token))
      else navigate('/')
    }
  }, [loading, user, token, redirect, navigate, sinAcceso])

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { token: loginToken, user: loginUser } = await login(username.trim(), password)
      // Sin acceso al destino: el aviso se muestra solo (sinAcceso se deriva del usuario).
      if (redirect && !puedeIrA(loginUser, app, redirect)) return
      if (redirect) window.location.assign(redirectWithToken(redirect, loginToken))
      else navigate('/')
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (sinAcceso && user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-maxan-primary-soft via-maxan-bg to-maxan-bg px-4 py-12">
        <div className="w-full max-w-md">
          <div className="card p-8 shadow-maxan-md sm:p-10">
            <Link
              to="/"
              aria-label="Maxan Sistemas, inicio"
              className="inline-flex min-h-11 items-center rounded-maxan-sm"
            >
              <Logo className="h-10 w-auto" />
            </Link>
            <h1 className="mt-6 text-2xl font-bold tracking-tight text-maxan-navy">
              Sin acceso {destino ? `a ${destino.nombre}` : 'a esta aplicación'}
            </h1>
            <p role="status" className="mt-3 text-sm text-maxan-text-secondary">
              Iniciaste sesión como <strong className="text-maxan-text">{user.email}</strong>, pero esta cuenta no tiene
              acceso {destino ? `a ${destino.nombre}` : 'a esa aplicación'}. Si crees que es un error, escríbenos.
            </p>
            <div className="mt-8 grid gap-3">
              <Link to="/" className="btn btn-primary w-full">
                Ver mis aplicaciones
              </Link>
              <button type="button" onClick={() => void logout()} className="btn btn-secondary w-full">
                Entrar con otra cuenta
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-maxan-primary-soft via-maxan-bg to-maxan-bg px-4 py-12">
      <div className="w-full max-w-md">
        <div className="card p-8 shadow-maxan-md sm:p-10">
          <Link
            to="/"
            aria-label="Maxan Sistemas, inicio"
            className="inline-flex min-h-11 items-center rounded-maxan-sm"
          >
            <Logo className="h-10 w-auto" />
          </Link>
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-maxan-navy">Iniciar sesión</h1>
          <p className="mt-2 text-sm text-maxan-text-secondary">
            {destino ? `Acceso a ${destino.nombre}` : app ? `Acceso para ${app}` : 'Entra con tu cuenta de Maxan Sistemas'}
          </p>

          {registered && (
            <div
              role="status"
              className="mt-6 rounded-maxan-md border border-maxan-success bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-success"
            >
              Registro exitoso. Ya puedes iniciar sesión.
            </div>
          )}
          {passwordReset && (
            <div
              role="status"
              className="mt-6 rounded-maxan-md border border-maxan-success bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-success"
            >
              Contraseña actualizada. Inicia sesión con tu nueva contraseña.
            </div>
          )}
          {passwordChanged && (
            <div
              role="status"
              className="mt-6 rounded-maxan-md border border-maxan-success bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-success"
            >
              Contraseña cambiada. Por seguridad, inicia sesión de nuevo.
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="username" className="field-label">
                Usuario o correo
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? errorId : undefined}
                className="field-input"
              />
            </div>
            <PasswordField
              id="password"
              name="password"
              label="Contraseña"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              invalid={Boolean(error)}
              describedBy={error ? errorId : undefined}
            />
            <div className="-mt-3 text-right">
              <Link
                to={authLink('/forgot-password', { app, redirect })}
                className="inline-flex min-h-11 items-center text-sm font-semibold text-maxan-primary hover:underline"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            </div>
            {error && (
              <p
                id={errorId}
                ref={errorRef}
                role="alert"
                tabIndex={-1}
                className="rounded-maxan-md border border-maxan-danger bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-danger focus:outline-none focus:ring-2 focus:ring-maxan-danger"
              >
                {error}
              </p>
            )}
            <button type="submit" disabled={submitting} className="btn btn-primary w-full">
              {submitting ? 'Ingresando…' : 'Iniciar sesión'}
            </button>
          </form>

          <div className="mt-6 border-t border-maxan-border pt-6">
            <p className="text-center text-sm text-maxan-text-secondary">¿No tienes cuenta?</p>
            <Link to={authLink('/register', { app, redirect })} className="btn btn-secondary mt-3 w-full">
              Crear cuenta
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
