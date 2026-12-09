<template>
  <v-card>
    <v-card-text>
      <SettingSection
        :title="t('emergency.disableTitle')"
        :tooltip="t('emergency.disableTooltip')"
      >
        <v-btn
          :disabled="isLoading || noPrintersOrAllDisabled"
          color="primary"
          @click="batchToggleEnabled(false)"
        >
          {{ t('emergency.disable') }}
        </v-btn>
        <v-progress-circular
          v-if="isLoading"
          class="ml-2"
          indeterminate
          size="30"
          width="4"
        />
        <v-icon
          v-if="noPrintersOrAllDisabled"
          class="ml-2"
          color="warning"
        >
          warning
        </v-icon>
      </SettingSection>

      <v-divider />

      <SettingSection
        :title="t('emergency.enableTitle')"
        :tooltip="t('emergency.enableTooltip')"
      >
        <v-btn
          :disabled="isLoading || noPrintersOrAllEnabled"
          color="primary"
          @click="batchToggleEnabled(true)"
        >
          {{ t('emergency.enable') }}
        </v-btn>
        <v-progress-circular
          v-if="isLoading"
          class="ml-2"
          indeterminate
          size="30"
          width="4"
        />
        <v-icon
          v-if="noPrintersOrAllEnabled"
          class="ml-2"
          color="warning"
        >
          warning
        </v-icon>
      </SettingSection>

      <v-divider v-if="hasUsbPrinters" />

      <SettingSection
        v-if="hasUsbPrinters"
        :title="t('emergency.usbTitle')"
        :tooltip="t('emergency.usbTooltip')"
      >
        <v-btn
          :disabled="isLoading || noPrintersOrAllDisabled"
          color="primary"
          @click="connectUSBs"
        >
          <v-icon class="mr-2">usb</v-icon>
          {{ t('emergency.usb') }}
        </v-btn>
        <v-progress-circular
          v-if="isLoading"
          class="ml-2"
          indeterminate
          size="30"
          width="4"
        />
      </SettingSection>

      <SettingSection
        :title="t('emergency.socketTitle')"
        :tooltip="t('emergency.socketTooltip')"
      >
        <v-btn
          :disabled="isLoading || noPrintersOrAllDisabled"
          color="primary"
          @click="connectSockets"
        >
          <v-icon class="mr-2">hub</v-icon>
          {{ t('emergency.socket') }}
        </v-btn>
        <v-progress-circular
          v-if="isLoading"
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
import { computed, ref } from 'vue'
import { BatchService } from '@/backend/batch.service'
import { usePrinterStore } from '@/store/printer.store'
import SettingSection from '@/components/Settings/Shared/SettingSection.vue'
import { hasSerialConnection } from '@/shared/printer-capabilities.constants'

const { t } = useI18n()

const printerStore = usePrinterStore()

const isLoading = ref(false)

const hasUsbPrinters = computed(() => {
  return printerStore.printers.some(p => hasSerialConnection(p.printerType))
})

const noPrintersOrAllDisabled = computed(() => {
  return (
    printerStore.printers.every((printer) => !printer.enabled)
  )
})

const noPrintersOrAllEnabled = computed(() => {
  return (
    printerStore.printers.every((printer) => !!printer.enabled)
  )
})

async function batchToggleEnabled(enabled: boolean) {
  if (!confirm(t('emergency.confirmToggle'))) {
    return
  }

  isLoading.value = true
  try {
    await BatchService.batchToggleEnabled(
      printerStore.printers.map((p) => p.id),
      enabled
    )
  } finally {
    isLoading.value = false
  }
}

async function connectUSBs() {
  if (!confirm(t('emergency.confirmUsb'))) {
    return
  }
  try {
    await BatchService.batchConnectUsb(printerStore.printers.map((p) => p.id))
  } finally {
    isLoading.value = false
  }
}

async function connectSockets() {
  if (!confirm(t('emergency.confirmSocket'))) {
    return
  }
  isLoading.value = true
  await BatchService.batchConnectSocket(printerStore.printers.map((p) => p.id))
  isLoading.value = false
}
</script>
