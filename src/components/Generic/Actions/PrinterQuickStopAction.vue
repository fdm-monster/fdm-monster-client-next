<template>
  <v-tooltip v-if="hasEmergencyStop(printer.printerType)" location="top">
    <template v-slot:activator="{ props }">
      <v-badge
        v-if="printer.enabled"
        class="ms-4"
      >
        <template #badge>
          <v-icon>bolt</v-icon>
        </template>
        <v-btn
          v-bind="props"
          color="secondary"
          size="small"
          rounded
          @click.stop="clickQuickStop"
        >
          <v-icon>dangerous</v-icon>
        </v-btn>
      </v-badge>
    </template>
    <template v-slot:default>{{ t('grid.tile.quickStop') }}</template>
  </v-tooltip>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { PrinterDto } from '@/models/printers/printer.model'
import { hasEmergencyStop } from '@/shared/printer-capabilities.constants'
import { PrintersService } from "@/backend";

const { t } = useI18n()

const props = defineProps<{
  printer: PrinterDto
}>()

async function clickQuickStop() {
  if (!confirm(t('actions.confirmQuickStop'))) return

  await PrintersService.postQuickStopM112Command(props.printer.id)
}
</script>
