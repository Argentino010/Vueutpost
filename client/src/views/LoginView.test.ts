import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import { post } from '../api'
import LoginView from './LoginView.vue'
import { makeUser } from '../test/data'
import { renderPage } from '../test/render'

vi.mock('../api', () => ({ post: vi.fn() }))
const mockedPost = vi.mocked(post)

const fillIn = async (password: string) => {
  await userEvent.type(screen.getByLabelText('E-post'), 'test@example.com')
  await userEvent.type(screen.getByLabelText('Lösenord'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Logga in' }))
}

describe('LoginView', () => {
  it('visar felet från API:et och stannar kvar när lösenordet är fel', async () => {
    mockedPost.mockResolvedValue({ error: 'fel uppgifter' })
    const { router } = await renderPage(LoginView, '/logga-in')

    await fillIn('fel')

    expect(await screen.findByRole('alert')).toHaveTextContent('fel uppgifter')
    expect(router.currentRoute.value.path).toBe('/logga-in')
  })

  it('skickar till turlistan när inloggningen lyckas', async () => {
    mockedPost.mockResolvedValue({ token: 'abc', user: makeUser() })
    const { router } = await renderPage(LoginView, '/logga-in')

    await fillIn('rätt')

    await vi.waitFor(() => expect(router.currentRoute.value.path).toBe('/turer'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
