import { Link } from 'react-router-dom'
import Logo from '../components/Logo'
import { useAuth } from '../context/AuthContext'
import { usePageMeta } from '../lib/seo'

const APPS = [
  {
    name: 'ERP',
    description: 'Operación, ventas, inventario y reportes.',
    href: 'https://erp.maxansistemas.com',
  },
  {
    name: 'Tienda',
    description: 'Catálogo, cotizaciones y pedidos.',
    href: 'https://tienda.maxansistemas.com',
  },
  {
    name: 'Sitio corporativo',
    description: 'Servicios, agenda y contacto.',
    href: 'https://maxansistemas.com',
  },
]

export default function Home() {
  const { user, loading, logout } = useAuth()

  usePageMeta({
    title: 'Maxan Sistemas — Acceso a tus cuentas',
    description:
      'Inicia sesión o crea tu cuenta para acceder al ERP, la tienda y los servicios de Maxan Sistemas.',
    path: '/',
  })

  const iniciales = `${user?.nombres?.[0] ?? ''}${user?.apellidos?.[0] ?? ''}`.toUpperCase() || 'M'

  return (
    <div className="min-h-screen bg-maxan-bg">
      <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-8 sm:px-6">
        <header className="flex items-center justify-between gap-4">
          <Link
            to="/"
            aria-label="Maxan Auth, inicio"
            className="inline-flex min-h-11 items-center rounded-maxan-sm"
          >
            <Logo className="h-9 w-auto" />
          </Link>
          <a
            href="https://maxansistemas.com/"
            className="inline-flex min-h-11 items-center text-sm font-medium text-maxan-text-secondary hover:text-maxan-navy hover:underline"
          >
            maxansistemas.com
          </a>
        </header>

        <div className="flex flex-1 items-center justify-center py-10">
          {loading ? (
            <div className="card w-full max-w-md p-8 text-center shadow-maxan-md">
              <Logo className="mx-auto h-10 w-auto" />
              <p role="status" className="mt-6 text-maxan-text-secondary">
                Verificando sesión…
              </p>
            </div>
          ) : user ? (
            <div className="w-full max-w-3xl">
              <div className="card p-8 shadow-maxan-md sm:p-10">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-maxan-primary-soft text-xl font-bold text-maxan-navy">
                    {iniciales}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-maxan-primary">Sesión activa</p>
                    <h1 className="mt-1 text-2xl font-bold tracking-tight text-maxan-navy">
                      Hola, {user.nombres}
                    </h1>
                    <p className="text-sm text-maxan-text-secondary">{user.email}</p>
                  </div>
                </div>

                {user.roles.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {user.roles.map((rol) => (
                      <span key={rol} className="badge badge-brand">
                        {rol}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <a href="https://erp.maxansistemas.com" className="btn btn-primary">
                    Ir al ERP
                  </a>
                  <a href="https://tienda.maxansistemas.com" className="btn btn-secondary">
                    Ir a la tienda
                  </a>
                  <a href="https://maxansistemas.com" className="btn btn-secondary">
                    Sitio corporativo
                  </a>
                  <Link to="/change-password" className="btn btn-secondary">
                    Cambiar contraseña
                  </Link>
                  <button type="button" onClick={() => void logout()} className="btn btn-ghost">
                    Cerrar sesión
                  </button>
                </div>

                <p className="mt-6 text-sm text-maxan-text-secondary">
                  El cierre de sesión aplica a todas las aplicaciones del ecosistema Maxan.
                </p>
              </div>

              <div className="card mt-6 p-6 shadow-maxan-sm">
                <h2 className="text-lg font-semibold text-maxan-navy">Tus aplicaciones</h2>
                <ul className="mt-4 space-y-2">
                  {APPS.map((app) => (
                    <li key={app.name}>
                      <a
                        href={app.href}
                        className="flex min-h-11 flex-col justify-center rounded-maxan-md border border-maxan-border px-4 py-2 transition-colors hover:border-maxan-primary hover:bg-maxan-primary-soft sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="font-medium text-maxan-text">{app.name}</span>
                        <span className="text-sm text-maxan-text-secondary">{app.description}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="card w-full max-w-lg p-8 shadow-maxan-md sm:p-10">
              <Logo className="h-10 w-auto" />
              <h1 className="mt-6 text-3xl font-bold tracking-tight text-maxan-navy">
                Un acceso para todo Maxan
              </h1>
              <p className="mt-3 text-maxan-text-secondary">
                Usa la misma cuenta para el ERP, la tienda y los servicios de Maxan Sistemas.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-2">
                <Link to="/login" className="btn btn-primary">
                  Iniciar sesión
                </Link>
                <Link to="/register" className="btn btn-secondary">
                  Crear cuenta
                </Link>
              </div>

              <div className="mt-8 border-t border-maxan-border pt-6">
                <h2 className="text-sm font-semibold text-maxan-navy">Ir a una aplicación</h2>
                <ul className="mt-3 space-y-2">
                  {APPS.map((app) => (
                    <li key={app.name}>
                      <a
                        href={app.href}
                        className="flex min-h-11 flex-col justify-center rounded-maxan-md border border-maxan-border px-4 py-2 transition-colors hover:border-maxan-primary hover:bg-maxan-primary-soft sm:flex-row sm:items-center sm:justify-between"
                      >
                        <span className="font-medium text-maxan-text">{app.name}</span>
                        <span className="text-sm text-maxan-text-secondary">{app.description}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <footer className="pb-2 text-center text-xs text-maxan-text-muted">
          Maxan Sistemas · Soporte, software y automatización para PYMES colombianas
        </footer>
      </div>
    </div>
  )
}
