<template>
  <v-container fluid>
    <!-- Drag and Drop Upload Area -->
    <v-card
      class="mb-6 upload-drop-zone"
      elevation="2"
      :class="{ 'drag-over': isDragging }"
      @dragenter.prevent="handleDragEnter"
      @dragover.prevent="handleDragOver"
      @dragleave.prevent="handleDragLeave"
      @drop.prevent="handleDrop"
    >
      <v-card-text class="text-center pa-6">
        <v-icon
          size="64"
          color="primary"
          class="mb-4"
          >cloud_upload</v-icon
        >
        <h3 class="text-h6 mb-2">Upload Files</h3>
        <p class="text-body-2 text-medium-emphasis mb-4">
          Drag and drop files here or click to browse
        </p>
        <input
          ref="fileInput"
          type="file"
          multiple
          accept=".gcode,.3mf,.bgcode"
          style="display: none"
          @change="handleFileSelect"
        />
        <v-btn
          color="primary"
          variant="elevated"
          @click="fileInput?.click()"
          :loading="uploading"
        >
          <v-icon start>folder_open</v-icon>
          Select Files
        </v-btn>
        <div
          v-if="uploadProgress.length > 0"
          class="mt-4"
        >
          <v-progress-linear
            v-for="(progress, index) in uploadProgress"
            :key="index"
            :model-value="progress.percent"
            :color="progress.error ? 'error' : 'primary'"
            height="25"
            class="mb-2"
          >
            <template #default>
              <div class="text-caption">
                {{ progress.fileName }} -
                {{ progress.error || `${progress.percent}%` }}
              </div>
            </template>
          </v-progress-linear>
        </div>
      </v-card-text>
    </v-card>

    <!-- Files Grid -->
    <v-card elevation="2">
      <v-card-title class="d-flex align-center pb-0">
        <v-icon
          class="mr-3"
          color="primary"
          >inventory_2</v-icon
        >
        <span class="text-h6">File Storage</span>
        <v-spacer />
        <v-chip
          v-if="totalCount > 0"
          variant="tonal"
          size="small"
          class="mr-3"
        >
          {{ totalCount }} files
        </v-chip>
        <v-text-field
          v-model="searchQuery"
          prepend-inner-icon="search"
          label="Search files"
          variant="outlined"
          density="compact"
          hide-details
          clearable
          class="mr-4"
          style="max-width: 300px"
        />
        <v-btn
          color="primary"
          @click="loadFiles"
          :loading="loading"
          variant="elevated"
        >
          <v-icon left>refresh</v-icon>
          Refresh
        </v-btn>
      </v-card-title>

      <!-- Folders -->
      <v-card-text class="pb-0" data-testid="folder-bar">
        <div class="d-flex align-center flex-wrap ga-1">
          <v-icon size="small" class="mr-1">folder_open</v-icon>
          <template v-for="(crumb, idx) in breadcrumbs" :key="crumb.path">
            <span v-if="idx > 0" class="text-medium-emphasis">/</span>
            <v-btn
              size="small"
              variant="text"
              class="px-1 text-none"
              :disabled="crumb.path === currentFolder"
              @click="openFolder(crumb.path)"
            >
              {{ crumb.name }}
            </v-btn>
          </template>
          <v-spacer />
          <v-btn size="small" variant="tonal" data-testid="folder-create" @click="createFolder">
            <v-icon start>create_new_folder</v-icon>
            New folder
          </v-btn>
          <template v-if="currentFolder">
            <v-btn size="small" variant="text" data-testid="folder-rename" @click="renameCurrentFolder">
              <v-icon start>drive_file_rename_outline</v-icon>
              Rename
            </v-btn>
            <v-btn size="small" variant="text" color="error" data-testid="folder-delete" @click="deleteCurrentFolder">
              <v-icon start>folder_delete</v-icon>
              Delete folder
            </v-btn>
          </template>
        </div>
        <div v-if="subFolders.length > 0" class="d-flex flex-wrap ga-2 mt-2">
          <v-chip
            v-for="folder in subFolders"
            :key="folder.path"
            prepend-icon="folder"
            variant="outlined"
            @click="openFolder(folder.path)"
          >
            {{ folder.name }}
            <span class="ml-1 text-medium-emphasis">({{ folder.fileCount }})</span>
          </v-chip>
        </div>
      </v-card-text>

      <!-- Bulk actions -->
      <v-card-text
        v-if="filteredFiles.length > 0"
        class="d-flex align-center flex-wrap ga-2 pb-0"
      >
        <v-btn
          color="error"
          variant="tonal"
          size="small"
          :disabled="selectedIds.length === 0 || bulkDeleting"
          :loading="bulkDeleting && bulkMode === 'selected'"
          data-testid="bulk-delete-selected"
          @click="deleteSelectedFiles"
        >
          <v-icon start>delete_sweep</v-icon>
          Delete selected ({{ selectedIds.length }})
        </v-btn>
        <v-btn
          color="primary"
          variant="tonal"
          size="small"
          :disabled="selectedIds.length === 0 || bulkDeleting"
          data-testid="bulk-move-selected"
          @click="openMoveDialog"
        >
          <v-icon start>drive_file_move</v-icon>
          Move selected ({{ selectedIds.length }})
        </v-btn>
        <v-btn
          color="error"
          variant="outlined"
          size="small"
          :disabled="bulkDeleting"
          :loading="bulkDeleting && bulkMode === 'all'"
          data-testid="bulk-delete-all"
          @click="deleteAllShownFiles"
        >
          <v-icon start>delete_forever</v-icon>
          {{ searchQuery ? `Delete all matching (${filteredFiles.length})` : currentFolder ? `Delete all in folder (${filteredFiles.length})` : `Delete all files (${filteredFiles.length})` }}
        </v-btn>
        <v-btn
          v-if="selectedIds.length > 0"
          variant="text"
          size="small"
          :disabled="bulkDeleting"
          @click="selectedIds = []"
        >
          Clear selection
        </v-btn>
        <v-progress-linear
          v-if="bulkDeleting"
          :model-value="bulkProgress.total ? (bulkProgress.done / bulkProgress.total) * 100 : 0"
          color="error"
          height="20"
          class="mt-2"
        >
          <template #default>
            <div class="text-caption">
              Deleting {{ bulkProgress.done }} / {{ bulkProgress.total }}
            </div>
          </template>
        </v-progress-linear>
      </v-card-text>

      <v-card-text>
        <v-data-table
          v-model="selectedIds"
          :headers="headers"
          :items="filteredFiles"
          :loading="loading"
          item-value="fileStorageId"
          show-select
          class="files-table"
          loading-text="Loading files..."
          no-data-text="No files found"
          :items-per-page="25"
        >
          <template #item.thumbnail="{ item }">
            <FileThumbnailCell :file-storage-id="item.fileStorageId" :thumbnails="item.thumbnails || []"/>
          </template>

          <!-- File Name Column -->
          <template #item.fileName="{ item }">
            <div>
              <div class="text-body-2 font-weight-medium">
                {{ item.metadata?._originalFileName || item.fileName }}
              </div>
              <div class="text-caption text-medium-emphasis">
                {{ item.fileFormat.toUpperCase() }} •
                {{ formatFileSize(item.fileSize) }}
                <template v-if="folderOf(item) !== currentFolder">
                  •
                  <v-icon size="x-small">folder</v-icon>
                  {{ folderOf(item) || 'All files' }}
                </template>
              </div>
            </div>
          </template>

          <!-- Printer Type Column -->
          <template #item.printerType="{ item }">
            <v-avatar
              size="32"
              v-if="getPrinterTypeLogo(item.metadata || {}, item.fileFormat)"
              rounded="0"
            >
              <v-img
                :src="getPrinterTypeLogo(item.metadata || {}, item.fileFormat)"
                contain
              />
            </v-avatar>
            <span
              v-else
              class="text-medium-emphasis"
              >-</span
            >
          </template>

          <!-- Material Column -->
          <template #item.material="{ item }">
            <template v-if="item.metadata?.filamentType">
              <template v-if="Array.isArray(item.metadata.filamentType)">
                <v-chip
                  v-for="(type, idx) in item.metadata.filamentType"
                  :key="idx"
                  size="small"
                  variant="tonal"
                  color="orange"
                  class="mr-1 mb-1"
                >
                  {{ type }}
                </v-chip>
              </template>
              <template v-else>
                <v-chip size="small" variant="tonal" color="orange">
                  {{ item.metadata.filamentType }}
                </v-chip>
              </template>
            </template>
            <span v-else class="text-medium-emphasis">-</span>
          </template>

          <!-- Temperatures Column -->
          <template #item.temperatures="{ item }">
            <div
              v-if="
                item.metadata?.nozzleTemperature ||
                item.metadata?.bedTemperature
              "
              class="text-caption"
            >
              <div v-if="item.metadata.nozzleTemperature">
                🔥 {{ item.metadata.nozzleTemperature }}°C
              </div>
              <div v-if="item.metadata.bedTemperature">
                🛏️ {{ item.metadata.bedTemperature }}°C
              </div>
            </div>
            <span
              v-else
              class="text-medium-emphasis"
              >-</span
            >
          </template>

          <!-- Plates Column -->
          <template #item.plates="{ item }">
            <v-chip
              size="small"
              variant="tonal"
              color="blue"
            >
              <v-icon
                start
                size="small"
                >layers</v-icon
              >
              {{ item.metadata?.totalPlates ?? 1 }}
            </v-chip>
          </template>

          <!-- Printer Model Column -->
          <template #item.printerModel="{ item }">
            <div
              v-if="item.metadata?.printerModel"
              class="text-caption"
            >
              {{ item.metadata.printerModel }}
            </div>
            <span
              v-else
              class="text-medium-emphasis"
              >-</span
            >
          </template>

          <!-- Print Time Column -->
          <template #item.printTime="{ item }">
            <div
              v-if="item.metadata?.gcodePrintTimeSeconds"
              class="text-body-2"
            >
              <v-chip
                color="info"
                size="small"
                variant="tonal"
              >
                <v-icon
                  start
                  size="small"
                  >schedule</v-icon
                >
                {{ formatDuration(item.metadata.gcodePrintTimeSeconds) }}
              </v-chip>
            </div>
            <span
              v-else
              class="text-medium-emphasis"
              >-</span
            >
          </template>

          <!-- Filament Column -->
          <template #item.filament="{ item }">
            <div v-if="item.metadata?.filamentUsedGrams !== undefined && item.metadata?.filamentUsedGrams !== null" class="text-body-2">
              <v-chip color="green" size="small" variant="tonal">
                <v-icon start size="small">fitness_center</v-icon>
                <template v-if="Array.isArray(item.metadata.filamentUsedGrams)">
                  <span v-for="(val, idx) in item.metadata.filamentUsedGrams" :key="idx">
                    {{ val != null ? val.toFixed(1) : '-' }}g<span v-if="idx < item.metadata.filamentUsedGrams.length - 1">, </span>
                  </span>
                </template>
                <template v-else>
                  {{ item.metadata.filamentUsedGrams.toFixed(1) }}g
                </template>
              </v-chip>
            </div>
            <span
              v-else
              class="text-medium-emphasis"
              >-</span
            >
          </template>

          <!-- Created Date Column -->
          <template #item.createdAt="{ item }">
            <div class="text-body-2">
              <div>{{ formatDate(item.createdAt) }}</div>
              <div class="text-caption text-medium-emphasis">
                {{ formatRelativeTime(item.createdAt) }}
              </div>
            </div>
          </template>

          <!-- Actions Column -->
          <template #item.actions="{ item }">
            <v-btn
              icon="add_to_queue"
              size="small"
              variant="text"
              color="primary"
              @click="openQueueDialog(item)"
            >
              <v-icon>add_to_queue</v-icon>
              <v-tooltip
                activator="parent"
                location="top"
              >
                Add to queue
              </v-tooltip>
            </v-btn>
            <v-btn
              icon="analytics"
              size="small"
              variant="text"
              color="info"
              @click="analyzeFile(item)"
              :loading="analyzingFiles.has(item.fileStorageId)"
            >
              <v-icon>analytics</v-icon>
              <v-tooltip
                activator="parent"
                location="top"
              >
                Trigger analysis
              </v-tooltip>
            </v-btn>
            <v-btn
              icon="visibility"
              size="small"
              variant="text"
              color="primary"
              @click="viewFile(item)"
            >
              <v-icon>visibility</v-icon>
              <v-tooltip
                activator="parent"
                location="top"
              >
                View details
              </v-tooltip>
            </v-btn>
            <v-btn
              icon="delete"
              size="small"
              variant="text"
              color="error"
              @click="deleteFile(item)"
            >
              <v-icon>delete</v-icon>
              <v-tooltip
                activator="parent"
                location="top"
              >
                Delete file
              </v-tooltip>
            </v-btn>
          </template>
        </v-data-table>
      </v-card-text>
    </v-card>

    <FileDetailsDialog
      v-model="detailsDialog"
      :file="selectedFile"
    />

    <v-dialog v-model="moveDialog" max-width="480">
      <v-card>
        <v-card-title>Move {{ selectedIds.length }} file(s)</v-card-title>
        <v-card-text>
          <v-combobox
            v-model="moveTarget"
            :items="folderPaths"
            label="Destination folder"
            hint="Pick a folder or type a new one, e.g. Navidad/Árboles. Leave empty for All files."
            persistent-hint
            clearable
            autofocus
            data-testid="move-target"
            @keyup.enter="moveSelectedFiles"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="moveDialog = false">Cancel</v-btn>
          <v-btn color="primary" :loading="moving" data-testid="move-confirm" @click="moveSelectedFiles">Move</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <QueueFileDialog
      v-model="queueDialog"
      :file="selectedFileForQueue"
    />
  </v-container>
