<script setup lang="ts">
import { ref, onMounted } from 'vue'
import type { TourListItem } from '@utpost/shared'
import { get } from '../api'

const tours = ref<TourListItem[]>([])
const loading = ref(true)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    tours.value = await get<TourListItem[]>('/tours')
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
  } finally {
    loading.value = false
  }
})

// Samma avrundning som React-appen: meter till km med en decimal.
const km = (meters: number) => Math.round(meters / 100) / 10
</script>

<template>
  <p v-if="loading">Laddar turer...</p>
  <p v-else-if="error" class="error">Kunde inte hämta turerna: {{ error }}</p>
  <div v-else>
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
        <tr v-for="t in tours" :key="t.id">
          <td>
            <RouterLink :to="`/turer/${t.id}`">{{ t.title }}</RouterLink>
          </td>
          <td>{{ t.user?.display_name }}</td>
          <td>{{ t.guide ? t.guide.title : '-' }}</td>
          <td>{{ km(t.distance_m) }} km</td>
          <td>{{ t.photos.length }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
