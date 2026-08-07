import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Home() {
  const { user, loading, logout } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Verificando sesión…
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-md text-center">
          <h1 className="text-2xl font-bold text-slate-900">Maxan Sistemas</h1>
          <p className="mt-2 text-sm text-slate-500">
            Inicia sesión para acceder a los servicios de Maxan.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to="/login"
              className="rounded-lg bg-brand-600 hover:bg-brand-700 text-white font-medium py-2 text-sm transition-colors"
            >
              Iniciar sesión
            </Link>
            <Link
              to="/register"
              className="rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium py-2 text-sm transition-colors"
            >
              Crear cuenta
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const iniciales = `${user.nombres?.[0] ?? ''}${user.apellidos?.[0] ?? ''}`.toUpperCase() || 'U'

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full bg-brand-600 text-white flex items-center justify-center font-semibold text-lg">
              {iniciales}
            </div>
            <div>
              <p className="font-semibold text-slate-900">
                {user.nombres} {user.apellidos}
              </p>
              <p className="text-sm text-slate-500">{user.email}</p>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {user.roles.map((r) => (
              <span
                key={r}
                className="rounded-full bg-brand-50 text-brand-700 text-xs font-medium px-3 py-1"
              >
                {r}
              </span>
            ))}
          </div>
          <button
            type="button"
            onClick={logout}
            className="mt-6 w-full rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-medium py-2 text-sm transition-colors"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  )
}
