<template>
  <BaseDialog
    :id="dialog.dialogId"
    max-width="1000px"
    @before-opened="onBeforeDialogOpened"
    @escape="closeDialog()"
    @opened="onDialogOpened"
  >
    <v-card class="pa-4">
      <v-card-title>
        <span class="text-h5"> {{ t('batchReprint.title') }} </span>
      </v-card-title>
      <v-card-text>
        <v-alert
          v-if="errorLoading?.length"
          color="error"
        >
          {{ errorLoading }}
        </v-alert>
        <span v-if="loading"> {{ t('common.loading') }} </span>
        <div v-else>
          <v-list density="compact">
            <v-list-subheader>
              {{ t('batchReprint.selectFiles') }}
            </v-list-subheader>
            <v-list-group
              v-model="selectedItems"
              multiple
            >
              <v-list-item
                v-for="(item, i) in reprintableFiles"
                :key="i"
                :value="item"
                :disabled="
                  item.connectionState !== 'Operational' ||
                  item.reprintState !== ReprintState.LastPrintReady
                "
              >
                <template #prepend>
                  <v-icon
                    v-if="item.reprintState == ReprintState.LastPrintReady"
                    >checklist</v-icon
                  >
                  <v-icon v-if="item.reprintState == ReprintState.NoLastPrint">
                    question_mark
                  </v-icon>
                  <v-icon
                    v-if="item.reprintState == ReprintState.PrinterNotAvailable"
                  >
                    signal_disconnected
                  </v-icon>
                </template>

                <v-list-item-title v-if="item.file?.path?.length">
                  {{ item.file?.path }}
                  <v-chip v-if="item.connectionState !== 'Operational'">
                    {{ t('batchReprint.printerBusy') }}
                  </v-chip>
                </v-list-item-title>
                <v-list-item-title
                  v-else-if="item.reprintState == ReprintState.NoLastPrint"
                >
                  {{ t('batchReprint.noFile') }}
                </v-list-item-title>
                <v-list-item-title v-else>
                  {{ t('batchReprint.unreachable') }}
                </v-list-item-title>
                <v-list-item-subtitle>
                  {{ t('batchReprint.printerName', { name: printerStore.printer(item.printerId)?.name ?? t('batchReprint.unknownPrinter') }) }}
                </v-list-item-subtitle>
              </v-list-item>
            </v-list-group>
          </v-list>
        </div>

        <div class="mt-3">
          <div v-if="submitting">
            <v-progress-circular
              class="ma-3"
              indeterminate
              color="blue"
            />
            {{ t('batchReprint.submitting') }}
          </div>
          <div v-else-if="selectedItems.length > 0">
            {{ t('batchReprint.selected', { n: selectedItems.length }) }}
          </div>
          <div v-else>{{ t('batchReprint.selectOne') }}</div>
        </div>
        <br />

        <VBtn
          :disabled="submitting || selectedItems.length === 0"
          @click="submitBatchReprints()"
        >
          {{ t('batchReprint.submit') }}
        </VBtn>
      </v-card-text>
      <v-card-actions>
        <v-spacer />
        <v-btn
          variant="text"
          @click="dialog.closeDialog()"
        >
          {{ t('common.close') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </BaseDialog>
</template>
<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { DialogName } from '@/components/Generic/Dialogs/dialog.constants'
import { useDialog } from '@/shared/dialog.composable'
import { ref } from 'vue'
import { BatchService } from '@/backend/batch.service'
import { ReprintFileDto, ReprintState } from '@/models/batch/reprint.dto'
import { usePrinterStore } from '@/store/printer.store'
import { errorSummary } from '@/utils/error.utils'
import { useSnackbar } from '@/shared/snackbar.composable'

const { t } = useI18n()

const printerStore = usePrinterStore()
const inputPrinterIds = ref()
const dialog = useDialog(DialogName.BatchReprintDialog)
const loading = ref(false)
const submitting = ref(false)
const reprintableFiles = ref<ReprintFileDto[]>([])
const selectedItems = ref<ReprintFileDto[]>([])
const errorLoading = ref('')
const snackbar = useSnackbar()

function onBeforeDialogOpened(_: number[]) {
  loading.value = true
}

async function onDialogOpened(printerIds: number[]) {
  inputPrinterIds.value = printerIds
  try {
    const response = await BatchService.batchGetLastPrintedFiles(
      inputPrinterIds.value
    )
    reprintableFiles.value = response
    selectedItems.value = response.filter(
      (r) =>
        r.connectionState === 'Operational' &&
        r.reprintState == ReprintState.LastPrintReady
    )
  } catch (e: any) {
    errorLoading.value = e.code.toString() ?? ''
  }

  loading.value = false
}

async function submitBatchReprints() {
  submitting.value = true
  try {
    await BatchService.batchReprintFiles(
      selectedItems.value
        .filter((v) => v.file?.path)
        .map((v) => ({
          printerId: v.printerId,
          path: v.file?.path || ''
        }))
    )
    printerStore.clearSelectedPrinters()
    snackbar.info(t('batchReprint.done'), t('batchReprint.doneSubtitle'), 5000)
    closeDialog()
  } catch (e: any) {
    errorLoading.value = errorSummary(e)
  } finally {
    submitting.value = false
  }
}

function closeDialog() {
  dialog.closeDialog(dialog.context())
}
</script>
