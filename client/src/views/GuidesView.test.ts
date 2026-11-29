import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { get } from '../api'
import GuidesView from './GuidesView.vue'
import { makeGuide } from '../test/data'
import { renderPage } from '../test/render'

// API:et mockas på modulnivå så att inget anrop lämnar testet.
vi.mock('../api', () => ({ get: vi.fn() }))
const mockedGet = vi.mocked(get)

describe('GuidesView', () => {
  it('visar guiderna från API:et och filtrerar på landskap', async () => {
    mockedGet.mockResolvedValue([
      makeGuide({ id: 1, slug: 'a', title: 'Björnleden', region: 'Jämtland' }),
      makeGuide({ id: 2, slug: 'b', title: 'Hällstigen', region: 'Skåne' }),
    ])
    await renderPage(GuidesView)
    expect(await screen.findByText('Björnleden')).toBeInTheDocument()

    await userEvent.type(screen.getByPlaceholderText('Sök på namn eller landskap'), 'skåne')
    await userEvent.click(screen.getByRole('button', { name: 'Sök' }))

    expect(screen.getByText('Hällstigen')).toBeInTheDocument()
    expect(screen.queryByText('Björnleden')).not.toBeInTheDocument()
  })

  it('visar ett felmeddelande när API:et inte svarar', async () => {
    mockedGet.mockRejectedValue(new Error('API:et svarade 500'))
    await renderPage(GuidesView)

    expect(
      await screen.findByText(/Kunde inte hämta guiderna: API:et svarade 500/),
    ).toBeInTheDocument()
  })
})
