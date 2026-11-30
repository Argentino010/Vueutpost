import { afterEach, describe, expect, it, vi } from 'vitest'
import { gql } from './graphql'

const respond = (status: number, body: unknown) =>
  vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify(body), { status }))

afterEach(() => vi.restoreAllMocks())

describe('gql', () => {
  it('skickar frågan och variablerna som POST och returnerar data', async () => {
    const fetchSpy = respond(200, { data: { guide: { title: 'Björnleden' } } })

    const data = await gql<{ guide: { title: string } }>(
      'query G($slug: String!) { guide(slug: $slug) { title } }',
      {
        slug: 'bjornleden',
      },
    )

    expect(data.guide.title).toBe('Björnleden')
    const [, init] = fetchSpy.mock.calls[0] ?? []
    expect(init?.method).toBe('POST')
    expect(JSON.parse(String(init?.body)).variables).toEqual({ slug: 'bjornleden' })
  })

  it('kastar felet ur errors fast statuskoden är 200', async () => {
    respond(200, { errors: [{ message: 'Du måste vara inloggad' }], data: null })

    await expect(gql('mutation { createTour }')).rejects.toThrow('Du måste vara inloggad')
  })
})
