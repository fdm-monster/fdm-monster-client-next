<template>
  <v-navigation-drawer
    :model-value="drawerOpened"
    location="right"
    temporary
    width="600"
    class="printer-side-nav d-flex flex-column"
    @update:model-value="closeDrawer"
  >
    <!-- Printer Header Card -->
    <v-card
      v-if="storedSideNavPrinter"
      class="ma-3 mb-4"
      elevation="2"
      rounded="lg"
    >
      <v-card-text class="pb-2">
        <div class="d-flex align-center mb-3">
          <v-avatar
            :size="48"
            color="primary"
            class="mr-3"
          >
            <span class="text-h6 font-weight-bold">
              {{ avatarInitials() }}
            </span>
          </v-avatar>

          <div class="flex-grow-1">
            <div class="text-h6 font-weight-bold">
              {{ storedSideNavPrinter.name }}
            </div>
            <div class="text-caption text-medium-emphasis">
              {{ serviceName }}
            </div>
          </div>

          <v-btn
            v-if="storedSideNavPrinter && hasWebInterface(storedSideNavPrinter.printerType)"
            icon="open_in_new"
            variant="text"
            size="small"
            @click="openPrinterURL()"
          />
        </div>

        <!-- Status Chip -->
        <v-chip
          :color="getStatusColor()"
          :prepend-icon="getStatusIcon()"
          size="small"
          class="mb-2"
        >
          {{ getStatusText() }}
        </v-chip>

        <!-- Print Progress -->
        <div
          v-if="currentJob?.progress && isPrinting"
          class="mt-3"
        >
          <div class="d-flex justify-space-between align-center mb-1">
            <span class="text-body-2">{{ currentPrintingFilePath }}</span>
            <span class="text-body-2 font-weight-bold">
              {{ truncateProgress(currentJob.progress.completion) }}%
            </span>
          </div>
          <v-progress-linear
            :model-value="currentJob.progress.completion"
            color="primary"
            height="6"
            rounded
          />
        </div>
      </v-card-text>
    </v-card>

    <!-- Status Alerts -->
    <div class="ma-3">
      <v-alert
        v-if="!isEnabled"
        type="warning"
        variant="tonal"
        class="mb-3"
        density="compact"
      >
        <template #prepend>
          <v-icon>power_off</v-icon>
        </template>
        {{ t('sideNav.disabledAlert') }}
      </v-alert>

      <v-alert
        v-else-if="!isOnline"
        type="info"
        variant="tonal"
        class="mb-3"
        density="compact"
      >
        <template #prepend>
          <v-icon>wifi_off</v-icon>
        </template>
        {{ t('sideNav.offlineAlert') }}
      </v-alert>

      <v-alert
        v-if="storedSideNavPrinter?.disabledReason"
        type="error"
        variant="tonal"
        class="mb-3"
        density="compact"
      >
        <template #prepend>
          <v-icon>construction</v-icon>
        </template>
        <div>
          <div class="font-weight-bold">{{ t('sideNav.underMaintenance') }}</div>
          <div class="text-caption">{{ storedSideNavPrinter.disabledReason }}</div>
        </div>
      </v-alert>

      <v-alert
        v-if="fileLoadError"
        type="warning"
        variant="tonal"
        class="mb-3"
        density="compact"
      >
        <template #prepend>
          <v-icon>warning</v-icon>
        </template>
        <div>
          <div>{{ t('sideNav.filesLoadError', { service: serviceName }) }}</div>
          <v-btn
            size="small"
            variant="outlined"
            class="mt-2"
            @click="refreshFiles()"
          >
            {{ t('sideNav.tryAgain') }}
          </v-btn>
        </div>
      </v-alert>
    </div>

    <!-- Quick Actions -->
    <v-card
      class="ma-3 mb-4"
      elevation="1"
      rounded="lg"
    >
      <v-card-title class="text-subtitle-1 py-3">
        {{ t('sideNav.quickActions') }}
      </v-card-title>

      <v-card-text class="pt-0">
        <div class="d-flex flex-wrap ga-2">
          <v-btn
            :disabled="!isEnabled || !isOnline"
            :color="isOperational ? 'warning' : 'success'"
            size="small"
            variant="outlined"
            @click="togglePrinterConnection()"
          >
            <v-icon start>{{ isOperational ? 'usb_off' : 'usb' }}</v-icon>
            {{ isOperational ? t('sideNav.disconnect') : t('sideNav.connect') }}
          </v-btn>

          <v-btn
            :color="isEnabled ? 'warning' : 'success'"
            size="small"
            variant="outlined"
            @click="toggleEnabled()"
          >
            <v-icon start>{{ isEnabled ? 'pause' : 'play_arrow' }}</v-icon>
            {{ isEnabled ? t('sideNav.disable') : t('sideNav.enable') }}
          </v-btn>

          <v-btn
            size="small"
            variant="outlined"
            @click="refreshSocketState()"
          >
            <v-icon start>refresh</v-icon>
            {{ t('sideNav.refresh') }}
          </v-btn>

          <v-btn
            :color="isUnderMaintenance ? 'warning' : 'default'"
            size="small"
            variant="outlined"
            @click="toggleMaintenance()"
          >
            <v-icon start>{{ isUnderMaintenance ? 'build_circle' : 'build' }}</v-icon>
            {{ isUnderMaintenance ? t('sideNav.updateMaintenance') : t('sideNav.maintenance') }}
          </v-btn>

          <v-btn
            size="small"
            variant="outlined"
            @click="clickSettings()"
          >
            <v-icon start>settings</v-icon>
            {{ t('sideNav.settings') }}
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <!-- Print Controls -->
    <v-card
      v-if="isPrinting || isStoppable || isPaused"
      class="ma-3 mb-4"
      elevation="1"
      rounded="lg"
    >
      <v-card-title class="text-subtitle-1 py-3">
        {{ t('sideNav.printControls') }}
      </v-card-title>

      <v-card-text class="pt-0">
        <div class="d-flex flex-wrap ga-2">
          <v-btn
            v-if="isPrinting || isPaused"
            :disabled="!isOnline"
            :color="isPaused ? 'success' : 'warning'"
            size="small"
            variant="outlined"
            @click="isPaused ? clickResumePrint() : clickPausePrint()"
          >
            <v-icon start>{{ isPaused ? 'play_arrow' : 'pause' }}</v-icon>
            {{ isPaused ? t('sideNav.resume') : t('sideNav.pause') }}
          </v-btn>

          <v-btn
            v-if="isStoppable"
            color="error"
            size="small"
            variant="outlined"
            @click="clickStopPrint()"
          >
            <v-icon start>stop</v-icon>
            {{ t('sideNav.cancelPrint') }}
          </v-btn>
        </div>
      </v-card-text>
    </v-card>

    <!-- Files Section -->
    <v-card
      class="ma-3 flex-grow-1 d-flex flex-column files-card"
      elevation="0"
      rounded="lg"
      style="min-height: 0;"
    >
      <v-card-title class="d-flex align-center py-3">
        <span class="text-subtitle-1">{{ t('sideNav.files') }}</span>
        <v-spacer />
        <v-btn
          icon="refresh"
          size="small"
          variant="text"
          @click="refreshFiles()"
        />
      </v-card-title>

      <v-divider />

      <v-card-text class="pt-3 pb-0 flex-grow-1 d-flex flex-column" style="min-height: 0;">
        <!-- Breadcrumb Navigation -->
        <div class="breadcrumb-container mb-3 d-flex align-center flex-shrink-0">
          <v-btn
            size="x-small"
            variant="text"
            :disabled="breadcrumbParts.length === 0"
            @click="fileExplorer.setCurrentPath(''); refreshFiles()"
          >
            <v-icon start>home</v-icon>
            {{ t('sideNav.root') }}
          </v-btn>
          <template
            v-for="(part, index) in breadcrumbParts"
            :key="index"
          >
            <v-icon
              size="small"
              class="mx-1"
            >
              chevron_right
            </v-icon>
            <v-btn
              size="x-small"
              variant="text"
              @click="navigateToBreadcrumb(index)"
            >
              {{ part }}
            </v-btn>
          </template>
        </div>

        <!-- Search Field -->
        <v-text-field
          v-model="fileSearch"
          :placeholder="t('sideNav.searchFiles')"
          prepend-inner-icon="search"
          variant="outlined"
          density="compact"
          clearable
          hide-details
          class="mb-3 flex-shrink-0"
        />

        <!-- File List -->
        <div class="file-list flex-grow-1">
          <!-- Loading State -->
          <div
            v-if="loading"
            class="d-flex justify-center py-4"
          >
            <v-progress-circular
              indeterminate
              size="32"
            />
          </div>

          <!-- Empty State -->
          <div
            v-else-if="!filesListed.length && !fileLoadError"
            class="text-center py-6"
          >
            <v-icon
              size="48"
              color="medium-emphasis"
              class="mb-2"
            >
              folder_open
            </v-icon>
            <div class="text-body-2 text-medium-emphasis">
              {{ t('sideNav.noFiles') }}
            </div>
          </div>

          <!-- File List (virtualized so an SD card with hundreds of gcodes
               stays responsive and the inner scroll is contained) -->
          <v-virtual-scroll
            :items="fileTree"
            item-height="48"
            class="file-tree"
          >
            <template #default="{ item }">
              <v-list-item
                :key="item.id"
                density="compact"
                :class="{ 'cursor-pointer': item.type === 'folder' }"
                @click="item.type === 'folder' ? navigateToDir(item.path) : undefined"
              >
                <template #prepend>
                  <v-icon
                    :color="item.type === 'file' && item.file && isFileBeingPrinted(item.file) ? 'primary' : 'medium-emphasis'"
                  >
                    {{ getTreeIcon(item) }}
                  </v-icon>
                </template>

                <v-list-item-title>
                  <div class="d-flex align-center">
                    <span
                      :class="{ 'text-primary font-weight-bold': item.type === 'file' && item.file && isFileBeingPrinted(item.file) }"
                      class="text-body-2"
                      :title="item.path"
                    >
                      {{ item.name }}
                    </span>
                    <span
                      v-if="item.type === 'file' && item.file"
                      class="text-caption text-medium-emphasis ml-2"
                    >
                      {{ formatFileSize(item.file.size ?? undefined) }}
                    </span>
                  </div>
                </v-list-item-title>

                <template #append>
                  <div
                    v-if="item.type === 'file' && item.file"
                    class="d-flex ga-1"
                    @click.stop
                  >
                    <v-btn
                      icon="download"
                      size="x-small"
                      variant="text"
                      @click="clickDownloadFile(item.file.path)"
                    />
                    <v-btn
                      :disabled="isFileBeingPrinted(item.file)"
                      icon="play_arrow"
                      size="x-small"
                      variant="text"
                      color="success"
                      @click="clickPrintFile(item.file)"
                    />
                    <v-btn
                      :disabled="isFileBeingPrinted(item.file)"
                      icon="delete"
                      size="x-small"
                      variant="text"
                      color="error"
                      @click="deleteFile(item.file)"
                    />
                  </div>
                </template>
              </v-list-item>
            </template>
          </v-virtual-scroll>
        </div>
      </v-card-text>
    </v-card>

  </v-navigation-drawer>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { computed, ref, watch } from 'vue'
