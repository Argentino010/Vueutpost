import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { post } from '../api'
import { useSessionStore } from './session'
import { makeUser } from '../test/data'

vi.mock('../api', () => ({ post: vi.fn() }))
const mockedPost = vi.mocked(post)

describe('session-storen', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockedPost.mockReset()
  })

  it('sparar token och användare när inloggningen lyckas', async () => {
    mockedPost.mockResolvedValue({ token: 'abc', user: makeUser() })
    const session = useSessionStore()

    const ok = await session.login({ email: 'test@example.com', password: 'x' })

    expect(ok).toBe(true)
    expect(session.isLoggedIn).toBe(true)
    expect(session.user?.display_name).toBe('Test Testsson')
    expect(mockedPost).toHaveBeenCalledWith('/auth/login', {
      email: 'test@example.com',
      password: 'x',
    })
  })

  it('visar API:ets felmeddelande och förblir utloggad vid fel lösenord', async () => {
    mockedPost.mockResolvedValue({ error: 'fel uppgifter' })
    const session = useSessionStore()

    const ok = await session.login({ email: 'test@example.com', password: 'fel' })

    expect(ok).toBe(false)
    expect(session.isLoggedIn).toBe(false)
    expect(session.error).toBe('fel uppgifter')
  })

  it('säger att servern inte gick att nå när anropet kastar', async () => {
    mockedPost.mockRejectedValue(new Error('nätverk'))
    const session = useSessionStore()

    await session.login({ email: 'test@example.com', password: 'x' })

    expect(session.error).toBe('Kunde inte nå servern')
    expect(session.loading).toBe(false)
  })

  it('glömmer token och användare vid utloggning', async () => {
    mockedPost.mockResolvedValue({ token: 'abc', user: makeUser() })
    const session = useSessionStore()
    await session.login({ email: 'test@example.com', password: 'x' })

    session.logout()

    expect(session.token).toBeNull()
    expect(session.user).toBeNull()
  })
})
