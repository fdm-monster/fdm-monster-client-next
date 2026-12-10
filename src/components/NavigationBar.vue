<template>
  <v-navigation-drawer
    permanent
    rail
  >
    <div class="d-flex justify-center align-center logo-container">
      <v-img
        alt="FDM Monster Logo"
        :src="imgLogo"
        class="logo-image"
        transition="scale-transition"
      />
    </div>

    <v-divider />

    <v-list
      density="compact"
      nav
    >
      <v-tooltip
        v-for="([icon, title, path], i) in items"
        :key="i"
        location="end"
      >
        <template #activator="{ props }">
          <v-list-item
            v-bind="props"
            :to="path"
            :prepend-icon="icon"
            density="comfortable"
            router-link
          />
        </template>
        <span>{{ t(title) }}</span>
      </v-tooltip>
    </v-list>
  </v-navigation-drawer>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import imgLogo from '@/assets/logo.png'

const { t } = useI18n()

// [icon, translation key, path]
const items = [
  ['dashboard', 'nav.dashboard', '/dashboard'],
  ['view_module', 'nav.printerGrid', '/printer-grid'],
  ['mdi:mdi-printer', 'nav.printers', '/printer-list'],
  ['mdi:mdi-camera', 'nav.cameras', '/cameras'],
  ['mdi:mdi-history', 'nav.printJobs', '/jobs'],
  ['mdi:mdi-folder', 'nav.files', '/files'],
  ['mdi:mdi-bug', 'nav.maintenance', '/maintenance-logs'],
  ['mdi:mdi-cog', 'nav.settings', '/settings']
]
</script>

<style scoped>
.logo-container {
  height: 64px;
}

.logo-image {
  width: 40px;
  max-width: 40px;
  max-height: 40px;
}
</style>
