<template>
  <v-card>
    <v-card-text>
      <SettingSection
        v-if="settingsStore.settings?.timeout"
        :title="t('printerSettings.apiTimeout')"
        :tooltip="t('printerSettings.apiTimeoutTooltip')"
      >
        <v-text-field
          v-model="settingsStore.settings.timeout.apiTimeout"
          :label="t('printerSettings.connectionTimeout')"
          min="0"
          type="number"
          @change="updateTimeoutSettings"
        />
        <v-progress-circular
          v-if="loading.timeoutSettings"
          class="ml-2"
          indeterminate
          size="30"
          width="4"
        />
      </SettingSection>

      <SettingSection
        v-if="settingsStore.settings?.timeout"
        :title="t('printerSettings.uploadTimeout')"
        :tooltip="t('printerSettings.uploadTimeoutTooltip')"
      >
        <v-text-field
          v-model="settingsStore.settings.timeout.apiUploadTimeout"
          :label="t('printerSettings.uploadTimeout')"
          min="0"
          type="number"
          @change="updateTimeoutSettings"
        />
        <v-progress-circular
          v-if="loading.timeoutSettings"
          class="ml-2"
          indeterminate
          size="30"
          width="4"
        />
      </SettingSection>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { ref } from "vue";
import { useSnackbar } from "@/shared/snackbar.composable";
import { useSettingsStore } from "@/store/settings.store";
import SettingSection from "@/components/Settings/Shared/SettingSection.vue";

const { t } = useI18n()

const settingsStore = useSettingsStore();
const snackbar = useSnackbar();

const loading = ref({
  timeoutSettings: false,
});

async function updateTimeoutSettings() {
  settingsStore.settings!.timeout.apiTimeout = Number.parseInt(settingsStore.settings!.timeout.apiTimeout.toString());
  settingsStore.settings!.timeout.apiUploadTimeout = Number.parseInt(settingsStore.settings!.timeout.apiUploadTimeout.toString());
  if (!settingsStore.settings?.timeout?.apiTimeout) {
    snackbar.error(t('printerSettings.notSet'));
    return;
  }
  if (settingsStore.settings.timeout.apiTimeout < 1000) {
    snackbar.error(t('printerSettings.tooLow'));
    settingsStore.settings.timeout.apiTimeout = 1000;
  }
  if (settingsStore.settings.timeout.apiUploadTimeout < 10000) {
    snackbar.error(t('printerSettings.uploadTooLow'));
    settingsStore.settings.timeout.apiUploadTimeout = 10000;
  } else {
    loading.value.timeoutSettings = true;
    try {
      await settingsStore.updateTimeoutSettings(settingsStore.settings.timeout);
      snackbar.info(t('printerSettings.updated'));
    } finally {
      loading.value.timeoutSettings = false;
    }
  }
}
</script>
