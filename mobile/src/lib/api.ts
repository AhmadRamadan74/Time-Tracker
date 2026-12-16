import Constants from 'expo-constants'

// hostUri is the address the phone loaded the app from, i.e. the developer's computer.
const devHost = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost'
const API_URL = process.env.EXPO_PUBLIC_API_URL || `http://${devHost}:3000`

export class ApiError extends Error {
  constructor(readonly statusCode: number, message: string) {
    super(message)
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

type Options = { method?: 'GET' | 'POST' | 'PATCH' | 'PUT'; json?: object; image?: Blob }

export const api = async <T>(path: string, { method = 'GET', json, image }: Options = {}): Promise<T> => {
  const headers: Record<string, string> = {}
  if (accessToken) headers.authorization = `Bearer ${accessToken}`
  if (json) headers['content-type'] = 'application/json'
  if (image) headers['content-type'] = 'image/jpeg'

  let response: Response
  try {
    response = await fetch(API_URL + path, { method, headers, body: json ? JSON.stringify(json) : image })
  } catch {
    throw new ApiError(0, 'Can’t reach the server. Check your connection and try again.')
  }
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && accessToken) onSessionExpired()
    throw new ApiError(response.status, body?.message ?? 'Something went wrong, please try again.')
  }
  return body as T
}
