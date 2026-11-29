<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useSessionStore } from '../stores/session'

const session = useSessionStore()
const router = useRouter()
const email = ref('')
const password = ref('')

const submit = async () => {
  const ok = await session.login({ email: email.value, password: password.value })
  if (ok) router.push('/turer')
}
</script>

<template>
  <form class="login" @submit.prevent="submit">
    <h1>Logga in</h1>
    <label for="login-email">E-post</label>
    <input id="login-email" v-model="email" type="email" autocomplete="username" />
    <label for="login-password">Lösenord</label>
    <input id="login-password" v-model="password" type="password" autocomplete="current-password" />
    <p v-if="session.error" class="error" role="alert">{{ session.error }}</p>
    <button type="submit" class="button-blue" :disabled="session.loading">Logga in</button>
  </form>
</template>
