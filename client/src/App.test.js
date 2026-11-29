// Röktest för M1: visar att pipelinen kör tester. Riktiga tester kommer i M2.
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import App from './App.vue'

describe('App', () => {
  it('visar loggan', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: { template: '<p>start</p>' } }],
    })
    router.push('/')
    await router.isReady()
    const wrapper = mount(App, { global: { plugins: [router, createPinia()] } })
    expect(wrapper.text()).toContain('Utpost')
  })
})