</template>

<script lang="ts" setup>
import { ref, computed, onMounted } from 'vue'
import {
  FileStorageService,
  type FileMetadata,
  type VirtualDirectory
} from '@/backend/file-storage.service'
import {
  ROOT_FOLDER,
  allFolderPaths,
  childFolders,
  folderBreadcrumbs,
  folderName,
  folderOf,
  isInFolder,
  joinFolder,
  parentFolder,
  validateFolderName
} from '@/utils/virtual-folders.util'
import { usePrinterStore } from '@/store/printer.store'
import { useSnackbar } from '@/shared/snackbar.composable'
import { formatFileSize } from '@/utils/file-size.util'
import { formatDate, formatRelativeTime, formatDuration } from '@/utils/date-time.utils'
import { getPrinterTypeLogo } from '@/shared/printer-types.constants'
import FileDetailsDialog from './FileDetailsDialog.vue'
import QueueFileDialog from './QueueFileDialog.vue'

const snackbar = useSnackbar()
const printerStore = usePrinterStore()

const files = ref<FileMetadata[]>([])
const loading = ref(false)
const searchQuery = ref('')
const detailsDialog = ref(false)
const selectedFile = ref<FileMetadata | null>(null)
const queueDialog = ref(false)
const selectedFileForQueue = ref<FileMetadata | null>(null)
const uploading = ref(false)
const isDragging = ref(false)
const dragDepth = ref(0)
const uploadProgress = ref<
  Array<{ fileName: string; percent: number; error?: string }>
