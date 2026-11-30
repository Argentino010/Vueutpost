<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { gql } from '../graphql'
import { km } from '../lib/format'

// Startsidan i React-appen (web/src/pages/Home.jsx) gör fem REST-anrop och använder bara
// en liten del av svaren (skuld #12 och #14). Här hämtas samma innehåll med en enda fråga,
// som bara ber om fälten mallen nedan visar.
const HOME_QUERY = /* GraphQL */ `
  query Home {
    guides {
      slug
      title
      region
      difficulty
      lengthKm
    }
    popularGuides(limit: 6) {
      slug
      title
      region
    }
    regions
    tours(limit: 5) {
      id
      title
      distanceM
    }
  }
`

interface GuideSummary {
  slug: string
  title: string
  region: string
  difficulty: string
  lengthKm: number
}

export interface HomeData {
  guides: GuideSummary[]
  popularGuides: Pick<GuideSummary, 'slug' | 'title' | 'region'>[]
  regions: string[]
  tours: { id: string; title: string; distanceM: number }[]
}

const data = ref<HomeData | null>(null)
const error = ref<string | null>(null)

onMounted(async () => {
  try {
    data.value = await gql<HomeData>(HOME_QUERY)
  } catch (err) {
    error.value = err instanceof Error ? err.message : String(err)
  }
})
</script>

<template>
  <p v-if="error" class="error" role="alert">Kunde inte hämta startsidan: {{ error }}</p>
  <p v-else-if="!data">Laddar...</p>
  <div v-else class="home">
    <section class="hero">
      <h1>Hitta din nästa tur</h1>
      <p>{{ data.guides.length }} guider i {{ data.regions.length }} landskap.</p>
    </section>

    <h2>Populärast just nu</h2>
    <ul class="list">
      <li v-for="g in data.popularGuides" :key="g.slug">
        <RouterLink :to="`/guider/${g.slug}`">{{ g.title }}</RouterLink>
        <span class="muted">{{ g.region }}</span>
      </li>
    </ul>

    <h2>Senaste turerna</h2>
    <ul class="list">
      <li v-for="t in data.tours" :key="t.id">
        <RouterLink :to="`/turer/${t.id}`">{{ t.title }}</RouterLink>
        <span class="muted">{{ km(t.distanceM) }} km</span>
      </li>
    </ul>

    <h2>Alla guider</h2>
    <ul class="list">
      <li v-for="g in data.guides" :key="g.slug">
        <RouterLink :to="`/guider/${g.slug}`">{{ g.title }}</RouterLink>
        <span class="muted">{{ g.region }} · {{ g.difficulty }} · {{ g.lengthKm }} km</span>
      </li>
    </ul>
  </div>
</template>

<style scoped>
/* Vue tar bort mellanslaget först i <span>, så avståndet till länken sätts här. */
.list .muted {
  margin-left: 8px;
}
</style>
