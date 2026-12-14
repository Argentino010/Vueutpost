import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import { screen } from '@testing-library/vue'
import { useQuery } from '@urql/vue'
import ProfileView from './ProfileView.vue'
import type { MinaTurerQuery } from '../gql/graphql'
import { useSessionStore } from '../stores/session'
import { makeUser } from '../test/data'
import { renderPage } from '../test/render'

vi.mock('@urql/vue', () => ({ useQuery: vi.fn() }))
const mockedUseQuery = vi.mocked(useQuery)

const answer = (data: MinaTurerQuery | undefined, error?: Error) =>
  ({ data: ref(data), fetching: ref(false), error: ref(error) }) as unknown as ReturnType<
    typeof useQuery
  >

const logIn = () => {
  const session = useSessionStore()
  session.token = 'abc'
  session.user = makeUser({ display_name: 'Oskar Osman', email: 'oskar@example.com' })
}

describe('ProfileView', () => {
  beforeEach(() => {
    mockedUseQuery.mockReturnValue(answer({ myTours: [{ id: '7', title: 'Kvällstur' }] }))
  })

  it('visar den inloggade och de egna turerna', async () => {
    await renderPage(ProfileView)
    logIn()

    expect(await screen.findByRole('heading', { name: 'Oskar Osman' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Mina turer (1)' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Kvällstur' })).toHaveAttribute('href', '/turer/7')
  })

  it('visar en länk till inloggningen när ingen är inloggad', async () => {
    await renderPage(ProfileView)

    expect(screen.getByRole('link', { name: 'Logga in' })).toHaveAttribute('href', '/logga-in')
    expect(screen.queryByText('Kvällstur')).not.toBeInTheDocument()
  })

  it('visar felet när turerna inte gick att hämta', async () => {
    mockedUseQuery.mockReturnValue(answer(undefined, new Error('Du måste vara inloggad')))
    await renderPage(ProfileView)
    logIn()

    expect(await screen.findByRole('alert')).toHaveTextContent('Du måste vara inloggad')
  })
})
