<template>
  <v-menu :close-on-content-click="false">
    <template v-slot:activator="{ props }">
      <v-btn
        v-bind="props"
        variant="text"
        size="small"
        icon="settings"
      />
    </template>
    <v-card min-width="280">
      <v-card-title class="text-subtitle-1">
        <v-icon class="mr-2" size="small">settings</v-icon>
        {{ t('grid.settings.title') }}
      </v-card-title>
      <v-card-text>
        <v-checkbox
          v-model="largeTilesModel"
          :label="t('grid.settings.largeTiles')"
          density="compact"
          hide-details
          @update:model-value="updateLargeTiles"
        />
        <v-checkbox
          v-model="preferCancelModel"
          :label="t('grid.settings.preferCancel')"
          density="compact"
          hide-details
          class="mt-2"
          @update:model-value="updatePreferCancel"
        />

        <v-divider class="my-3" />

        <div class="text-caption text-medium-emphasis mb-2">
          {{ t('grid.settings.sortDirection') }}
        </div>
        <v-radio-group
          v-model="sortDirectionModel"
          density="compact"
          hide-details
          @update:model-value="updateSortDirection"
        >
          <v-radio
            :label="t('grid.settings.horizontal')"
            value="horizontal"
            density="compact"
          />
          <v-radio
            :label="t('grid.settings.vertical')"
            value="vertical"
            density="compact"
          />
        </v-radio-group>
      </v-card-text>
    </v-card>
  </v-menu>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref } from 'vue'
import { useSettingsStore } from '@/store/settings.store'

const { t } = useI18n()

const settingsStore = useSettingsStore()

const largeTilesModel = ref(settingsStore.largeTiles)
const preferCancelModel = ref(settingsStore.preferCancelOverQuickStop)
const sortDirectionModel = ref(settingsStore.gridNameSortDirection)

async function updateLargeTiles(value: boolean | null) {
  if (!settingsStore.frontendSettings) return
  await settingsStore.updateFrontendSettings({
    ...settingsStore.frontendSettings,
    largeTiles: value ?? false
  })
}

async function updatePreferCancel(value: boolean | null) {
  if (!settingsStore.frontendSettings) return
  await settingsStore.updateFrontendSettings({
    ...settingsStore.frontendSettings,
    tilePreferCancelOverQuickStop: value ?? false
  })
}

async function updateSortDirection(value: 'horizontal' | 'vertical' | null) {
  if (!settingsStore.frontendSettings || !value) return
  await settingsStore.updateFrontendSettings({
    ...settingsStore.frontendSettings,
    gridNameSortDirection: value
  })
}
</script>