>([])
const fileInput = ref<HTMLInputElement | null>(null)
const analyzingFiles = ref<Set<string>>(new Set())
const selectedIds = ref<string[]>([])
const bulkDeleting = ref(false)
const bulkMode = ref<'selected' | 'all' | null>(null)
const bulkProgress = ref({ done: 0, total: 0 })

const headers = [
  { title: '', key: 'thumbnail', sortable: false, width: '80px' },
  { title: 'File Name', key: 'fileName', sortable: true },
  { title: 'Type', key: 'printerType', sortable: false },
  { title: 'Material', key: 'material', sortable: false },
  { title: 'Temps', key: 'temperatures', sortable: false },
  { title: 'Plates', key: 'plates', sortable: false },
  { title: 'Model', key: 'printerModel', sortable: false },
  { title: 'Print Time', key: 'printTime', sortable: false },
  { title: 'Filament', key: 'filament', sortable: false },
  { title: 'Created', key: 'createdAt', sortable: true },
  { title: 'Actions', key: 'actions', sortable: false, align: 'end' as const }
]

const totalCount = computed(() => files.value.length)

const directories = ref<VirtualDirectory[]>([])
const currentFolder = ref(ROOT_FOLDER)
const moveDialog = ref(false)
const moveTarget = ref<string | null>(null)
const moving = ref(false)

