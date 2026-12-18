const ECOSYSTEM_HOSTS = new Set([
  'maxansistemas.com',
  'www.maxansistemas.com',
  'erp.maxansistemas.com',
  'tienda.maxansistemas.com',
  'soporte.maxansistemas.com',
  'auth.maxansistemas.com',
])

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

export interface AuthContextParams {
  app: string | null
  redirect: string | null
}

function isLocalDev(url: URL): boolean {
  return import.meta.env.DEV && LOCAL_HOSTS.has(url.hostname) && (url.protocol === 'http:' || url.protocol === 'https:')
}

export function safeRedirect(raw: string | null | undefined): string | null {
  if (!raw) return null

  let url: URL
  try {
    url = new URL(raw)
  } catch {
    return null
  }

  if (url.username || url.password) return null
  if (isLocalDev(url)) return url.toString()
  if (url.protocol !== 'https:') return null
  if (!ECOSYSTEM_HOSTS.has(url.hostname)) return null

  return url.toString()
}

export function readAuthContext(params: URLSearchParams): AuthContextParams {
  return {
    app: params.get('app'),
    redirect: safeRedirect(params.get('redirect')),
  }
}

export function authLink(
  path: string,
  context: AuthContextParams,
  extra?: Record<string, string>
): string {
  const params = new URLSearchParams()
  if (context.app) params.set('app', context.app)
  if (context.redirect) params.set('redirect', context.redirect)
  if (extra) {
    for (const [key, value] of Object.entries(extra)) params.set(key, value)
  }
  const query = params.toString()
  return query ? `${path}?${query}` : path
}

export function redirectWithToken(redirect: string, token: string): string {
  const url = new URL(redirect)
  url.searchParams.set('token', token)
  return url.toString()
}
