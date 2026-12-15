<template>
  <BaseDialog
    :id="dialog.dialogId"
    :max-width="'800px'"
    @escape="closeDialog()"
  >
    <v-card>
      <v-card-title class="d-flex align-center py-3 px-4 bg-warning">
        <v-icon class="mr-2" size="large">build_circle</v-icon>
        <div>
          <div class="text-h6">{{ t('maintenanceDialog.title') }}</div>
          <div class="text-caption">{{ printer?.name }}</div>
        </div>
        <v-spacer />
        <v-btn
          icon="close"
          variant="text"
          @click="closeDialog()"
        />
      </v-card-title>

      <v-divider />

      <v-card-text class="pa-4">
        <!-- Issue/Cause Section -->
        <div class="mb-4">
          <div class="text-subtitle-1 font-weight-bold mb-2">
            <v-icon class="mr-1" color="warning">warning</v-icon>
            {{ t('maintenanceDialog.whatIssue') }}
          </div>

          <v-select
            v-model="selectedQuickItems"
            :items="quickItems"
            :label="t('maintenanceDialog.quickSelect')"
            prepend-inner-icon="category"
            variant="outlined"
            density="comfortable"
            multiple
            chips
            closable-chips
            clearable
            :hint="t('maintenanceDialog.quickSelectHint')"
            persistent-hint
            @update:model-value="updateCauseFromSelection()"
          >
            <template #chip="{ item, props }">
              <v-chip
                v-bind="props"
                color="warning"
                variant="tonal"
                size="small"
                closable
              >
                {{ item.title }}
              </v-chip>
            </template>
          </v-select>
        </div>

        <!-- Cause Field -->
        <div class="mb-4">
          <v-textarea
            v-model="formData.cause"
            :label="t('maintenanceDialog.cause') + ' *'"
            prepend-inner-icon="description"
            variant="outlined"
            rows="2"
            auto-grow
            :placeholder="t('maintenanceDialog.causePlaceholder')"
            :hint="t('maintenanceDialog.causeHint')"
            persistent-hint
          />
        </div>

        <v-divider class="my-4" />

        <!-- Parts Section -->
        <div class="mb-4">
          <div class="text-subtitle-1 font-weight-bold mb-2">
            <v-icon class="mr-1" color="info">build</v-icon>
            {{ t('maintenanceDialog.parts') }}
          </div>

          <v-combobox
            v-model="formData.partsInvolved"
            :items="commonParts"
            :label="t('maintenanceDialog.partsLabel')"
            prepend-inner-icon="inventory_2"
            variant="outlined"
            density="comfortable"
            multiple
            chips
            closable-chips
            clearable
            :hint="t('maintenanceDialog.partsHint')"
            persistent-hint
          >
            <template #chip="{ item, props }">
              <v-chip
                v-bind="props"
                color="info"
                variant="tonal"
                size="small"
                closable
              >
                <v-icon start size="x-small">build</v-icon>
                {{ item.title }}
              </v-chip>
            </template>
          </v-combobox>
        </div>

        <v-divider class="my-4" />

        <!-- Additional Notes -->
        <div>
          <div class="text-subtitle-1 font-weight-bold mb-2">
            <v-icon class="mr-1" color="secondary">note</v-icon>
            {{ t('maintenanceDialog.notes') }}
          </div>

          <v-textarea
            v-model="formData.notes"
            :label="t('maintenanceDialog.notesLabel')"
            prepend-inner-icon="notes"
            variant="outlined"
            rows="3"
            auto-grow
            :placeholder="t('maintenanceDialog.notesPlaceholder')"
            :hint="t('maintenanceDialog.notesHint')"
            persistent-hint
          />
        </div>

        <!-- Info Card -->
        <v-alert
          type="info"
          variant="tonal"
          density="compact"
          class="mt-4"
        >
          <template #prepend>
            <v-icon>info</v-icon>
          </template>
          {{ t('maintenanceDialog.warning') }}
        </v-alert>
      </v-card-text>

      <v-divider />

      <v-card-actions class="px-4 py-3">
        <v-spacer />
        <v-btn
          variant="text"
          @click="closeDialog()"
        >
          {{ t('common.cancel') }}
        </v-btn>
        <v-btn
          color="warning"
          variant="elevated"
          prepend-icon="build_circle"
          :disabled="!formData.cause"
          @click="submit()"
        >
          {{ t('maintenanceDialog.title') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </BaseDialog>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { computed, ref } from 'vue'
import { PrinterMaintenanceLogService } from '@/backend/printer-maintenance-log.service'
import { usePrinterStore } from '@/store/printer.store'
import { DialogName } from '@/components/Generic/Dialogs/dialog.constants'
import { useDialog } from '@/shared/dialog.composable'

const { t } = useI18n()

const selectedQuickItems = ref<string[]>([])
// Presets are written into the log in the language of whoever creates it
const quickItems = computed(() => [
  t('maintenanceDialog.issues.nozzleClog'),
  t('maintenanceDialog.issues.bedLeveling'),
  t('maintenanceDialog.issues.thermalRunaway'),
  t('maintenanceDialog.issues.maxtempError'),
  t('maintenanceDialog.issues.mintempNozzle'),
  t('maintenanceDialog.issues.mintempHeatbed'),
  t('maintenanceDialog.issues.preheatError'),
  t('maintenanceDialog.issues.bedThermalRunaway'),
  t('maintenanceDialog.issues.blob'),
  t('maintenanceDialog.issues.cableIssue'),
  t('maintenanceDialog.issues.fanFailure'),
  t('maintenanceDialog.issues.extruderIssue'),
  t('maintenanceDialog.issues.axisProblem'),
  t('maintenanceDialog.issues.thermistorFault'),
  t('maintenanceDialog.issues.motherboard'),
  t('maintenanceDialog.issues.brokenPart'),
  t('maintenanceDialog.issues.scheduledMaintenance'),
  t('maintenanceDialog.issues.cleaningRequired'),
  t('maintenanceDialog.issues.other')
])

const commonParts = computed(() => [
  t('maintenanceDialog.partsList.nozzle'),
  t('maintenanceDialog.partsList.hotend'),
  t('maintenanceDialog.partsList.heatbed'),
  t('maintenanceDialog.partsList.thermistorNozzle'),
  t('maintenanceDialog.partsList.thermistorHeatbed'),
  t('maintenanceDialog.partsList.heaterCartridge'),
  t('maintenanceDialog.partsList.fanHotend'),
  t('maintenanceDialog.partsList.fanPartCooling'),
  t('maintenanceDialog.partsList.fanBoard'),
  t('maintenanceDialog.partsList.extruder'),
  t('maintenanceDialog.partsList.bowdenTube'),
  t('maintenanceDialog.partsList.buildPlate'),
  t('maintenanceDialog.partsList.beltXAxis'),
  t('maintenanceDialog.partsList.beltYAxis'),
  t('maintenanceDialog.partsList.leadScrew'),
  t('maintenanceDialog.partsList.stepperMotor'),
  t('maintenanceDialog.partsList.powerSupply'),
  t('maintenanceDialog.partsList.motherboard'),
  t('maintenanceDialog.partsList.lcdScreen'),
  t('maintenanceDialog.partsList.usbCable'),
  t('maintenanceDialog.partsList.filamentSensor'),
  t('maintenanceDialog.partsList.bltouchProbe'),
  t('maintenanceDialog.partsList.endstopSwitch')
])

const formData = ref<{
  cause?: string
  notes?: string
  partsInvolved?: string[]
}>({
  partsInvolved: []
})

const printersStore = usePrinterStore()
const dialog = useDialog(DialogName.PrinterMaintenanceDialog)
const printer = computed(() => {
  const context = dialog.context()
  return context?.printerId ? printersStore.printer(context.printerId) : undefined
})

const updateCauseFromSelection = () => {
  if (selectedQuickItems.value.length > 0) {
    formData.value.cause = selectedQuickItems.value.join(', ')
  }
}

const submit = async () => {
  const printerId = printer.value?.id
  if (!printerId || !formData.value.cause) {
    return
  }

  await PrinterMaintenanceLogService.create({
    printerId,
    metadata: {
      cause: formData.value.cause,
      notes: formData.value.notes,
      partsInvolved: formData.value.partsInvolved
    }
  })

  // Reset form
  formData.value = { partsInvolved: [] }
  selectedQuickItems.value = []
  closeDialog()
}

const closeDialog = () => {
  selectedQuickItems.value = []
  formData.value = { partsInvolved: [] }
  dialog.closeDialog()
}
</script>

<style scoped>
.bg-warning {
  background-color: rgba(var(--v-theme-warning), 0.1);
}
</style>

