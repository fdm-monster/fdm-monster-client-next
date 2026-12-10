<template>
  <v-card>
    <v-card-text>
      <SettingSection :title="t('diagnostics.sentryTitle')">
        <v-checkbox
          v-model="sentryDiagnosticsEnabled"
          :label="t('diagnostics.sentryEnable')"
          @change="saveSentryDiagnosticsSettings"
        />
        <v-btn
          color="secondary"
          @click="sendTestSentryException()"
        >
          <v-icon class="pr-2">bug_report</v-icon>
          {{ t('diagnostics.testError') }}
        </v-btn>
      </SettingSection>

      <v-divider />

      <SettingSection
        :usecols="false"
        :title="t('diagnostics.downloadTitle')"
      >
        <v-row>
          <v-col cols="3">
            <v-btn
              color="primary"
              @click="downloadLogDump()"
            >
              <v-icon>download</v-icon>
              {{ t('diagnostics.download') }}
            </v-btn>
          </v-col>
        </v-row>
      </SettingSection>

      <v-divider />

      <SettingSection :title="t('diagnostics.clearTitle')">
        <v-btn
          color="default"
          @click="clearOldLogFiles()"
        >
          <v-icon>download</v-icon>
          {{ t('diagnostics.clear') }}
        </v-btn>
      </SettingSection>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { onMounted, ref } from 'vue'
import { useSettingsStore } from '@/store/settings.store'
import { SettingsService } from '@/backend'
import { setSentryEnabled } from '@/utils/sentry.util'
import { ServerPrivateService } from '@/backend/server-private.service'
import { useSnackbar } from '@/shared/snackbar.composable'
import { captureException } from '@sentry/vue'
import SettingSection from '@/components/Settings/Shared/SettingSection.vue'

const { t } = useI18n()

const snackBar = useSnackbar()
const settingsStore = useSettingsStore()
const sentryDiagnosticsEnabled = ref(false)
onMounted(async () => {
  await settingsStore.loadSettings()
  sentryDiagnosticsEnabled.value =
    settingsStore.serverSettings?.sentryDiagnosticsEnabled || false
})

async function saveSentryDiagnosticsSettings() {
  await SettingsService.setSentryDiagnosticsSettings(
    sentryDiagnosticsEnabled.value
  )
  setSentryEnabled(sentryDiagnosticsEnabled.value)
}

async function sendTestSentryException() {
  const text = `Test Error ${Date.now()} Sentry enabled: ${
    sentryDiagnosticsEnabled.value
  }`
  try {
    throw new Error(text)
  } catch (e) {
    captureException(e)
    snackBar.openInfoMessage({
      title: t('diagnostics.testSent'),
      subtitle: t('diagnostics.testContent', { text })
    })
  }
}

async function downloadLogDump() {
  await ServerPrivateService.downloadLogDump()
}

async function clearOldLogFiles() {
  await ServerPrivateService.clearLogFilesOlderThanWeek()
  snackBar.openInfoMessage({
    title: t('diagnostics.done'),
    subtitle: t('diagnostics.cleared')
  })
}
</script>
