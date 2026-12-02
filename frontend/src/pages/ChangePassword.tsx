import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Logo from '../components/Logo'
import PasswordField from '../components/PasswordField'
import PasswordRequirements, { PASSWORD_MIN_LENGTH } from '../components/PasswordRequirements'
import { useAuth } from '../context/AuthContext'
import { changePassword, errorMessage } from '../lib/api'
import { usePageMeta } from '../lib/seo'

export default function ChangePassword() {
  const navigate = useNavigate()
  const { user, token, loading, logout } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  const errorId = 'change-error'
  const requirementsId = 'password-requirements'
  const passwordDescribedBy = `${requirementsId}${error ? ` ${errorId}` : ''}`

  usePageMeta({
    title: 'Cambiar contraseña — Maxan Sistemas',
    description: 'Actualiza la contraseña de tu cuenta de Maxan Sistemas.',
    path: null,
    robots: 'noindex, nofollow',
  })

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (!token) {
      setError('Tu sesión expiró. Inicia sesión para cambiar la contraseña.')
      return
    }
    if (password !== passwordConfirm) {
      setError('Las contraseñas nuevas no coinciden. Revisa la confirmación.')
      confirmRef.current?.focus()
      return
    }

    setSubmitting(true)
    try {
      await changePassword(token, {
        password_actual: currentPassword,
        password_nueva: password,
        password_nueva_confirmacion: passwordConfirm,
      })
      await logout()
      navigate('/login?changed=1', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-maxan-bg px-4">
        <p role="status" className="text-maxan-text-secondary">
          Verificando sesión…
        </p>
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
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-maxan-navy">Cambiar contraseña</h1>

          {!user || !token ? (
            <>
              <p
                role="alert"
                className="mt-6 rounded-maxan-md border border-maxan-danger bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-danger"
              >
                Necesitas iniciar sesión para cambiar tu contraseña.
              </p>
              <Link to="/login" className="btn btn-primary mt-6 w-full">
                Iniciar sesión
              </Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-maxan-text-secondary">
                Al terminar cerraremos tu sesión en este equipo. Vuelve a entrar con la nueva contraseña.
              </p>
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
                <PasswordField
                  id="current-password"
                  name="current_password"
                  label="Contraseña actual"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={setCurrentPassword}
                  invalid={Boolean(error)}
                  describedBy={error ? errorId : undefined}
                />
                <div>
                  <PasswordField
                    id="new-password"
                    name="new_password"
                    label="Nueva contraseña"
                    autoComplete="new-password"
                    minLength={PASSWORD_MIN_LENGTH}
                    value={password}
                    onChange={setPassword}
                    invalid={Boolean(error)}
                    describedBy={passwordDescribedBy}
                  />
                  <PasswordRequirements id={requirementsId} password={password} confirmation={passwordConfirm} />
                </div>
                <PasswordField
                  id="new-password-confirm"
                  name="new_password_confirm"
                  label="Confirmar nueva contraseña"
                  autoComplete="new-password"
                  minLength={PASSWORD_MIN_LENGTH}
                  value={passwordConfirm}
                  onChange={setPasswordConfirm}
                  invalid={Boolean(error)}
                  describedBy={error ? errorId : undefined}
                  inputRef={confirmRef}
                />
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
                  {submitting ? 'Guardando…' : 'Cambiar contraseña'}
                </button>
              </form>
              <div className="mt-6 border-t border-maxan-border pt-6">
                <Link to="/" className="btn btn-secondary w-full">
                  Volver al inicio
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