const filePaths = computed(() => files.value.map(folderOf))
const folderPaths = computed(() => allFolderPaths(filePaths.value, directories.value.map((d) => d.path)))
const subFolders = computed(() => childFolders(currentFolder.value, folderPaths.value, filePaths.value))
const breadcrumbs = computed(() => folderBreadcrumbs(currentFolder.value))

// Without a search only the files directly in the current folder are shown;
// a search also looks inside its sub-folders.
const filesInView = computed(() =>
  searchQuery.value
    ? files.value.filter((file) => isInFolder(folderOf(file), currentFolder.value))
    : files.value.filter((file) => folderOf(file) === currentFolder.value)
)

const filteredFiles = computed(() => {
  if (!searchQuery.value) {
    return filesInView.value
  }
  const query = searchQuery.value.toLowerCase()
  return filesInView.value.filter(
    (file) =>
      file.fileName.toLowerCase().includes(query) ||
      file.fileHash.toLowerCase().includes(query) ||
      file.fileStorageId.toLowerCase().includes(query)
  )
})

onMounted(async () => {
  await loadFiles()
  await printerStore.loadPrinters()
})

const loadFiles = async () => {
  loading.value = true
  try {
    const [response] = await Promise.all([FileStorageService.listFiles(), loadDirectories()])
    files.value = response.files
  } catch (error) {
    console.error('Failed to load files:', error)
    snackbar.error('Failed to load files')
  } finally {
    loading.value = false
  }
}

