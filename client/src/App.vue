<script setup>
import { RouterLink, RouterView } from 'vue-router'
</script>

<template>
  <div class="app">
    <header class="topbar">
      <RouterLink to="/" class="logo">Utpost</RouterLink>
      <nav>
        <RouterLink to="/guider">Guider</RouterLink>
      </nav>
    </header>

    <main>
      <RouterView />
    </main>

    <footer>Utpost – ny klient i Vue</footer>
  </div>
</template>
