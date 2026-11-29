<script setup lang="ts">
import { computed } from 'vue'
import type { Guide } from '@utpost/shared'

const props = defineProps<{ guide: Guide }>()

// React-appen klistrade in de första 180 tecknen av guidens HTML med
// dangerouslySetInnerHTML (skuld #6). Här visas samma början, men som ren text.
const excerpt = computed(() => {
  const doc = new DOMParser().parseFromString(props.guide.body_html ?? '', 'text/html')
  const text = (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim()
  return text.length > 180 ? `${text.slice(0, 180)}…` : text
})
</script>

<template>
  <div class="card" style="border: 1px solid #ddd; padding: 12px; border-radius: 4px">
    <h3>
      <RouterLink :to="`/guider/${guide.slug}`">{{ guide.title }}</RouterLink>
    </h3>
    <p class="muted">{{ guide.region }} · {{ guide.difficulty }} · {{ guide.length_km }} km</p>
    <p class="excerpt">{{ excerpt }}</p>
  </div>
</template>
