<script setup lang="ts">
import { computed } from 'vue'
import type { Guide } from '@utpost/shared'
import { excerpt } from '../lib/guides'

const props = defineProps<{ guide: Guide }>()

// Utdraget visas som ren text, inte som HTML (skuld #6).
const summary = computed(() => excerpt(props.guide.body_html))
</script>

<template>
  <div class="card" style="border: 1px solid #ddd; padding: 12px; border-radius: 4px">
    <h3>
      <RouterLink :to="`/guider/${guide.slug}`">{{ guide.title }}</RouterLink>
    </h3>
    <p class="muted">{{ guide.region }} · {{ guide.difficulty }} · {{ guide.length_km }} km</p>
    <p class="excerpt">{{ summary }}</p>
  </div>
</template>
