// Alla anrop mot API:et går via den här filen, så adressen och felhanteringen
// bara finns på ett ställe (skuld #14 i React-appen).
const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'

export const get = async (path) => {
  const res = await fetch(`${API_URL}${path}`)
  if (!res.ok) throw new Error(`API:et svarade ${res.status}`)
  return res.json()
}
