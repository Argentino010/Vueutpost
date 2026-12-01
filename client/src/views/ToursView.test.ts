import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { screen, within } from '@testing-library/vue'
import { useQuery } from '@urql/vue'
import ToursView from './ToursView.vue'
import type { TurerQuery } from '../gql/graphql'
import { renderPage } from '../test/render'

vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))
const mockedUseQuery = vi.mocked(useQuery)

const answer = (data: TurerQuery | undefined, error?: Error) =>
  ({ data: ref(data), fetching: ref(false), error: ref(error) }) as unknown as ReturnType<
    typeof useQuery
  >

describe('ToursView', () => {
  it('visar en rad per tur med vem som gick, guide eller "-", km och antal bilder', async () => {
    mockedUseQuery.mockReturnValue(
      answer({
        tours: [
          {
            id: '7',
            title: 'Morgontur',
            distanceM: 12345,
            user: { displayName: 'Sara Ek' },
            guide: { title: 'Björnleden' },
            photos: [{ id: '1' }, { id: '2' }],
          },
          {
            id: '8',
            title: 'Kvällstur',
            distanceM: 3000,
            user: { displayName: 'Erik Lind' },
            guide: null,
            photos: [],
          },
        ],
      }),
    )
    await renderPage(ToursView)

    const morning = (await screen.findByText('Morgontur')).closest('tr')
    const evening = screen.getByText('Kvällstur').closest('tr')
    if (!morning || !evening) throw new Error('raderna saknas')

    expect(within(morning).getByText('Sara Ek')).toBeInTheDocument()
    expect(within(morning).getByText('Björnleden')).toBeInTheDocument()
    expect(within(morning).getByText('12.3 km')).toBeInTheDocument()
    expect(within(morning).getByText('2')).toBeInTheDocument()
    expect(within(evening).getByText('-')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Morgontur' })).toHaveAttribute('href', '/turer/7')
  })

  it('visar ett fel i stället för tabellen när API:et inte svarar', async () => {
    mockedUseQuery.mockReturnValue(answer(undefined, new Error('[Network] Failed to fetch')))
    await renderPage(ToursView)

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to fetch')
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })
})
