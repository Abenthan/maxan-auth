import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import Logo from '../components/Logo'
import PasswordField from '../components/PasswordField'
import PasswordRequirements, { PASSWORD_MIN_LENGTH } from '../components/PasswordRequirements'
import { resetPassword, errorMessage } from '../lib/api'
import { authLink, readAuthContext } from '../lib/redirect'
import { usePageMeta } from '../lib/seo'

export default function ResetPassword() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { app, redirect } = readAuthContext(searchParams)
  const token = useMemo(
    () => new URLSearchParams(location.hash.replace(/^#/, '')).get('token') ?? '',
    [location.hash]
  )
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  const errorId = 'reset-error'
  const requirementsId = 'password-requirements'
  const passwordDescribedBy = `${requirementsId}${error ? ` ${errorId}` : ''}`

  usePageMeta({
    title: 'Nueva contraseña — Maxan Sistemas',
    description: 'Crea una nueva contraseña para tu cuenta de Maxan Sistemas.',
    path: null,
    robots: 'noindex, nofollow',
  })

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')

    if (password !== passwordConfirm) {
      setError('Las contraseñas no coinciden. Revisa la confirmación.')
      confirmRef.current?.focus()
      return
    }

    setSubmitting(true)
    try {
      await resetPassword({ token, password, password_confirm: passwordConfirm })
      navigate(authLink('/login', { app, redirect }, { reset: '1' }), { replace: true })
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const shell = (children: ReactNode) => (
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
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-maxan-navy">Nueva contraseña</h1>
          {children}
        </div>
      </div>
    </div>
  )

  if (!token) {
    return shell(
      <>
        <p
          role="alert"
          className="mt-6 rounded-maxan-md border border-maxan-danger bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-danger"
        >
          El enlace de recuperación no es válido o está incompleto. Solicita uno nuevo.
        </p>
        <Link to={authLink('/forgot-password', { app, redirect })} className="btn btn-primary mt-6 w-full">
          Solicitar nuevo enlace
        </Link>
      </>
    )
  }

  return shell(
    <>
      <p className="mt-2 text-sm text-maxan-text-secondary">Elige una contraseña nueva para tu cuenta.</p>
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <PasswordField
            id="password"
            name="password"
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
          id="password-confirm"
          name="password_confirm"
          label="Confirmar contraseña"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          value={passwordConfirm}
          onChange={setPasswordConfirm}
          invalid={Boolean(error)}
          describedBy={error ? errorId : undefined}
          inputRef={confirmRef}
        />
        {error && (
          <div className="space-y-3">
            <p
              id={errorId}
              ref={errorRef}
              role="alert"
              tabIndex={-1}
              className="rounded-maxan-md border border-maxan-danger bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-danger focus:outline-none focus:ring-2 focus:ring-maxan-danger"
            >
              {error}
            </p>
            <Link
              to={authLink('/forgot-password', { app, redirect })}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-maxan-primary hover:underline"
            >
              ¿El enlace venció? Solicitar uno nuevo
            </Link>
          </div>
        )}
        <button type="submit" disabled={submitting} className="btn btn-primary w-full">
          {submitting ? 'Guardando…' : 'Guardar contraseña'}
        </button>
      </form>
    </>
  )
}
