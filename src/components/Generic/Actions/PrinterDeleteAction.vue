<template>
  <v-tooltip location="top">
    <template v-slot:activator="{ props }">
      <v-btn
        v-bind="props"
        class="ms-4"
        color="secondary"
        size="small"
        rounded
        @click.prevent.stop="deletePrinter"
      >
        <v-icon>delete</v-icon>
      </v-btn>
    </template>
    <template v-slot:default>{{ t('actions.deletePrinter') }}</template>
  </v-tooltip>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { PrinterDto } from '@/models/printers/printer.model'
import { usePrinterStore } from '@/store/printer.store'
import { usePrinterStateStore } from '@/store/printer-state.store'

const { t } = useI18n()

const props = defineProps<{
  printer: PrinterDto
}>()

const printersStore = usePrinterStore()
const printerStateStore = usePrinterStateStore()

async function deletePrinter() {
  if (!confirm(t('actions.confirmDeletePrinter'))) return

  await printersStore.deletePrinter(props.printer.id)

  // This is a best-effort, the socket-io updates will decide eventually
  printerStateStore.deletePrinterEvents(props.printer.id)
}
</script>
