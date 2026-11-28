<script setup>
import { ref, onMounted } from 'vue'
import { get } from '../api.js'
import GuideCard from '../components/GuideCard.vue'

const allGuides = ref([])
const guides = ref([])
const query = ref('')
const error = ref(null)

onMounted(async () => {
  try {
    allGuides.value = await get('/guides')
    guides.value = allGuides.value
  } catch (err) {
    error.value = err.message
  }
})

// Sökningen gick förut till /api/guides/search, som har en SQL-injektion (skuld #1).
// Nu filtreras listan i webbläsaren i stället, på samma fält: namn och landskap.
const search = () => {
  const q = query.value.trim().toLowerCase()
  guides.value = allGuides.value.filter(
    (g) => g.title.toLowerCase().includes(q) || g.region.toLowerCase().includes(q),
  )
}
</script>

<template>
  <div>
    <h1>Guider</h1>
    <form class="searchrow" @submit.prevent="search">
      <input v-model="query" placeholder="Sök på namn eller landskap" />
      <button type="submit" class="btn-primary">Sök</button>
    </form>
    <p v-if="error" class="error">Kunde inte hämta guiderna: {{ error }}</p>
    <div class="grid">
      <GuideCard v-for="g in guides" :key="g.id" :guide="g" />
    </div>
  </div>
</template>
