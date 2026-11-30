import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/vue'
import { gql } from '../graphql'
import HomeView, { type HomeData } from './HomeView.vue'
import { renderPage } from '../test/render'

// Som de andra vyerna: vi mockar vår egen modul (graphql.ts), inte fetch.
vi.mock('../graphql', () => ({ gql: vi.fn() }))
const mockedGql = vi.mocked(gql)

const home: HomeData = {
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
  it('visar hela startsidan från ett enda GraphQL-anrop', async () => {
    mockedGql.mockResolvedValue(home)
    await renderPage(HomeView)

    expect(await screen.findByText('2 guider i 2 landskap.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kvällstur' })).toHaveAttribute('href', '/turer/7')
    expect(screen.getByText('8.4 km')).toBeInTheDocument()
    expect(screen.getByText('Skåne · lätt · 4.5 km')).toBeInTheDocument()
    expect(mockedGql).toHaveBeenCalledTimes(1)
  })

  it('visar felet när GraphQL svarar med errors', async () => {
    mockedGql.mockRejectedValue(new Error('Cannot query field "titel" on type "Guide".'))
    await renderPage(HomeView)

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot query field "titel"')
  })
})
