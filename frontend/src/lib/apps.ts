import type { User } from './api'

// Aplicaciones del ecosistema y quién puede entrar a cada una.
// Es solo para guiar al usuario (no redirigir a donde lo van a rechazar y
// mostrarle sus aplicaciones); cada aplicación valida el acceso en su backend.

export type AppId = 'erp' | 'soporte' | 'tienda' | 'web'

export interface AppInfo {
  id: AppId
  nombre: string
  descripcion: string
  href: string
  /** Hosts de producción de la app, para reconocerla por el redirect. */
  hosts: string[]
  puedeEntrar: (user: User) => boolean
}

export const APPS: AppInfo[] = [
  {
    id: 'erp',
    nombre: 'ERP',
    descripcion: 'Operación, ventas, inventario y reportes.',
    href: 'https://erp.maxansistemas.com',
    hosts: ['erp.maxansistemas.com'],
    // Solo el equipo Maxan: al menos un rol interno.
    puedeEntrar: (user) => user.interno,
  },
  {
    id: 'soporte',
    nombre: 'Soporte',
    descripcion: 'Casos, equipos y reportes de soporte de tu empresa.',
    href: 'https://soporte.maxansistemas.com',
    hosts: ['soporte.maxansistemas.com'],
    // Clientes con rol Cliente Helpdesk y empresa asignada.
    puedeEntrar: (user) => user.permisos.includes('soporte.acceso') && user.tercero_id !== null,
  },
  {
    id: 'tienda',
    nombre: 'Tienda',
    descripcion: 'Catálogo, cotizaciones y pedidos.',
    href: 'https://tienda.maxansistemas.com',
    hosts: ['tienda.maxansistemas.com'],
    puedeEntrar: () => true,
  },
  {
    id: 'web',
    nombre: 'Sitio corporativo',
    descripcion: 'Servicios, agenda y contacto.',
    href: 'https://maxansistemas.com',
    hosts: ['maxansistemas.com', 'www.maxansistemas.com'],
    puedeEntrar: () => true,
  },
]

/** App de destino según ?app= o, si falta, según el host del redirect. */
export function appDestino(app: string | null, redirect: string | null): AppInfo | null {
  if (app) {
    const porId = APPS.find((a) => a.id === app.toLowerCase())
    if (porId) return porId
  }
  if (redirect) {
    try {
      const host = new URL(redirect).hostname
      return APPS.find((a) => a.hosts.includes(host)) ?? null
    } catch {
      return null
    }
  }
  return null
}

/** ¿Puede el usuario ir al destino? Destinos desconocidos se permiten (los valida la app). */
export function puedeIrA(user: User, app: string | null, redirect: string | null): boolean {
  const destino = appDestino(app, redirect)
  return destino ? destino.puedeEntrar(user) : true
}
