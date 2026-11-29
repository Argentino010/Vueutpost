import { describe, expect, it } from 'vitest'
import { climb, km } from './format'
import { makeLog } from '../test/data'

describe('climb', () => {
  // Skuld #21 i docs/debt.md: en mätpunkt utan höjd räknades som 0 meter.
  it('skuld #21: räknar inte falska höjdmeter när en mätpunkt saknar höjd', () => {
    const logs = [makeLog(1, 800), makeLog(2, null), makeLog(3, 810)]

    expect(climb(logs)).toBe(10)
  })

  it('räknar bara uppförsbackar, inte nedförsbackar', () => {
    const logs = [makeLog(1, 100), makeLog(2, 150), makeLog(3, 120), makeLog(4, 140)]

    expect(climb(logs)).toBe(70)
  })

  it('ger 0 när turen har färre än två mätpunkter med höjd', () => {
    expect(climb([])).toBe(0)
    expect(climb([makeLog(1, 500), makeLog(2, null)])).toBe(0)
  })
})

describe('km', () => {
  it('avrundar meter till kilometer med en decimal', () => {
    expect(km(12345)).toBe(12.3)
    expect(km(950)).toBe(1)
  })
})
