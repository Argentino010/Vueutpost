import { describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { screen } from '@testing-library/vue'
import { useQuery } from '@urql/vue'
import GuideDetailView from './GuideDetailView.vue'
import type { GuideQuery } from '../gql/graphql'
import { renderPage } from '../test/render'

vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))
const mockedUseQuery = vi.mocked(useQuery)

const answer = (data: GuideQuery | undefined, error?: Error) =>
  ({ data: ref(data), fetching: ref(false), error: ref(error) }) as unknown as ReturnType<
    typeof useQuery
  >

const guide = (bodyHtml: string): GuideQuery => ({
  guide: { title: 'Björnleden', region: 'Jämtland', difficulty: 'medel', lengthKm: 12, bodyHtml },
})

const open = () => renderPage(GuideDetailView, '/guider/bjornleden', '/guider/:slug')

describe('GuideDetailView', () => {
  it('visar guiden med rubrikerna i texten', async () => {
    mockedUseQuery.mockReturnValue(answer(guide('<h2>Bra att veta</h2><p>Ta med vatten.</p>')))
    await open()

    expect(await screen.findByRole('heading', { name: 'Björnleden' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bra att veta' })).toBeInTheDocument()
    expect(screen.getByText('Jämtland · medel · 12 km')).toBeInTheDocument()
  })

  it('skuld #6: tar bort kod som ligger i guidens HTML', async () => {
    mockedUseQuery.mockReturnValue(
      answer(guide('<p>Fin led</p><img src="x" onerror="alert(1)"><script>alert(2)</script>')),
    )
    const { container } = await open()

    expect(await screen.findByText('Fin led')).toBeInTheDocument()
    expect(container.querySelector('script')).toBeNull()
    expect(container.querySelector('[onerror]')).toBeNull()
  })

  it('säger till när guiden inte finns', async () => {
    mockedUseQuery.mockReturnValue(answer({ guide: null }))
    await open()

    expect(await screen.findByRole('alert')).toHaveTextContent('Det finns ingen guide')
  })
})
