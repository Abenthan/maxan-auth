import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Logo from '../components/Logo'
import { forgotPassword, errorMessage } from '../lib/api'
import { authLink, readAuthContext } from '../lib/redirect'
import { usePageMeta } from '../lib/seo'

export default function ForgotPassword() {
  const [searchParams] = useSearchParams()
  const { app, redirect } = readAuthContext(searchParams)
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const errorRef = useRef<HTMLParagraphElement>(null)
  const errorId = 'forgot-error'

  usePageMeta({
    title: 'Recuperar contraseña — Maxan Sistemas',
    description: 'Solicita un enlace para restablecer tu contraseña de Maxan Sistemas.',
    path: '/forgot-password',
    robots: 'noindex, nofollow',
  })

  useEffect(() => {
    if (error) errorRef.current?.focus()
  }, [error])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const { message } = await forgotPassword({
        email: email.trim().toLowerCase(),
        app,
        redirect,
      })
      setSent(message)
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
          <h1 className="mt-6 text-2xl font-bold tracking-tight text-maxan-navy">Recuperar contraseña</h1>

          {sent ? (
            <>
              <div
                role="status"
                className="mt-6 rounded-maxan-md border border-maxan-success bg-maxan-surface px-4 py-3 text-sm font-medium text-maxan-success"
              >
                {sent}
              </div>
              <p className="mt-4 text-sm text-maxan-text-secondary">
                Revisa tu bandeja de entrada y la carpeta de spam. El enlace vence en 30 minutos.
              </p>
              <Link to={authLink('/login', { app, redirect })} className="btn btn-secondary mt-6 w-full">
                Volver a iniciar sesión
              </Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm text-maxan-text-secondary">
                Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva contraseña.
              </p>
              <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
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
                  {submitting ? 'Enviando…' : 'Enviar enlace'}
                </button>
              </form>
              <div className="mt-6 border-t border-maxan-border pt-6">
                <Link to={authLink('/login', { app, redirect })} className="btn btn-secondary w-full">
                  Volver a iniciar sesión
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
