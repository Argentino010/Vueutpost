import { describe, expect, it } from 'vitest'
import type { TourLog } from '@utpost/shared'
import { climb } from './format'

const log = (id: number, elevation_m: number | null): TourLog => ({
  id,
  tour_id: 1,
  recorded_at: '2026-06-01T08:00:00.000Z',
  lat: 59.3,
  lon: 18.0,
  elevation_m,
  heart_rate: null,
  note: null,
})

describe('climb', () => {
  // Skuld #21 i docs/debt.md: en mätpunkt utan höjd räknades som 0 meter.
  it('skuld #21: räknar inte falska höjdmeter när en mätpunkt saknar höjd', () => {
    const logs = [log(1, 800), log(2, null), log(3, 810)]

    expect(climb(logs)).toBe(10)
  })
})