import { generateInitials } from '@/shared/noun-adjectives.data'
import { PrinterRemoteFileService, PrintersService } from '@/backend'
import { PrinterMaintenanceLogService } from '@/backend/printer-maintenance-log.service'
import { FileDto } from '@/models/printers/printer-file.model'
import { formatFileSize } from '@/utils/file-size.util'
import { usePrinterStore } from '@/store/printer.store'
import { DialogName } from './Dialogs/dialog.constants'
import { usePrinterStateStore } from '@/store/printer-state.store'
import {
  getPrinterTypeName,
} from "@/shared/printer-types.constants";
import { hasWebInterface } from '@/shared/printer-capabilities.constants'
import { useDialog } from '@/shared/dialog.composable'
import { useFileExplorer } from '@/shared/file-explorer.composable'

const { t } = useI18n()

interface TreeNode {
  id: string
  name: string
  type: 'file' | 'folder'
  path: string
  file?: FileDto
  children?: TreeNode[]
}

const printersStore = usePrinterStore()
const printerStateStore = usePrinterStateStore()
const fileExplorer = useFileExplorer()

const fileSearch = ref<string | undefined>(undefined)
const fileList = ref<FileDto[] | undefined>(undefined)
const drawerOpened = fileExplorer.isOpen
const loading = fileExplorer.loading
const fileLoadError = fileExplorer.error
const printerId = fileExplorer.currentPrinterId
const currentPath = fileExplorer.currentPath

