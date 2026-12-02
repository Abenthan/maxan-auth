import { Link } from 'react-router-dom'
import { usePageMeta } from '../lib/seo'

export default function NoEncontrada() {
  usePageMeta({
    title: 'Página no encontrada — Maxan Sistemas',
    description: 'La página solicitada no existe en Maxan Auth.',
    path: null,
    robots: 'noindex, nofollow',
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-maxan-bg px-4 py-12">
      <div className="card w-full max-w-lg p-8 text-center shadow-maxan-md sm:p-10">
        <p className="text-sm font-semibold text-maxan-primary">Error 404</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-maxan-navy">
          No encontramos esta página
        </h1>
        <p className="mt-3 text-maxan-text-secondary">
          El enlace puede estar incompleto o la página cambió de lugar. Puedes volver al acceso
          principal.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link to="/" className="btn btn-primary">
            Volver al inicio
          </Link>
          <a href="https://maxansistemas.com/" className="btn btn-secondary">
            Sitio corporativo
          </a>
        </div>
      </div>
    </div>
  )
}
