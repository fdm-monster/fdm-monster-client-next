<template>
  <v-tooltip v-if="canSyncName(printer.printerType)" location="top">
    <template #activator="{ props }">
      <v-btn
        v-bind="props"
        color="secondary"
        class="ms-4"
        size="small"
        rounded
        @click.c.capture.native.stop="syncPrinterName()"
      >
        <v-icon>badge</v-icon>
      </v-btn>
    </template>
    <template #default> {{ t('actions.syncName') }} </template>
  </v-tooltip>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { PrinterDto } from '@/models/printers/printer.model'
import { PrinterSettingsService } from '@/backend/printer-settings.service'
import { useSnackbar } from '@/shared/snackbar.composable'
import { canSyncName } from '@/shared/printer-capabilities.constants'

const { t } = useI18n()

const props = defineProps<{
  printer: PrinterDto
}>()

const snackbar = useSnackbar()

async function syncPrinterName() {
  await PrinterSettingsService.syncPrinterName(props.printer.id)
  snackbar.openInfoMessage({
    title: t('actions.syncedName')
  })
}
</script>