const storedSideNavPrinter = computed(() => {
  if (!printerId.value) return undefined
  return printersStore.printer(printerId.value)
})
const isOnline = computed(() =>
  printerId.value ? printerStateStore.isApiResponding(printerId.value) : false
)

const serviceName = computed(() =>
  getPrinterTypeName(storedSideNavPrinter.value?.printerType)
)

const isOperational = computed(() =>
  printerId.value
    ? printerStateStore.isPrinterOperational(printerId.value)
    : false
)
const isEnabled = computed(() => {
  return storedSideNavPrinter.value?.enabled
})
const isUnderMaintenance = computed(() => {
  return !!storedSideNavPrinter.value?.disabledReason?.length
})
const isPrinting = computed(() => {
  return printerId.value
    ? printerStateStore.isPrinterPrinting(printerId.value)
    : false
})
const filesListed = computed(() => {
  if (!fileList.value?.length) return []
  return (
    fileList.value.filter((f) =>
      fileSearch.value?.length
        ? `${f.path}`.toLowerCase().includes(fileSearch.value)
        : true
    ) || []
  )
})

const fileTree = computed(() => {
  const items: TreeNode[] = []

  filesListed.value.forEach((file) => {
    const node: TreeNode = {
      id: file.path,
      name: file.path.split('/').pop() || file.path,
      type: file.dir ? 'folder' : 'file',
      path: file.path,
      file: file.dir ? undefined : file
    }
    items.push(node)
  })

  // Sort: folders first, then alphabetically
  items.sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1
    return a.name.localeCompare(b.name)
  })

  return items
})
const isStoppable = computed(() => {
  if (!storedSideNavPrinter.value || !printerId.value) return false
  return printerStateStore.isPrinterStoppable(printerId.value)
})
const isPaused = computed(() => {
  if (!storedSideNavPrinter.value || !printerId.value) return false
  return printerStateStore.isPrinterPaused(printerId.value)
})
const currentJob = computed(() => {
  if (!printerId.value) {
    throw new Error('Printer ID not set, cannot get current job')
  }
  return printerStateStore.printerJobsById[printerId.value]
})
const currentPrintingFilePath = computed(() => {
  if (!printerId.value) {
    throw new Error('Printer ID not set, cannot get current printing file name')
  }
  return printerStateStore.printingFilePathsByPrinterId[printerId.value]
})
const refreshFiles = async () => {
  fileExplorer.setLoading(true)
  fileExplorer.setError(false)
  const currentPrinterId = printerId.value
  if (!currentPrinterId) return
  try {
    const startDir = currentPath.value || undefined
    fileList.value = await printersStore.loadPrinterFiles(currentPrinterId, false, startDir)
  } catch (error) {
    console.warn('Failed to load printer files:', error)
    fileExplorer.setError(true)
    fileList.value = []
  } finally {
    fileExplorer.setLoading(false)
  }
}

