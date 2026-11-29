import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/vue'
import { get } from '../api'
import ToursView from './ToursView.vue'
import { makeGuide, makeTour } from '../test/data'
import { renderPage } from '../test/render'

vi.mock('../api', () => ({ get: vi.fn() }))
const mockedGet = vi.mocked(get)

describe('ToursView', () => {
  it('visar en rad per tur med km, guide eller "-" och länk till turen', async () => {
    mockedGet.mockResolvedValue([
      makeTour({ id: 7, title: 'Morgontur', distance_m: 12345, guide: makeGuide() }),
      makeTour({ id: 8, title: 'Kvällstur', distance_m: 3000, guide: null }),
    ])
    await renderPage(ToursView)

    const morning = (await screen.findByText('Morgontur')).closest('tr')
    const evening = screen.getByText('Kvällstur').closest('tr')
    if (!morning || !evening) throw new Error('raderna saknas')

    expect(within(morning).getByText('12.3 km')).toBeInTheDocument()
    expect(within(morning).getByText('Björnleden')).toBeInTheDocument()
    expect(within(evening).getByText('-')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Morgontur' })).toHaveAttribute('href', '/turer/7')
  })

  it('visar ett felmeddelande i stället för tabellen när hämtningen misslyckas', async () => {
    mockedGet.mockRejectedValue(new Error('API:et svarade 500'))
    await renderPage(ToursView)

    expect(await screen.findByText(/Kunde inte hämta turerna/)).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
