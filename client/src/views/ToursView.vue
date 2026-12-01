<script setup lang="ts">
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'
import { km } from '../lib/format'

// Turlistan via GraphQL från M5. Via REST hämtade GET /api/tours 273 kB med alla mätpunkter
// för en tabell med fem kolumner. Frågan ber bara om det tabellen visar. user, guide och photos
// kostade 132 databasfrågor i M4. Med DataLoader i API:et kostar hela frågan 4
// (se extensions.databasfragor i svaret).
const ToursDocument = graphql(/* GraphQL */ `
  query Turer {
    tours(limit: 50) {
      id
      title
      distanceM
      user {
        displayName
      }
      guide {
        title
      }
      photos {
        id
      }
    }
  }
`)

const { data, fetching, error } = useQuery({ query: ToursDocument })
</script>

<template>
  <p v-if="fetching">Laddar turer...</p>
  <p v-else-if="error" class="error" role="alert">Kunde inte hämta turerna: {{ error.message }}</p>
  <div v-else-if="data">
    <h1>Turer</h1>
    <table class="tours">
      <thead>
        <tr>
          <th>Tur</th>
          <th>Av</th>
          <th>Guide</th>
          <th>Längd</th>
          <th>Bilder</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="t in data.tours" :key="t.id">
          <td>
            <RouterLink :to="`/turer/${t.id}`">{{ t.title }}</RouterLink>
          </td>
          <td>{{ t.user?.displayName }}</td>
          <td>{{ t.guide ? t.guide.title : '-' }}</td>
          <td>{{ km(t.distanceM) }} km</td>
          <td>{{ t.photos.length }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
