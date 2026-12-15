<template>
  <BaseDialog
    :id="dialog.dialogId"
    max-width="700px"
    @escape="closeDialog()"
  >
    <v-card
      rounded="lg"
      color="surface"
    >
      <v-card-title class="d-flex align-center pa-5">
        <v-avatar
          color="primary"
          size="48"
          class="mr-3"
        >
          <v-icon size="28">videocam</v-icon>
        </v-avatar>
        <div>
          <div class="text-h6 font-weight-bold">
            {{ isUpdating ? t('cameraDialog.updateTitle') : t('cameraDialog.addTitle') }}
          </div>
          <div class="text-caption text-medium-emphasis">
            {{ isUpdating ? t('cameraDialog.updateSubtitle') : t('cameraDialog.addSubtitle') }}
          </div>
        </div>
      </v-card-title>

      <v-card-text class="pa-6">
        <v-form ref="formRef">
          <!-- Camera Name -->
          <v-text-field
            v-model="cameraStream.name"
            :label="t('cameraDialog.name')"
            :placeholder="t('cameraDialog.namePlaceholder')"
            prepend-inner-icon="label"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            class="mb-2"
            :hint="t('cameraDialog.nameHint')"
            persistent-hint
          />

          <!-- Stream URL -->
          <v-text-field
            v-model="cameraStream.streamURL"
            :label="t('cameraDialog.url')"
            placeholder="http://192.168.1.100:8080/webcam/?action=stream"
            prepend-inner-icon="link"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required, rules.url]"
            class="mb-2"
            :hint="t('cameraDialog.urlHint')"
            persistent-hint
          />

          <!-- Printer Association (Optional) -->
          <v-select
            v-model="cameraStream.printerId"
            :items="printerOptions"
            :label="t('cameraDialog.printer')"
            :placeholder="t('cameraDialog.selectPrinter')"
            prepend-inner-icon="print"
            variant="outlined"
            density="comfortable"
            clearable
            class="mb-2"
            :hint="t('cameraDialog.printerHint')"
            persistent-hint
          />

          <!-- Camera Settings Section -->
          <v-divider class="my-4" />
          <div class="text-subtitle-2 font-weight-bold mb-3">
            <v-icon start size="small">tune</v-icon>
            {{ t('cameraDialog.settings') }}
          </div>

          <!-- Aspect Ratio -->
          <v-select
            v-model="cameraStream.aspectRatio"
            :items="aspectRatioOptions"
            :label="t('cameraDialog.aspectRatio')"
            prepend-inner-icon="aspect_ratio"
            variant="outlined"
            density="comfortable"
            class="mb-2"
            :hint="t('cameraDialog.aspectRatioHint')"
            persistent-hint
          />

          <!-- Rotation -->
          <v-select
            v-model="cameraStream.rotationClockwise"
            :items="rotationOptions"
            :label="t('cameraDialog.rotation')"
            prepend-inner-icon="rotate_right"
            variant="outlined"
            density="comfortable"
            class="mb-2"
            :hint="t('cameraDialog.rotationHint')"
            persistent-hint
          />

          <!-- Flip Options -->
          <div class="d-flex gap-4 mb-2">
            <v-checkbox
              v-model="cameraStream.flipHorizontal"
              :label="t('cameraDialog.flipHorizontal')"
              density="compact"
              hide-details
            />
            <v-checkbox
              v-model="cameraStream.flipVertical"
              :label="t('cameraDialog.flipVertical')"
              density="compact"
              hide-details
            />
          </div>

          <!-- Preview Section -->
          <v-card
            v-if="cameraStream.streamURL"
            variant="outlined"
            class="mt-4"
            rounded="lg"
            color="surface"
          >
            <div class="d-flex align-center justify-space-between pa-3 preview-header">
              <div class="d-flex align-center">
                <v-icon
                  size="small"
                  class="mr-2"
                >preview</v-icon>
                <span class="text-subtitle-2 font-weight-medium">{{ t('cameraDialog.preview') }}</span>
              </div>
              <v-btn
                size="small"
                variant="text"
                color="primary"
                @click="retryLoadImage"
              >
                <v-icon start>refresh</v-icon>
                {{ t('cameraDialog.reconnect') }}
              </v-btn>
            </div>
            <v-card-text class="pa-0">
              <div class="camera-preview-container">
                <img
                  :alt="t('cameras.stream')"
                  v-show="!imageError && !imageLoading"
                  :key="imageRetryKey"
                  :src="cameraStream.streamURL"
                  class="camera-preview"
                  :style="cameraPreviewStyle"
                  @error="handleImageError"
                  @load="handleImageLoad"
                />
                <div
                  v-if="imageLoading && !imageError"
                  class="camera-preview-loading"
                >
                  <v-progress-circular
                    indeterminate
                    color="primary"
                    size="64"
                  />
                  <div class="text-body-2 mt-4">{{ t('cameraDialog.connecting') }}</div>
                </div>
                <div
                  v-if="imageError"
                  class="camera-preview-error"
                >
                  <v-icon
                    size="64"
                    color="error"
                  >error_outline</v-icon>
                  <div class="text-body-2 font-weight-bold mt-2">{{ t('cameraDialog.loadFailed') }}</div>
                  <div class="text-caption text-medium-emphasis mt-1">{{ t('cameraDialog.checkUrl') }}</div>
                </div>
              </div>
            </v-card-text>
          </v-card>

          <!-- Help Alert -->
          <v-alert
            type="info"
            variant="tonal"
            density="compact"
            class="mt-4"
          >
            <div class="text-caption">
              <strong>{{ t('cameraDialog.tip') }}:</strong> {{ t('cameraDialog.tipText') }}
              <ul class="mt-2 ml-4">
                <li><code>http://[ip]:8080/webcam/?action=stream</code> (OctoPrint/Klipper)</li>
                <li><code>http://[ip]/mjpeg_stream</code> ({{ t('cameraDialog.ipCameras') }})</li>
              </ul>
            </div>
          </v-alert>
        </v-form>
      </v-card-text>

      <v-divider />

      <v-card-actions class="pa-4">
        <v-spacer />
        <v-btn
          variant="text"
          @click="close"
        >
          {{ t('common.cancel') }}
        </v-btn>
        <v-btn
          color="primary"
          variant="elevated"
          :loading="saving"
          :disabled="!isFormValid"
          @click="isUpdating ? updateCamera() : createCamera()"
        >
          <v-icon start>{{ isUpdating ? 'save' : 'add' }}</v-icon>
          {{ isUpdating ? t('cameraDialog.updateButton') : t('cameraDialog.addButton') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </BaseDialog>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { computed, ref, watch } from 'vue'
import { DialogName } from '@/components/Generic/Dialogs/dialog.constants'
import { useDialog } from '@/shared/dialog.composable'
import {
  CameraStream,
  CameraWithPrinter
} from '@/models/camera-streams/camera-stream'
import { CameraStreamService } from '@/backend/camera-stream.service'
import { useQueryClient } from '@tanstack/vue-query'
import { usePrinterStore } from '@/store/printer.store'

const { t } = useI18n()

const queryClient = useQueryClient()
const dialog = useDialog(DialogName.AddOrUpdateCameraDialog)
const printerStore = usePrinterStore()

const formRef = ref()
const saving = ref(false)
const imageError = ref(false)
const imageLoading = ref(true)
const imageRetryKey = ref(0)

const cameraStream = ref<CameraStream>({
  name: '',
  streamURL: '',
  printerId: undefined,
  aspectRatio: '16:9',
  rotationClockwise: 0,
  flipHorizontal: false,
  flipVertical: false
})

// Aspect ratio options
const aspectRatioOptions = computed(() => [
  { title: t('cameraDialog.ratio169'), value: '16:9' },
  { title: t('cameraDialog.ratio43'), value: '4:3' },
  { title: t('cameraDialog.ratio11'), value: '1:1' },
  { title: t('cameraDialog.ratio219'), value: '21:9' }
])

// Rotation options
const rotationOptions = computed(() => [
  { title: t('cameraDialog.rotationNone'), value: 0 },
  { title: t('cameraDialog.rotationDegrees', { n: 90 }), value: 90 },
  { title: t('cameraDialog.rotationDegrees', { n: 180 }), value: 180 },
  { title: t('cameraDialog.rotationDegrees', { n: 270 }), value: 270 }
])

// Validation rules
const rules = {
  required: (v: string) => !!v || t('common.required'),
  url: (v: string) => {
    if (!v) return true
    try {
      new URL(v)
      return true
    } catch {
      return t('cameraDialog.invalidUrl')
    }
  }
}

// Printer options for dropdown
const printerOptions = computed(() => {
  return printerStore.printers.map((printer) => ({
    title: printer.name,
    value: printer.id
  }))
})

// Form validation - Allow saving even if preview fails to load
const isFormValid = computed(() => {
  return (
    cameraStream.value.name?.trim() &&
    cameraStream.value.streamURL?.trim()
  )
})

// Computed style for camera preview with transformations
const cameraPreviewStyle = computed(() => {
  const transforms = []

  if (cameraStream.value.rotationClockwise) {
    transforms.push(`rotate(${cameraStream.value.rotationClockwise}deg)`)
  }

  const scaleX = cameraStream.value.flipHorizontal ? -1 : 1
  const scaleY = cameraStream.value.flipVertical ? -1 : 1

  if (scaleX !== 1 || scaleY !== 1) {
    transforms.push(`scale(${scaleX}, ${scaleY})`)
  }

  return {
    transform: transforms.join(' ')
  }
})

const isDialogUpdate = () => dialog.context()?.addOrUpdate === 'update'

const isUpdating = computed(() => {
  return isDialogUpdate()
})

// Handle image loading errors
function handleImageError() {
  imageError.value = true
  imageLoading.value = false
}

function handleImageLoad() {
  imageError.value = false
  imageLoading.value = false
}

// Retry loading the camera stream
function retryLoadImage() {
  imageError.value = false
  imageLoading.value = true
  imageRetryKey.value++
}

// Watch for dialog context changes
watch(
  () => dialog.context(),
  (context) => {
    imageError.value = false
    imageLoading.value = true
    imageRetryKey.value = 0

    if (!context || context?.addOrUpdate !== 'update') {
      cameraStream.value.streamURL = ''
      cameraStream.value.name = ''
      cameraStream.value.printerId = undefined
      cameraStream.value.aspectRatio = '16:9'
      cameraStream.value.rotationClockwise = 0
      cameraStream.value.flipHorizontal = false
      cameraStream.value.flipVertical = false
      return
    }

    const stream = queryClient
      .getQueryData<CameraWithPrinter[]>(['cameraStream'])
      ?.find(
        (cameraStream) => cameraStream.cameraStream.id === context.cameraId
      )

    if (stream) {
      cameraStream.value.name = stream.cameraStream.name || ''
      cameraStream.value.streamURL = stream.cameraStream.streamURL || ''
      cameraStream.value.printerId = stream.cameraStream.printerId
      cameraStream.value.aspectRatio = stream.cameraStream.aspectRatio || '16:9'
      cameraStream.value.rotationClockwise = stream.cameraStream.rotationClockwise ?? 0
      cameraStream.value.flipHorizontal = stream.cameraStream.flipHorizontal ?? false
      cameraStream.value.flipVertical = stream.cameraStream.flipVertical ?? false
    }
  }
)

function closeDialog() {
  dialog.closeDialog()
}

async function createCamera() {
  if (!formRef.value?.validate()) return

  saving.value = true
  try {
    await CameraStreamService.createCameraStream({
      streamURL: cameraStream.value.streamURL,
      name: cameraStream.value.name,
      printerId: cameraStream.value.printerId,
      aspectRatio: cameraStream.value.aspectRatio,
      rotationClockwise: cameraStream.value.rotationClockwise,
      flipHorizontal: cameraStream.value.flipHorizontal,
      flipVertical: cameraStream.value.flipVertical
    })
    await queryClient.refetchQueries({ queryKey: ['cameraStream'] })
    dialog.closeDialog()
  } catch (error) {
    console.error('Failed to create camera:', error)
  } finally {
    saving.value = false
  }
}

async function updateCamera() {
  if (!formRef.value?.validate()) return

  const cameraId = dialog.context()?.cameraId
  if (!cameraId) {
    console.error('No camera ID provided')
    return
  }

  saving.value = true
  try {
    await CameraStreamService.updateCameraStream(cameraId, {
      streamURL: cameraStream.value.streamURL,
      name: cameraStream.value.name,
      printerId: cameraStream.value.printerId,
      aspectRatio: cameraStream.value.aspectRatio,
      rotationClockwise: cameraStream.value.rotationClockwise,
      flipHorizontal: cameraStream.value.flipHorizontal,
      flipVertical: cameraStream.value.flipVertical
    })
    await queryClient.refetchQueries({ queryKey: ['cameraStream'] })
    dialog.closeDialog()
  } catch (error) {
    console.error('Failed to update camera:', error)
  } finally {
    saving.value = false
  }
}

function close() {
  dialog.closeDialog()
}
</script>

<style scoped>
.camera-preview-container {
  position: relative;
  width: 100%;
  min-height: 300px;
  background: #000;
  display: flex;
  align-items: center;
  justify-content: center;
}

.camera-preview {
  width: 100%;
  height: auto;
  display: block;
}

.camera-preview-loading {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  padding: 20px;
}

.camera-preview-error {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  padding: 20px;
}

code {
  background: rgba(var(--v-theme-on-surface), 0.1);
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 0.875em;
}

.preview-header {
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.12);
  color: rgba(var(--v-theme-on-secondary));
}
</style>
