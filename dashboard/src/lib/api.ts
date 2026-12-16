import type { Page } from './types.ts'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export class ApiError extends Error {
  readonly statusCode: number
  constructor(statusCode: number, message: string) {
    super(message)
    this.statusCode = statusCode
  }
}

let accessToken: string | null = null
let onSessionExpired = () => {}

export const setAccessToken = (token: string | null) => {
  accessToken = token
}
export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler
}

type Params = Record<string, string | number | undefined>
type Options = { method?: 'GET' | 'POST' | 'PATCH'; json?: object; params?: Params }

const request = async (path: string, { method = 'GET', json, params = {} }: Options = {}) => {
  const url = new URL(path, API_URL)
  for (const [key, value] of Object.entries(params)) if (value) url.searchParams.set(key, String(value))

  const headers: Record<string, string> = {}
  if (accessToken) headers.authorization = `Bearer ${accessToken}`
  if (json) headers['content-type'] = 'application/json'

  const response = await fetch(url, { method, headers, body: json && JSON.stringify(json) }).catch(() => {
    throw new ApiError(0, 'Can’t reach the server. Check that the API is running.')
  })
  if (!response.ok) {
    if (response.status === 401 && accessToken) onSessionExpired()
    const body = await response.json().catch(() => null)
    throw new ApiError(response.status, body?.message ?? 'Something went wrong, please try again.')
  }
  return response
}

export const api = async <T>(path: string, options?: Options): Promise<T> => (await request(path, options)).json()

/** Loads every page of a list. Only for lists that stay short, such as one week of shifts. */
export const apiAll = async <T>(path: string, params: Params): Promise<T[]> => {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const { data, total } = await api<Page<T>>(path, { params: { ...params, page, limit: 100 } })
    rows.push(...data)
    if (data.length === 0 || rows.length >= total) return rows
  }
}

export const downloadFile = async (path: string, params: Params, filename: string) => {
  const url = URL.createObjectURL(await (await request(path, { params })).blob())
  const link = Object.assign(document.createElement('a'), { href: url, download: filename })
  link.click()
  URL.revokeObjectURL(url)
}
