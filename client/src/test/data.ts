// Testdata som följer kontraktet i @utpost/shared. Varje test skriver bara över de fält det bryr sig om.
import type { Guide, TourLog, TourListItem, User } from '@utpost/shared'

export const makeGuide = (over: Partial<Guide> = {}): Guide => ({
  id: 1,
  slug: 'bjornleden',
  title: 'Björnleden',
  region: 'Jämtland',
  difficulty: 'medel',
  length_km: 12,
  body_html: '<p>En fin led.</p>',
  hero_image: null,
  published: true,
  author_id: null,
  updated_at: '2026-06-01T08:00:00.000Z',
  ...over,
})

export const makeUser = (over: Partial<User> = {}): User => ({
  id: 1,
  email: 'test@example.com',
  display_name: 'Test Testsson',
  role: 'member',
  created_at: '2026-06-01T08:00:00.000Z',
  ...over,
})

export const makeLog = (id: number, elevation_m: number | null): TourLog => ({
  id,
  tour_id: 1,
  recorded_at: '2026-06-01T08:00:00.000Z',
  lat: 59.3,
  lon: 18.0,
  elevation_m,
  heart_rate: null,
  note: null,
})

export const makeTour = (over: Partial<TourListItem> = {}): TourListItem => ({
  id: 1,
  user_id: 1,
  guide_id: null,
  title: 'Morgontur',
  started_at: '2026-06-01T08:00:00.000Z',
  distance_m: 12345,
  notes: null,
  user: makeUser(),
  guide: null,
  photos: [],
  logs: [],
  ...over,
})
