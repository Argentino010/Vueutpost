import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import GuidesView from './GuidesView.vue'

vi.mock('../api.js', () => ({
  get: vi.fn().mockResolvedValue([
    { id: 1, slug: 'a', title: 'Björnleden', region: 'Jämtland', body_html: '<p>Fin</p>' },
    { id: 2, slug: 'b', title: 'Hällstigen', region: 'Skåne', body_html: '<p>Lätt</p>' },
  ]),
}))

const stubs = { RouterLink: { template: '<a><slot /></a>' } }

describe('GuidesView', () => {
  it('filtrerar guiderna på landskap när man söker', async () => {
    const wrapper = mount(GuidesView, { global: { stubs } })
    await flushPromises()
    expect(wrapper.text()).toContain('Björnleden')

    await wrapper.find('input').setValue('skåne')
    await wrapper.find('form').trigger('submit')

    expect(wrapper.text()).toContain('Hällstigen')
    expect(wrapper.text()).not.toContain('Björnleden')
  })
})