const navigateToDir = async (dirPath: string) => {
  fileExplorer.setCurrentPath(dirPath)
  await refreshFiles()
}

const navigateToBreadcrumb = async (index: number) => {
  const pathParts = currentPath.value.split('/').filter(p => p.length > 0)
  const newPath = pathParts.slice(0, index + 1).join('/')
  fileExplorer.setCurrentPath(newPath)
  await refreshFiles()
}

const breadcrumbParts = computed(() => {
  if (!currentPath.value) return []
  return currentPath.value.split('/').filter(p => p.length > 0)
})
const deleteFile = async (file: FileDto) => {
  if (!printerId.value) return
  await printersStore.deletePrinterFile(printerId.value, file.path)
}

watch(printerId, async (newPrinterId, oldPrinterId) => {
  if (newPrinterId && newPrinterId !== oldPrinterId) {
    await refreshFiles()
  } else if (!newPrinterId) {
    fileList.value = undefined
  }
})

function truncateProgress(progress?: number) {
  if (!progress) return ''
  return progress?.toFixed(1)
}

function isFileBeingPrinted(file: FileDto) {
  if (!printerId.value) {
    return false
  }
  const jobFilePath =
    printerStateStore.printingFilePathsByPrinterId[printerId.value]
  return jobFilePath === file.path
}

