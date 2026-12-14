<script setup lang="ts">
import { computed } from 'vue'
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'
import { useSessionStore } from '../stores/session'

// React-appen hämtade de 50 senaste turerna för alla användare och filtrerade i webbläsaren,
// så äldre turer saknades (skuld #10). Nu frågar sidan API:et efter just den inloggades turer.
const MyToursDocument = graphql(/* GraphQL */ `
  query MinaTurer {
    myTours {
      id
      title
    }
  }
`)

const session = useSessionStore()
const { data, fetching, error } = useQuery({
  query: MyToursDocument,
  // Ingen fråga utan inloggning, den hade bara gett UNAUTHENTICATED.
  pause: computed(() => !session.isLoggedIn),
  // Svaret beror på vem som är inloggad, men urqls cache ser bara frågan. Utan den här raden
  // hade nästa person som loggar in kunnat få se den förras turer.
  requestPolicy: 'network-only',
})
</script>

<template>
  <p v-if="!session.user">Du är inte inloggad. <RouterLink to="/logga-in">Logga in</RouterLink></p>
  <div v-else>
    <h1>{{ session.user.display_name }}</h1>
    <p class="muted">{{ session.user.email }} · {{ session.user.role }}</p>
    <p v-if="fetching">Laddar...</p>
    <p v-else-if="error" class="error" role="alert">
      Kunde inte hämta dina turer: {{ error.message }}
    </p>
    <template v-else-if="data">
      <h2>Mina turer ({{ data.myTours.length }})</h2>
      <ul class="list">
        <li v-for="t in data.myTours" :key="t.id">
          <RouterLink :to="`/turer/${t.id}`">{{ t.title }}</RouterLink>
        </li>
      </ul>
    </template>
  </div>
</template>
