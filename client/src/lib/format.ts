import type { TourLog } from '@utpost/shared'

/** Meter till kilometer med en decimal, samma avrundning som React-appen. */
export const km = (meters: number): number => Math.round(meters / 100) / 10

/**
 * Totala höjdmeter uppåt för en tur: summan av alla ökningar mellan två mätpunkter i följd.
 * Mätpunkter utan höjd (elevation_m är null) hoppas över, och nästa punkt jämförs med den
 * senaste kända höjden. Tidigare räknades null som 0 meter (skuld #21).
 */
export const climb = (logs: TourLog[]): number => {
  let sum = 0
  let previous: number | null = null
  for (const log of logs) {
    if (log.elevation_m === null) continue
    if (previous !== null && log.elevation_m > previous) sum += log.elevation_m - previous
    previous = log.elevation_m
  }
  return sum
}
