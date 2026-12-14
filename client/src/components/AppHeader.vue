<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { useSessionStore } from '../stores/session'

const session = useSessionStore()
</script>

<template>
  <header class="topbar">
    <RouterLink to="/" class="logo">Utpost</RouterLink>
    <nav>
      <RouterLink to="/guider">Guider</RouterLink>
      <RouterLink to="/turer">Turer</RouterLink>
      <template v-if="session.user">
        <RouterLink to="/profil" class="who">{{ session.user.display_name }}</RouterLink>
        <button type="button" class="link-button" @click="session.logout()">Logga ut</button>
      </template>
      <RouterLink v-else to="/logga-in">Logga in</RouterLink>
    </nav>
  </header>
</template>

<style scoped>
.who {
  color: #e6efe9;
  margin-right: 12px;
}
.link-button {
  background: none;
  border: 0;
  padding: 0;
  color: #e6efe9;
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.link-button:hover {
  color: #fff;
  text-decoration: underline;
}
</style>
