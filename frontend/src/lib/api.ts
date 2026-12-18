import axios from 'axios'

export interface User {
  id: number
  empresa_id: number
  empresa_nombre: string
  username: string
  email: string
  nombres: string
  apellidos: string
  /** Empresa cliente (portal de soporte); null si no tiene. */
  tercero_id: number | null
  roles: string[]
  permisos: string[]
  /** true si tiene algún rol del equipo Maxan (puede entrar al ERP). */
  interno: boolean
}

export interface SessionResponse {
  token: string
  user: User
}

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
})

export async function login(username: string, password: string): Promise<SessionResponse> {
  const { data } = await api.post<SessionResponse>('/auth/login', { username, password })
  return data
}

export async function getSession(): Promise<SessionResponse> {
  const { data } = await api.get<SessionResponse>('/auth/session')
  return data
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout')
}

export interface RegisterPayload {
  nombres: string
  apellidos: string
  email: string
  password: string
  password_confirm: string
  acepta_datos: boolean
}

export interface MessageResponse {
  success: boolean
  message: string
}

export async function register(payload: RegisterPayload): Promise<MessageResponse> {
  const { data } = await api.post<MessageResponse>('/auth/register', payload)
  return data
}

export async function forgotPassword(payload: {
  email: string
  app?: string | null
  redirect?: string | null
}): Promise<MessageResponse> {
  const { data } = await api.post<MessageResponse>('/auth/forgot-password', payload)
  return data
}

export async function resetPassword(payload: {
  token: string
  password: string
  password_confirm: string
}): Promise<MessageResponse> {
  const { data } = await api.post<MessageResponse>('/auth/reset-password', payload)
  return data
}

export async function changePassword(
  token: string,
  payload: { password_actual: string; password_nueva: string; password_nueva_confirmacion: string }
): Promise<MessageResponse> {
  const { data } = await api.post<MessageResponse>('/auth/change-password', payload, {
    headers: { Authorization: `Bearer ${token}` },
  })
  return data
}

export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.error
    if (typeof msg === 'string' && msg) return msg
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.'
}
