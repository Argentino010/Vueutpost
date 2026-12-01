<script setup lang="ts">
import { useQuery } from '@urql/vue'
import { graphql } from '../gql'
import { km } from '../lib/format'

// Startsidan i React-appen (web/src/pages/Home.jsx) gör fem REST-anrop och använder bara
// en liten del av svaren (skuld #12 och #14). Här hämtas samma innehåll med en enda fråga,
// som bara ber om fälten mallen nedan visar. Typen för svaret genereras av codegen (src/gql/),
// och urqls cache gör att frågan inte skickas igen när man kommer tillbaka till startsidan.
const HomeDocument = graphql(/* GraphQL */ `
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
`)

const { data, fetching, error } = useQuery({ query: HomeDocument })
</script>

<template>
  <p v-if="fetching">Laddar...</p>
  <p v-else-if="error" class="error" role="alert">
    Kunde inte hämta startsidan: {{ error.message }}
  </p>
  <div v-else-if="data" class="home">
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
