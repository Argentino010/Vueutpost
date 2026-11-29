import { render } from '@testing-library/vue'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Component } from 'vue'

const Empty = { template: '<div />' }

/**
 * Renderar en komponent med riktig router (i minnet) och en ny Pinia.
 * `path` är adressen komponenten visas på, `pattern` är routen den matchar.
 */
export const renderPage = async (component: Component, path = '/', pattern = path) => {
  const pinia = createPinia()
  setActivePinia(pinia)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: pattern, component },
      { path: '/:rest(.*)*', component: Empty },
    ],
  })
  await router.push(path)
  await router.isReady()
  const result = render(component, { global: { plugins: [router, pinia] } })
  return { ...result, router }
}
