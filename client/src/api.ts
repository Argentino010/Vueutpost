// Alla anrop mot API:et går via den här filen, så adressen och felhanteringen
// bara finns på ett ställe (skuld #14 i React-appen).
// Anroparen säger vilken typ svaret har, till exempel get<Guide[]>('/guides').
// Typerna kommer från @utpost/shared, samma fil som API:et använder.
const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'

export const get = async <T>(path: string): Promise<T> => {
  const res = await fetch(`${API_URL}${path}`)
  if (!res.ok) throw new Error(`API:et svarade ${res.status}`)
  return (await res.json()) as T
}

// Svarar med JSON även vid 401, eftersom API:et då skickar { error: '...' }.
export const post = async <T>(path: string, body: unknown): Promise<T> => {
  const res = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return (await res.json()) as T
}