const loadDirectories = async () => {
  try {
    directories.value = (await FileStorageService.listVirtualDirectories()).directories
  } catch (error) {
    // Servers without virtual directory support: folders only come from file paths
    console.debug('Failed to load virtual directories:', error)
    directories.value = []
  }
}

const openFolder = (path: string) => {
  currentFolder.value = path
  selectedIds.value = []
}

const askFolderName = (message: string, current = ''): string | null => {
  const name = prompt(message, current)
  if (name === null) return null
  const error = validateFolderName(name)
  if (error) {
    snackbar.error(error)
    return null
  }
  return name.trim()
}

const createFolder = async () => {
  const name = askFolderName(currentFolder.value ? `New folder inside "${ currentFolder.value }"` : 'New folder name')
  if (!name) return
  const path = joinFolder(currentFolder.value, name)
  if (folderPaths.value.includes(path)) {
    snackbar.error(`Folder "${ path }" already exists`)
    return
  }
  try {
    await FileStorageService.createVirtualDirectory(path)
    await loadDirectories()
    snackbar.info(`Created folder ${ path }`)
  } catch (error) {
    console.error('Failed to create folder:', error)
    snackbar.error('Failed to create folder')
  }
}

const renameCurrentFolder = async () => {
  const from = currentFolder.value
  const name = askFolderName(`Rename folder "${ from }"`, folderName(from))
  if (!name || name === folderName(from)) return
  const to = joinFolder(parentFolder(from), name)
  try {
    const result = await FileStorageService.renameVirtualDirectory(from, to)
    currentFolder.value = to
    await loadFiles()
    snackbar.info(`Renamed to ${ to } (${ result.movedFiles } file(s))`)
  } catch (error: any) {
    console.error('Failed to rename folder:', error)
    snackbar.error(error?.response?.status === 409 ? `Folder "${ to }" already exists` : 'Failed to rename folder')
  }
}

