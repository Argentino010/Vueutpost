import { describe, expect, it } from 'vitest'
import { excerpt, filterGuides } from './guides'
import { makeGuide } from '../test/data'

const guides = [
  makeGuide({ id: 1, title: 'Björnleden', region: 'Jämtland' }),
  makeGuide({ id: 2, title: 'Hällstigen', region: 'Skåne' }),
]

describe('filterGuides', () => {
  it('hittar på landskap oavsett stora och små bokstäver', () => {
    expect(filterGuides(guides, '  SKÅNE ').map((g) => g.id)).toEqual([2])
  })

  it('hittar på namn och visar alla när söktexten är tom', () => {
    expect(filterGuides(guides, 'björn').map((g) => g.id)).toEqual([1])
    expect(filterGuides(guides, '')).toHaveLength(2)
  })
})

describe('excerpt', () => {
  it('tar bort HTML-taggar så att bara texten blir kvar', () => {
    expect(excerpt('<h2>Start</h2>\n<p>Gå <b>norrut</b>.</p>')).toBe('Start Gå norrut.')
  })

  it('kapar långa texter och lägger till …', () => {
    const text = excerpt(`<p>${'a'.repeat(200)}</p>`)

    expect(text).toBe(`${'a'.repeat(180)}…`)
  })
})
