<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import type { TourDetail } from '@utpost/shared'
import { get } from '../api'
import { climb, km } from '../lib/format'

const route = useRoute()
const tour = ref<TourDetail | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    tour.value = await get<TourDetail>(`/tours/${route.params.id}`)
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
  }
})

const totalClimb = computed(() => (tour.value ? climb(tour.value.logs) : 0))
const time = (iso: string) => new Date(iso).toLocaleTimeString('sv-SE')
</script>

<template>
  <p v-if="error" class="error" role="alert">Kunde inte hämta turen: {{ error }}</p>
  <p v-else-if="!tour">Laddar...</p>
  <div v-else>
    <h1>{{ tour.title }}</h1>
    <p class="muted">
      {{ km(tour.distance_m) }} km · {{ tour.logs.length }} mätpunkter · {{ totalClimb }} höjdmeter
    </p>
    <p v-if="tour.notes">{{ tour.notes }}</p>
    <h2>Mätpunkter</h2>
    <ol class="logs">
      <li v-for="log in tour.logs" :key="log.id">
        {{ time(log.recorded_at) }} · {{ log.elevation_m }} m · {{ log.heart_rate }} slag/min
      </li>
    </ol>
  </div>
</template>