function avatarInitials() {
  const viewedPrinter = storedSideNavPrinter.value
  if (viewedPrinter && drawerOpened.value) {
    return generateInitials(viewedPrinter.name)
  }
}

function openPrinterURL() {
  if (!storedSideNavPrinter.value) return
  PrintersService.openPrinterURL(storedSideNavPrinter.value.printerURL)
  closeDrawer()
}

async function togglePrinterConnection() {
  if (!printerId.value) return
  if (printerStateStore.isPrinterOperational(printerId.value)) {
    return await PrintersService.sendPrinterDisconnectCommand(printerId.value)
  }
  await PrintersService.sendPrinterConnectCommand(printerId.value)
}

async function toggleEnabled() {
  if (!printerId.value) {
    throw new Error('Printer ID not set, cant toggle enabled')
  }
  if (!storedSideNavPrinter.value) {
    throw new Error('Cant toggle enabled, sidenav printer unset')
  }
  const newSetting = !storedSideNavPrinter.value.enabled
  await PrintersService.toggleEnabled(printerId.value, newSetting)
}

async function toggleMaintenance() {
  if (!printerId.value) {
    throw new Error('Printer ID not set, cant toggle maintenance')
  }
  if (!storedSideNavPrinter.value) {
    throw new Error('Cant toggle enabled, sidenav printer unset')
  }
  if (isUnderMaintenance.value) {
    const activeLog = await PrinterMaintenanceLogService.getActiveByPrinterId(printerId.value)
    if (activeLog) {
      await PrinterMaintenanceLogService.complete(activeLog.id, {})
    }
    return
  }
  await useDialog(DialogName.PrinterMaintenanceDialog).openDialog({ printerId: printerId.value })

  closeDrawer()
}

async function refreshSocketState() {
  if (!printerId.value) return

  await PrintersService.refreshSocket(printerId.value)
}

async function clickStopPrint() {
  if (!printerId.value) return
  if (confirm(t('sideNav.confirmCancel'))) {
    await PrintersService.stopPrintJob(printerId.value)
  }
}

async function clickPausePrint() {
  if (!printerId.value) return
  await PrintersService.pausePrintJob(printerId.value)
}

async function clickResumePrint() {
  if (!printerId.value) return
  await PrintersService.resumePrintJob(printerId.value)
}

function clickSettings() {
  if (!storedSideNavPrinter.value) return
  useDialog(DialogName.AddOrUpdatePrinterDialog).openDialog({ id: storedSideNavPrinter.value.id })
  closeDrawer()
}

