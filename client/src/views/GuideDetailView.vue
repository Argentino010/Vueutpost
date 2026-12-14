<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useQuery } from '@urql/vue'
import DOMPurify from 'dompurify'
import { graphql } from '../gql'

const GuideDocument = graphql(/* GraphQL */ `
  query Guide($slug: String!) {
    guide(slug: $slug) {
      title
      region
      difficulty
      lengthKm
      bodyHtml
    }
  }
`)

const route = useRoute()
// Reaktiv: byter adressen slug hämtar urql den nya guiden.
const variables = computed(() => ({ slug: String(route.params.slug) }))
const { data, fetching, error } = useQuery({ query: GuideDocument, variables })

// Guidens text är HTML från databasen, och vem som helst kan ändra en guide (skuld #4).
// React-appen visade den som den var, så ett <script> eller onerror hade körts hos alla som
// öppnade sidan (skuld #6). DOMPurify tar bort allt som kan köra kod och behåller rubriker och listor.
const body = computed(() => DOMPurify.sanitize(data.value?.guide?.bodyHtml ?? ''))
</script>

<template>
  <p v-if="fetching">Laddar...</p>
  <p v-else-if="error" class="error" role="alert">Kunde inte hämta guiden: {{ error.message }}</p>
  <p v-else-if="!data?.guide" class="error" role="alert">Det finns ingen guide på den adressen.</p>
  <article v-else class="guide">
    <h1>{{ data.guide.title }}</h1>
    <p class="muted">
      {{ data.guide.region }} · {{ data.guide.difficulty }} · {{ data.guide.lengthKm }} km
    </p>
    <!-- eslint-disable-next-line vue/no-v-html -- tvättad med DOMPurify ovanför -->
    <div v-html="body"></div>
  </article>
</template>
