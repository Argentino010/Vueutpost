import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { ApiError, LoginRequest, LoginResponse, User } from '@utpost/shared'
import { post } from '../api'

// Inloggat läge för hela klienten. Token och användare ligger bara i minnet,
// inte i localStorage som i React-appen (skuld #7). En omladdning loggar ut.
export const useSessionStore = defineStore('session', () => {
  const token = ref<string | null>(null)
  const user = ref<User | null>(null)
  const error = ref<string | null>(null)
  const loading = ref(false)

  const isLoggedIn = computed(() => token.value !== null)

  const login = async (credentials: LoginRequest): Promise<boolean> => {
    loading.value = true
    error.value = null
    try {
      const data = await post<LoginResponse | ApiError>('/auth/login', credentials)
      if ('error' in data) {
        error.value = data.error
        return false
      }
      token.value = data.token
      user.value = data.user
      return true
    } catch {
      error.value = 'Kunde inte nå servern'
      return false
    } finally {
      loading.value = false
    }
  }

  const logout = () => {
    token.value = null
    user.value = null
  }

  return { token, user, error, loading, isLoggedIn, login, logout }
})
