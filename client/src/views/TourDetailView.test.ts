import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/vue'
import { get } from '../api'
import TourDetailView from './TourDetailView.vue'
import { makeLog, makeTour } from '../test/data'
import { renderPage } from '../test/render'

vi.mock('../api', () => ({ get: vi.fn() }))
const mockedGet = vi.mocked(get)

describe('TourDetailView', () => {
  it('hämtar turen från adressens id och visar höjdmetrarna', async () => {
    mockedGet.mockResolvedValue(
      makeTour({
        id: 5,
        title: 'Fjälltur',
        logs: [makeLog(1, 800), makeLog(2, null), makeLog(3, 830)],
      }),
    )
    await renderPage(TourDetailView, '/turer/5', '/turer/:id')

    expect(await screen.findByRole('heading', { name: 'Fjälltur' })).toBeInTheDocument()
    expect(screen.getByText(/3 mätpunkter · 30 höjdmeter/)).toBeInTheDocument()
    expect(mockedGet).toHaveBeenCalledWith('/tours/5')
  })
})
