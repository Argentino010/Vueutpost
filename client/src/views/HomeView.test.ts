import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { screen } from '@testing-library/vue'
import { useQuery } from '@urql/vue'
import HomeView from './HomeView.vue'
import type { HomeQuery } from '../gql/graphql'
import { renderPage } from '../test/render'

// Sedan M5 är gränsen mot nätverket useQuery från urql. Den mockas och svarar med färdiga refs,
// så testet når aldrig nätverket. Typen HomeQuery är den som codegen genererade ur frågan.
vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))
const mockedUseQuery = vi.mocked(useQuery)

const answer = (data: HomeQuery | undefined, error?: Error) =>
  ({ data: ref(data), fetching: ref(false), error: ref(error) }) as unknown as ReturnType<
    typeof useQuery
  >

const home: HomeQuery = {
  guides: [
    {
      slug: 'bjornleden',
      title: 'Björnleden',
      region: 'Jämtland',
      difficulty: 'medel',
      lengthKm: 12,
    },
    { slug: 'hallstigen', title: 'Hällstigen', region: 'Skåne', difficulty: 'lätt', lengthKm: 4.5 },
  ],
  popularGuides: [{ slug: 'hallstigen', title: 'Hällstigen', region: 'Skåne' }],
  regions: ['Jämtland', 'Skåne'],
  tours: [{ id: '7', title: 'Kvällstur', distanceM: 8400 }],
}

describe('HomeView', () => {
  it('visar hela startsidan från en enda GraphQL-fråga', async () => {
    mockedUseQuery.mockReturnValue(answer(home))
    await renderPage(HomeView)

    expect(await screen.findByText('2 guider i 2 landskap.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kvällstur' })).toHaveAttribute('href', '/turer/7')
    expect(screen.getByText('8.4 km')).toBeInTheDocument()
    expect(screen.getByText('Skåne · lätt · 4.5 km')).toBeInTheDocument()
    expect(mockedUseQuery).toHaveBeenCalledTimes(1)
  })

  it('visar felet när GraphQL svarar med errors', async () => {
    mockedUseQuery.mockReturnValue(
      answer(undefined, new Error('[GraphQL] Cannot query field "titel" on type "Guide".')),
    )
    await renderPage(HomeView)

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot query field "titel"')
  })
})
