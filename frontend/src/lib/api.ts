import axios from 'axios'

export interface User {
  id: number
  empresa_id: number
  empresa_nombre: string
  username: string
  email: string
  nombres: string
  apellidos: string
  roles: string[]
  permisos: string[]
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
}

export async function register(payload: RegisterPayload): Promise<{ success: boolean; message: string }> {
  const { data } = await api.post('/auth/register', payload)
  return data
}

export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const msg = err.response?.data?.error
    if (typeof msg === 'string' && msg) return msg
  }
  return 'Ocurrió un error inesperado. Intenta de nuevo.'
}