async function clickPrintFile(file: FileDto) {
  if (!printerId.value) return
  await printerStateStore.selectAndPrintFile({
    printerId: printerId.value,
    fullPath: file.path
  })
}

function clickDownloadFile(path: string) {
  if (!printerId.value) return
  PrinterRemoteFileService.downloadFile(printerId.value, path)
}

function closeDrawer() {
  fileExplorer.closeFileExplorer()
}

function getStatusColor() {
  if (!isEnabled.value) return 'error'
  if (!isOnline.value) return 'warning'
  if (isPrinting.value) return 'success'
  if (isOperational.value) return 'primary'
  return 'medium-emphasis'
}

function getStatusIcon() {
  if (!isEnabled.value) return 'power_off'
  if (!isOnline.value) return 'wifi_off'
  if (isPrinting.value) return 'print'
  if (isOperational.value) return 'check_circle'
  return 'radio_button_unchecked'
}

function getStatusText() {
  if (!isEnabled.value) return t('printerState.disabled')
  if (!isOnline.value) return t('printerState.offline')
  if (isPrinting.value && isPaused.value) return t('printerState.paused')
  if (isPrinting.value) return t('printerState.printing')
  if (isOperational.value) return t('printerState.ready')
  return t('printerState.idle')
}

function getTreeIcon(item: TreeNode) {
  if (item.type === 'folder') {
    return 'folder'
  }
  if (item.file && isFileBeingPrinted(item.file)) {
    return 'play_circle'
  }
  return 'insert_drive_file'
}
</script>
<style scoped>
.printer-side-nav {
  background: rgb(var(--v-theme-surface));
  height: 100vh;
}

.printer-side-nav :deep(.v-navigation-drawer__content) {
  display: flex;
  flex-direction: column;
  height: 100%;
  /* Override Vuetify's default overflow-y: auto on the drawer content. With
     a long file list (e.g. an SD card with hundreds of gcodes), the default
     would let the entire drawer scroll as one block, so the inner file-list
     never gets to use its own overflow:auto. Constrain the drawer to its
     viewport height and let .file-list scroll inside. */
  overflow: hidden;
}

.files-card {
  overflow: hidden;
}

.files-card :deep(.v-card-text) {
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden;
}

/* Prevent search field from expanding */
.files-card :deep(.v-text-field) {
  flex: 0 0 auto !important;
}

/* Fixed height breadcrumb container */
.breadcrumb-container {
  min-height: 32px;
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
}

.breadcrumb-container::-webkit-scrollbar {
  height: 4px;
}

.breadcrumb-container::-webkit-scrollbar-track {
  background: rgba(var(--v-theme-on-surface), 0.05);
  border-radius: 2px;
}

.breadcrumb-container::-webkit-scrollbar-thumb {
  background: rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 2px;
}

.file-list {
  /* v-virtual-scroll manages its own scrolling; we just need a bounded box. */
  overflow: hidden;
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.cursor-pointer {
  cursor: pointer;
}

.min-width-0 {
  min-width: 0;
}

/* Ensure v-list fills the container */
.file-tree {
  height: 100%;
}

/* Scrollbar styling */
.file-list::-webkit-scrollbar {
  width: 4px;
}

.file-list::-webkit-scrollbar-track {
  background: rgba(var(--v-theme-on-surface), 0.05);
  border-radius: 2px;
}

.file-list::-webkit-scrollbar-thumb {
  background: rgba(var(--v-theme-on-surface), 0.2);
  border-radius: 2px;
}

.file-list::-webkit-scrollbar-thumb:hover {
  background: rgba(var(--v-theme-on-surface), 0.3);
}

/* List view customization */
.file-tree :deep(.v-list-item) {
  transition: all 0.2s ease;
}

.file-tree :deep(.v-list-item:hover) {
  background: rgba(var(--v-theme-on-surface), 0.05);
}

.file-tree :deep(.v-list-item__content) {
  padding: 2px 4px;
}
</style>
