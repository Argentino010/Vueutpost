import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/vue'
import userEvent from '@testing-library/user-event'
import AppHeader from './AppHeader.vue'
import { useSessionStore } from '../stores/session'
import { makeUser } from '../test/data'
import { renderPage } from '../test/render'

describe('AppHeader', () => {
  it('visar Logga in när ingen är inloggad', async () => {
    await renderPage(AppHeader)

    expect(screen.getByRole('link', { name: 'Logga in' })).toHaveAttribute('href', '/logga-in')
    expect(screen.queryByRole('button', { name: 'Logga ut' })).not.toBeInTheDocument()
  })

  it('visar namnet och loggar ut när man klickar på Logga ut', async () => {
    await renderPage(AppHeader)
    const session = useSessionStore()
    session.token = 'abc'
    session.user = makeUser({ display_name: 'Oskar Osman' })

    expect(await screen.findByText('Oskar Osman')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Logga ut' }))

    expect(session.isLoggedIn).toBe(false)
    expect(screen.getByRole('link', { name: 'Logga in' })).toBeInTheDocument()
  })
})
