/** Uses the sample data unless .env says VITE_USE_MOCK=false */
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false'

/** Sends one request to the FastAPI backend and returns the JSON */
export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include', // sends the login cookie
    headers: { 'Content-Type': 'application/json', ...options.headers },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail = typeof body?.detail === 'string' ? body.detail : null
    throw new Error(detail ?? `Request failed (${response.status})`)
  }
  return response.json() as Promise<T>
}

/** Small wait, so loading states can be seen with sample data */
export const pause = () => new Promise((resolve) => setTimeout(resolve, 250))
