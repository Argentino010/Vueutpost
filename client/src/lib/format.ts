import type { TourLog } from '@utpost/shared'

/** Meter till kilometer med en decimal, samma avrundning som React-appen. */
export const km = (meters: number): number => Math.round(meters / 100) / 10

/**
 * Totala höjdmeter uppåt för en tur: summan av alla ökningar mellan två mätpunkter i följd.
 * Flyttad från TourDetail.jsx. elevation_m kan vara null enligt kontraktet.
 */
export const climb = (logs: TourLog[]): number =>
  logs.reduce((sum, log, i) => {
    if (i === 0) return 0
    const diff = (log.elevation_m ?? 0) - (logs[i - 1].elevation_m ?? 0)
    return diff > 0 ? sum + diff : sum
  }, 0)