const deleteCurrentFolder = async () => {
  const folder = currentFolder.value
  const fileCount = files.value.filter((file) => isInFolder(folderOf(file), folder)).length
  if (fileCount > 0) {
    snackbar.error(`Folder "${ folder }" contains ${ fileCount } file(s). Move or delete them first.`)
    return
  }
  if (!confirm(`Delete folder "${ folder }" and its empty sub-folders?`)) return

  const marker = directories.value.find((d) => d.path === folder)
  try {
    if (marker) {
      await FileStorageService.deleteVirtualDirectory(marker.markerId)
    }
    openFolder(parentFolder(folder))
    await loadDirectories()
    snackbar.info(`Deleted folder ${ folder }`)
  } catch (error) {
    console.error('Failed to delete folder:', error)
    snackbar.error('Failed to delete folder')
  }
}

const openMoveDialog = () => {
  moveTarget.value = currentFolder.value || null
  moveDialog.value = true
}

const moveSelectedFiles = async () => {
  const ids = [...selectedIds.value]
  if (ids.length === 0 || moving.value) return

  const target = (moveTarget.value ?? '').trim().replace(/^\/+|\/+$/g, '')
  const invalid = target ? target.split('/').map(validateFolderName).find((e) => e) : null
  if (invalid) {
    snackbar.error(invalid)
    return
  }

  moving.value = true
  try {
    const result = await FileStorageService.moveFiles(ids, target)
    moveDialog.value = false
    selectedIds.value = []
    await loadFiles()
    const destination = target || 'All files'
    if (result.failedCount > 0) {
      snackbar.error(`Moved ${ result.successCount } file(s) to ${ destination }, ${ result.failedCount } failed`)
    } else {
      snackbar.info(`Moved ${ result.successCount } file(s) to ${ destination }`)
    }
  } catch (error) {
    console.error('Failed to move files:', error)
    snackbar.error('Failed to move files')
  } finally {
    moving.value = false
  }
}

const viewFile = (file: FileMetadata) => {
  selectedFile.value = file
  detailsDialog.value = true
}

const deleteFile = async (file: FileMetadata) => {
  if (!confirm(`Delete file "${file.metadata?._originalFileName || file.fileName}"? This cannot be undone.`)) {
    return
  }

  try {
    await FileStorageService.deleteFile(file.fileStorageId)
    snackbar.info('File deleted successfully')
    await loadFiles()
  } catch (error) {
    console.error('Failed to delete file:', error)
    snackbar.error('Failed to delete file')
  }
}

const BULK_DELETE_CONCURRENCY = 4

const deleteFilesInBulk = async (ids: string[]) => {
  if (ids.length === 0) return

  bulkDeleting.value = true
  bulkProgress.value = { done: 0, total: ids.length }
  const failed: string[] = []
  const queue = [...ids]

  const worker = async () => {
    while (queue.length > 0) {
      const id = queue.shift()!
      try {
        await FileStorageService.deleteFile(id)
      } catch (error) {
        console.error(`Failed to delete file ${id}:`, error)
        failed.push(id)
      } finally {
        bulkProgress.value.done++
      }
    }
  }

  try {
    await Promise.all(
      Array.from({ length: Math.min(BULK_DELETE_CONCURRENCY, ids.length) }, worker)
    )
  } finally {
    bulkDeleting.value = false
    bulkMode.value = null
  }

  const deleted = ids.length - failed.length
  if (failed.length === 0) {
    snackbar.info(`Deleted ${deleted} file(s)`)
  } else {
    snackbar.error(`Deleted ${deleted} file(s), ${failed.length} failed`)
  }

  // Keep only the failed ones selected so they can be retried
  selectedIds.value = failed
  await loadFiles()
}

