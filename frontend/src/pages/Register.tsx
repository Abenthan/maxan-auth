import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Logo from '../components/Logo'
import PasswordField from '../components/PasswordField'
import PasswordRequirements, { PASSWORD_MIN_LENGTH } from '../components/PasswordRequirements'
import { register, errorMessage } from '../lib/api'
import { authLink, readAuthContext } from '../lib/redirect'
import { usePageMeta } from '../lib/seo'

export default function Register() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { app, redirect } = readAuthContext(searchParams)
  const [nombres, setNombres] = useState('')
  const [apellidos, setApellidos] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [acceptsData, setAcceptsData] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)
  const errorId = 'register-error'
  const requirementsId = 'password-requirements'
  const passwordDescribedBy = `${requirementsId}${error ? ` ${errorId}` : ''}`

  usePageMeta({
    title: 'Crear cuenta — Maxan Sistemas',
    description: 'Crea tu cuenta de cliente para acceder al ERP, la tienda y los servicios de Maxan.',
    path: '/register',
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
    if (!acceptsData) {
      setError('Debes autorizar el tratamiento de tus datos personales para crear la cuenta.')
      return
    }

    setSubmitting(true)
    try {
      await register({
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        email: email.trim().toLowerCase(),
        password,
        password_confirm: passwordConfirm,
        acepta_datos: acceptsData,
      })
      navigate(authLink('/login', { app, redirect }, { registered: '1' }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSubmitting(false)
    }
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
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-maxan-navy">Crear cuenta</h1>
          <p className="mt-2 text-sm text-maxan-text-secondary">
            Una cuenta para el ERP, la tienda y los servicios de Maxan.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="nombres" className="field-label">
                  Nombres
                </label>
                <input
                  id="nombres"
                  name="nombres"
                  type="text"
                  autoComplete="given-name"
                  required
                  value={nombres}
                  onChange={(e) => setNombres(e.target.value)}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? errorId : undefined}
                  className="field-input"
                />
              </div>
              <div>
                <label htmlFor="apellidos" className="field-label">
                  Apellidos
                </label>
                <input
                  id="apellidos"
                  name="apellidos"
                  type="text"
                  autoComplete="family-name"
                  required
                  value={apellidos}
                  onChange={(e) => setApellidos(e.target.value)}
                  aria-invalid={Boolean(error) || undefined}
                  aria-describedby={error ? errorId : undefined}
                  className="field-input"
                />
              </div>
            </div>
            <div>
              <label htmlFor="email" className="field-label">
                Correo electrónico
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(error) || undefined}
                aria-describedby={error ? errorId : undefined}
                className="field-input"
              />
            </div>
            <div>
              <PasswordField
                id="password"
                name="password"
                label="Contraseña"
                autoComplete="new-password"
                minLength={PASSWORD_MIN_LENGTH}
                value={password}
                onChange={setPassword}
                invalid={Boolean(error)}
                describedBy={passwordDescribedBy}
              />
              <PasswordRequirements id={requirementsId} password={password} confirmation={passwordConfirm} />
            </div>
            <div>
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
            </div>
            <div className="flex items-start gap-3">
              <input
                id="acepta-datos"
                name="acepta_datos"
                type="checkbox"
                required
                checked={acceptsData}
                onChange={(e) => setAcceptsData(e.target.checked)}
                aria-invalid={Boolean(error && !acceptsData) || undefined}
                aria-describedby="acepta-datos-detalle"
                className="mt-1 h-5 w-5 shrink-0 rounded border-maxan-border-control accent-maxan-primary"
              />
              <label htmlFor="acepta-datos" className="text-sm text-maxan-text-secondary">
                Autorizo a Maxan Sistemas a tratar mis datos personales para crear y administrar mi cuenta.
              </label>
            </div>
            <p id="acepta-datos-detalle" className="field-hint -mt-3">
              Para ejercer tus derechos escribe a{' '}
              <a href="mailto:hola@maxansistemas.com" className="font-semibold text-maxan-primary underline">
                hola@maxansistemas.com
              </a>
              .
            </p>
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
              {submitting ? 'Creando cuenta…' : 'Crear cuenta'}
            </button>
          </form>

          <div className="mt-6 border-t border-maxan-border pt-6">
            <p className="text-center text-sm text-maxan-text-secondary">¿Ya tienes cuenta?</p>
            <Link to={authLink('/login', { app, redirect })} className="btn btn-secondary mt-3 w-full">
              Iniciar sesión
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
