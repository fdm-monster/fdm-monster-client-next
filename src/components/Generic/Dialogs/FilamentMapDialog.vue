<template>
  <BaseDialog :id="dialogId" max-width="640px" @escape="cancel()">
    <v-card v-if="context">
      <v-card-title class="d-flex align-center">
        <v-icon class="mr-2">palette</v-icon>
        <span>Choose the tool head for each filament</span>
      </v-card-title>
      <v-card-subtitle class="text-wrap">
        {{ context.fileName }}<span v-if="context.printerName"> → {{ context.printerName }}</span>
      </v-card-subtitle>

      <v-card-text>
        <v-alert
          v-if="!rows.length"
          type="info"
          variant="tonal"
          density="compact"
          class="mb-4"
        >
          The filaments of this file could not be read; the printer will use its default tool heads.
        </v-alert>

        <div
          v-for="row in rows"
          :key="row.slot.tool"
          class="d-flex align-center flex-wrap ga-3 mb-3"
          data-testid="filament-map-row"
        >
          <div class="d-flex align-center ga-2 slot-label">
            <span class="filament-color-dot" :style="{ backgroundColor: row.slot.color ?? 'transparent' }" />
            <div>
              <div class="text-body-2 font-weight-medium">Filament {{ row.slot.tool + 1 }}</div>
              <div class="text-caption text-medium-emphasis">
                {{ row.slot.type ?? '?' }}<span v-if="row.slot.grams"> · {{ row.slot.grams.toFixed(1) }} g</span>
              </div>
            </div>
          </div>

          <v-icon>arrow_forward</v-icon>

          <v-select
            v-model="selectedHeads[row.slot.tool]"
            :items="headItems"
            item-title="title"
            item-value="value"
            item-props="props"
            density="compact"
            variant="outlined"
            hide-details
            class="head-select"
            :data-testid="`filament-map-head-${row.slot.tool}`"
          >
            <template #selection="{ item }">
              <span class="filament-color-dot mr-2" :style="{ backgroundColor: item.raw.color ?? 'transparent' }" />
              {{ item.raw.title }}
            </template>
            <template #item="{ props, item }">
              <v-list-item v-bind="props">
                <template #prepend>
                  <span class="filament-color-dot mr-3" :style="{ backgroundColor: item.raw.color ?? 'transparent' }" />
                </template>
              </v-list-item>
            </template>
          </v-select>

          <div v-if="row.warnings.length" class="w-100">
            <v-chip
              v-for="warning in row.warnings"
              :key="warning"
              size="x-small"
              color="warning"
              variant="tonal"
              class="mr-1"
              prepend-icon="warning"
            >
              {{ warning }}
            </v-chip>
          </div>
        </div>

        <v-divider class="my-3" />

        <div class="d-flex flex-wrap ga-4">
          <v-checkbox v-model="bedLevel" label="Bed leveling" density="compact" hide-details />
          <v-checkbox v-model="flowCalibrate" label="Flow calibration" density="compact" hide-details />
          <v-checkbox v-model="timelapse" label="Timelapse" density="compact" hide-details />
        </div>
      </v-card-text>

      <v-card-actions>
        <v-spacer />
        <v-btn variant="text" @click="cancel()">Cancel</v-btn>
        <v-btn
          color="success"
          variant="elevated"
          prepend-icon="play_arrow"
          :disabled="!canPrint"
          data-testid="filament-map-print"
          @click="print()"
        >
          Print
        </v-btn>
      </v-card-actions>
    </v-card>
  </BaseDialog>
</template>

<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import BaseDialog from '@/components/Generic/Dialogs/BaseDialog.vue'
import { DialogName } from './dialog.constants'
import { useDialog } from '@/shared/dialog.composable'
import type { FilamentMapDialogContext, FilamentMapDialogOutput } from './dialog.types'

const dialogId = DialogName.FilamentMapDialog
const dialog = useDialog<typeof dialogId, FilamentMapDialogContext, FilamentMapDialogOutput | undefined>(dialogId)

const context = computed(() => (dialog.isDialogOpened() ? dialog.context() : undefined))
const selectedHeads = ref<Record<number, number | null>>({})
const bedLevel = ref(true)
const flowCalibrate = ref(true)
const timelapse = ref(false)

watch(context, (ctx) => {
  if (!ctx) return
  selectedHeads.value = Object.fromEntries(ctx.mapping.suggested.map((entry) => [entry.tool, entry.head]))
}, { immediate: true })

const headItems = computed(() =>
  (context.value?.mapping.loaded ?? []).map((head) => ({
    value: head.head,
    color: head.color,
    title: `Head ${ head.head + 1 }` + (head.loaded ? ` · ${ [head.type, head.vendor].filter(Boolean).join(' ') }` : ' · empty'),
    props: { disabled: !head.loaded }
  }))
)

const rows = computed(() => {
  const mapping = context.value?.mapping
  if (!mapping) return []
  return mapping.required.map((slot) => {
    const headIndex = selectedHeads.value[slot.tool]
    const head = mapping.loaded.find((h) => h.head === headIndex)
    const warnings: string[] = []
    if (headIndex === null || headIndex === undefined) {
      warnings.push('No filament loaded')
    } else if (head && slot.type && head.type && slot.type.toUpperCase() !== head.type.toUpperCase()) {
      warnings.push(`File expects ${ slot.type }, head has ${ head.type }`)
    }
    const sharedWith = mapping.required.filter(
      (other) => other.tool !== slot.tool && headIndex !== null && selectedHeads.value[other.tool] === headIndex
    )
    if (sharedWith.length) {
      warnings.push(`Same head as filament ${ sharedWith.map((o) => o.tool + 1).join(', ') }`)
    }
    return { slot, warnings }
  })
})

const canPrint = computed(() =>
  rows.value.every((row) => selectedHeads.value[row.slot.tool] !== null && selectedHeads.value[row.slot.tool] !== undefined)
)

function cancel() {
  dialog.closeDialog(undefined)
}

function print() {
  const mapTable = rows.value.map((row) => [row.slot.tool, selectedHeads.value[row.slot.tool]] as [number, number])
  dialog.closeDialog({
    filamentMap: mapTable.length
      ? { mapTable, bedLevel: bedLevel.value, flowCalibrate: flowCalibrate.value, timelapse: timelapse.value }
      : null
  })
}
</script>

<style scoped>
.filament-color-dot {
  display: inline-block;
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1px solid rgba(var(--v-border-color), 0.6);
}

.slot-label {
  min-width: 140px;
}

.head-select {
  min-width: 220px;
  flex: 1;
}
</style>