const deleteSelectedFiles = async () => {
  const ids = [...selectedIds.value]
  if (ids.length === 0) return
  if (!confirm(`Delete ${ids.length} selected file(s)? This cannot be undone.`)) {
    return
  }
  bulkMode.value = 'selected'
  await deleteFilesInBulk(ids)
}

const deleteAllShownFiles = async () => {
  const ids = filteredFiles.value.map((f) => f.fileStorageId)
  if (ids.length === 0) return
  const scope = searchQuery.value
    ? `all ${ids.length} file(s) matching "${searchQuery.value}"`
    : currentFolder.value
      ? `all ${ids.length} file(s) in folder "${currentFolder.value}"`
      : `ALL ${ids.length} file(s) in storage`
  if (!confirm(`Delete ${scope}? This cannot be undone.`)) {
    return
  }
  bulkMode.value = 'all'
  await deleteFilesInBulk(ids)
}

const analyzeFile = async (file: FileMetadata) => {
  if (analyzingFiles.value.has(file.fileStorageId)) {
    return
  }

  analyzingFiles.value.add(file.fileStorageId)

  try {
    const result = await FileStorageService.analyzeFile(file.fileStorageId)
    snackbar.info(
      `Analysis complete! Found ${result.thumbnailCount} thumbnail(s)`
    )

    await loadFiles()
  } catch (error) {
    console.error('Failed to analyze file:', error)
    snackbar.error('Failed to analyze file')
  } finally {
    analyzingFiles.value.delete(file.fileStorageId)
  }
}

const handleDragOver = (e: DragEvent) => {
  e.preventDefault()
}

const handleDragEnter = (e: DragEvent) => {
  e.preventDefault()
  dragDepth.value++
  if (dragDepth.value === 1) {
    isDragging.value = true
  }
}

const handleDragLeave = (e: DragEvent) => {
  e.preventDefault()
  dragDepth.value--
  if (dragDepth.value === 0) {
    isDragging.value = false
  }
}

const handleDrop = async (e: DragEvent) => {
  e.preventDefault()
  dragDepth.value = 0
  isDragging.value = false
  const droppedFiles = Array.from(e.dataTransfer?.files || [])
  await uploadFiles(droppedFiles)
}

const handleFileSelect = async (e: Event) => {
  const target = e.target as HTMLInputElement
  const selectedFiles = Array.from(target.files || [])
  await uploadFiles(selectedFiles)

  if (fileInput.value) {
    fileInput.value.value = ''
  }
}

const uploadFiles = async (filesToUpload: File[]) => {
  if (filesToUpload.length === 0) return

  uploading.value = true
  uploadProgress.value = filesToUpload.map((f) => ({
    fileName: f.name,
    percent: 0
  }))

  for (let i = 0; i < filesToUpload.length; i++) {
    const file = filesToUpload[i]
    try {
      // Upload to the file upload endpoint using service
      const uploaded = await FileStorageService.uploadFile(file)
      if (currentFolder.value && uploaded?.fileStorageId) {
        await FileStorageService.moveFiles([uploaded.fileStorageId], currentFolder.value)
      }

      uploadProgress.value[i].percent = 100
      snackbar.info(`Uploaded ${file.name}`)
    } catch (error) {
      console.error(`Failed to upload ${file.name}:`, error)
      uploadProgress.value[i].error = 'Failed'
      uploadProgress.value[i].percent = 100
      snackbar.error(`Failed to upload ${file.name}`)
    }
  }

  uploading.value = false

  // Reload files after upload
  setTimeout(() => {
    uploadProgress.value = []
    loadFiles()
  }, 2000)
}

const openQueueDialog = (file: FileMetadata) => {
  selectedFileForQueue.value = file
  queueDialog.value = true
}
</script>

<style scoped>
.files-table {
  background-color: transparent;
}

.upload-drop-zone {
  transition: all 0.3s ease;
  border: 2px dashed transparent;
}

.upload-drop-zone.drag-over {
  border-color: rgb(var(--v-theme-primary));
  background-color: rgba(var(--v-theme-primary), 0.05);
  transform: scale(1.01);
}
</style>
