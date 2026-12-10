import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h } from 'vue'
import { VApp } from 'vuetify/components'
import { createPinia, setActivePinia } from 'pinia'
import { createVuetify } from 'vuetify'
import { createRouter, createWebHistory } from 'vue-router'
import { VueQueryPlugin, QueryClient } from '@tanstack/vue-query'
import { i18n } from '@/plugins/i18n'
import TopBar from '@/components/TopBar.vue'
import { useAuthStore } from '@/store/auth.store'

// The top bar menus load printers/queues: stub them, only the language entry point matters here
const stubs = { PrinterStatusMenu: true, QueueMenu: true, PrintJobsMenu: true, HelpOverlay: true }

function mountTopBar(loggedIn: boolean) {
  const pinia = createPinia()
  setActivePinia(pinia)
  const authStore = useAuthStore()
  if (loggedIn) {
    // Unsigned token with a future expiry: only its claims are read on the client
    const payload = btoa(JSON.stringify({ userId: 1, exp: Math.floor(Date.now() / 1000) + 3600 }))
    authStore.token = `${ btoa('{"alg":"none"}') }.${ payload }.`
  }
  const router = createRouter({ history: createWebHistory(), routes: [{ path: '/', component: { template: '<div/>' } }] })
  return mount(
    { render: () => h(VApp, () => h(TopBar)) },
    {
      global: {
        plugins: [createVuetify(), pinia, router, i18n, [VueQueryPlugin, { queryClient: new QueryClient() }]],
        stubs
      }
    }
  )
}

describe('TopBar language', () => {
  it('shows a language button when nobody is logged in (login disabled)', async () => {
    const wrapper = mountTopBar(false)
    await flushPromises()
    expect(wrapper.find('[data-testid="language-button"]').exists()).toBe(true)
  })

  it('keeps the language inside the account menu for logged in users', async () => {
    const wrapper = mountTopBar(true)
    await flushPromises()
    expect(wrapper.find('[data-testid="language-button"]').exists()).toBe(false)
  })
})
