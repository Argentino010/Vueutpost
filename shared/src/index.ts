// API-kontraktet: typerna för det API:et faktiskt svarar med i dag.
// Både api/ och client/ läser härifrån.
//
// Fälten heter som kolumnerna i Postgres (snake_case), eftersom API:et svarar med
// `select *`. Vilka fält som kan vara null kommer från api/src/db/schema.js:
// en kolumn utan .notNull() kan vara null.
//
// Regel: ändras ett svar i api/ ändras typen här, i samma PR.

export type Difficulty = 'lätt' | 'medel' | 'svår'
export type Role = 'member' | 'editor'

/** Rad i tabellen guides. Datum kommer som ISO-strängar i JSON. */
export interface Guide {
  id: number
  slug: string
  title: string
  region: string
  difficulty: Difficulty
  length_km: number
  body_html: string
  hero_image: string | null
  published: boolean
  author_id: number | null
  updated_at: string
}

/**
 * Rad i tabellen users. API:et skickar i dag även password_hash (skuld #3),
 * men den ska inte finnas i kontraktet. Klienten får aldrig läsa den.
 */
export interface User {
  id: number
  email: string
  display_name: string
  role: Role
  created_at: string
}

/** Rad i tabellen tour_logs, en mätpunkt. Höjd och puls kan saknas. */
export interface TourLog {
  id: number
  tour_id: number
  recorded_at: string
  lat: number
  lon: number
  elevation_m: number | null
  heart_rate: number | null
  note: string | null
}

/** Rad i tabellen photos. */
export interface Photo {
  id: number
  tour_id: number
  filename: string
  width: number
  height: number
  created_at: string
}

/** Rad i tabellen tours. */
export interface Tour {
  id: number
  user_id: number
  guide_id: number | null
  title: string
  started_at: string
  distance_m: number
  notes: string | null
}

/** GET /api/tours: de 50 senaste turerna med användare, guide, bilder och mätpunkter. */
export interface TourListItem extends Tour {
  // Kan saknas: tours.user_id har ingen främmande nyckel (skuld #15). Finns inte
  // användaren blir user undefined i API:et, och JSON skickar då inte fältet alls.
  user?: User
  guide: Guide | null
  photos: Photo[]
  logs: TourLog[]
}

/** GET /api/tours/:id */
export interface TourDetail extends Tour {
  logs: TourLog[]
  photos: Photo[]
}

/** POST /api/auth/login */
export interface LoginRequest {
  email: string
  password: string
}

/** Svar på POST /api/auth/login och /api/auth/register */
export interface LoginResponse {
  token: string
  user: User
}

/** Felsvar från API:et, till exempel 401 och 404. */
export interface ApiError {
  error: string
}
