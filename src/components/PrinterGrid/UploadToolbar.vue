<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { computed } from "vue";
import { useDialog } from "@/shared/dialog.composable";
import { DialogName } from "@/components/Generic/Dialogs/dialog.constants";
import { convertMultiPrinterFileToQueue } from "@/utils/uploads-state.utils";
import { PrinterDto } from "@/models/printers/printer.model";
import { PrintersService } from "@/backend";
import { usePrinterStore } from "@/store/printer.store";
import { usePrinterStateStore } from "@/store/printer-state.store";
import { useUploadsStore } from "@/store/uploads.store";
import { useSnackbar } from "@/shared/snackbar.composable";
import { formatFileSize } from "@/utils/file-size.util";

const { t } = useI18n()

const printersStore = usePrinterStore()
const printerStateStore = usePrinterStateStore()
const uploadsStore = useUploadsStore()
const snackbar = useSnackbar()

const selectedFile = ref<File | undefined>(undefined)
const fileUpload = ref<HTMLInputElement | null>(null)
const hasPrintersSelected = computed(
  () => printersStore.selectedPrinters.length > 0
)
const selectedPrinters = computed(() => printersStore.selectedPrinters)

const filesSelected = () => {
  if (fileUpload.value && fileUpload.value.files) {
    selectedFile.value = fileUpload.value.files[0]
  } else {
    selectedFile.value = undefined
  }
}
const deselectFile = () => {
  if (fileUpload.value) {
    fileUpload.value.value = ''
    selectedFile.value = undefined
  }
}
const batchReprintFiles = async () => {
  const printerIds = printersStore.selectedPrinters?.map((p) => p.id) ?? []
  const output = await useDialog(DialogName.BatchReprintDialog).handleAsync(
    printerIds as any
  )
  console.log('[PrinterGridView] Dialog completed', output)
}
const uploadFile = (startPrint: boolean) => {
  const selectedPrintersValue = selectedPrinters.value
  const accessiblePrinters = selectedPrintersValue.filter((p) =>
    printerStateStore.isApiResponding(p.id)
  )

  if (!selectedFile.value) return

  // Checking and informing user
  const incompleteListCount =
    selectedPrintersValue.length - accessiblePrinters.length
  if (incompleteListCount > 0) {
    snackbar.openInfoMessage({
      title: t('grid.upload.inaccessible', { n: incompleteListCount }),
      subtitle: t('grid.upload.skipped')
    })
  }

  const uploads = convertMultiPrinterFileToQueue(
    accessiblePrinters,
    selectedFile.value,
    startPrint
  )
  uploadsStore.queueUploads(uploads)

  if (fileUpload.value) {
    fileUpload.value.value = ''
  }
  clearSelectedPrinters()
}
const deselectPrinter = (printer: PrinterDto) => {
  printersStore.toggleSelectedPrinter(printer)
}
const clearSelectedPrinters = () => {
  printersStore.clearSelectedPrinters()
}

const openPrinter = (printer: PrinterDto) => {
  PrintersService.openPrinterURL(printer.printerURL)
}
</script>

<template>
  <v-banner
    v-drop-upload="{ printers: selectedPrinters }"
  >
    <v-row style="margin-bottom: -5px">
      <v-col style="padding: 5px 0 0 15px">
        <v-chip-group class="d-inline-block">
          <v-chip
            v-if="selectedPrinters.length === 0"
            size="small"
          >
            {{ t('grid.upload.noSelected') }}
          </v-chip>
          <v-chip
            v-for="selectedPrinter in selectedPrinters"
            :key="selectedPrinter.id"
            closable
            color="primary"
            size="small"
            @click="openPrinter(selectedPrinter)"
            @click:close="deselectPrinter(selectedPrinter)"
          >
            {{ selectedPrinter.name }}
          </v-chip>
        </v-chip-group>
      </v-col>
      <v-col
        align="right"
        style="padding: 0"
      >
        <v-chip-group
          v-if="selectedFile"
          class="float-end"
        >
          <v-chip
            closable
            @click:close="deselectFile()"
          >
            {{ selectedFile.name }}
            <strong class="pl-1">
              {{ formatFileSize(selectedFile.size) }}
            </strong>
          </v-chip>
        </v-chip-group>
        <br />
        <v-btn
          :disabled="!hasPrintersSelected"
          color="primary"
          variant="elevated"
          size="small"
          @click="batchReprintFiles()"
        >
          <v-icon class="pr-2" size="small">refresh</v-icon>
          {{ t('grid.upload.batchReprint') }}
        </v-btn>
        <v-btn
          :disabled="selectedPrinters.length === 0"
          class="ml-2"
          variant="elevated"
          size="small"
          @click="clearSelectedPrinters()"
        >
          <v-icon class="pr-2" size="small">delete</v-icon>
          {{ t('grid.upload.clearAll', { n: selectedPrinters.length }) }}
        </v-btn>
        <v-btn
          class="ml-2"
          variant="elevated"
          size="small"
          @click="fileUpload?.click()"
        >
          {{ t('grid.upload.selectFile') }}
        </v-btn>
        <v-btn
          :disabled="!selectedFile"
          class="ml-2"
          color="success"
          variant="elevated"
          size="small"
          @click="uploadFile(false)"
        >
          {{ t('grid.upload.uploadOnly') }}
        </v-btn>
        <v-btn
          :disabled="!selectedFile"
          class="ml-2 mr-5"
          color="success"
          variant="elevated"
          size="small"
          @click="uploadFile(true)"
        >
          {{ t('grid.upload.uploadAndPrint') }}
        </v-btn>
        <input
          ref="fileUpload"
          :multiple="false"
          accept=".gcode,.3mf,.bgcode"
          style="display: none"
          type="file"
          @change="filesSelected()"
        />
      </v-col>
    </v-row>
  </v-banner>
</template>
