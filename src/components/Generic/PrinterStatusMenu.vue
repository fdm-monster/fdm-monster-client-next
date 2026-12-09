<template>
  <v-menu
    v-model="menu"
    :close-on-content-click="false"
    location="bottom"
    min-width="300"
  >
    <template #activator="{ props }">
      <v-tooltip location="bottom" :text="t('statusMenu.printers', { n: totalPrinters })">
        <template #activator="{ props: tooltipProps }">
          <v-btn
            variant="tonal"
            v-bind="mergeProps(props, tooltipProps)"
            class="mr-2"
          >
            <v-icon>dashboard</v-icon>
            <span class="d-none d-lg-inline ml-2">{{ t('statusMenu.printers', { n: totalPrinters }) }}</span>
          </v-btn>
        </template>
      </v-tooltip>
    </template>

    <v-card>
      <v-card-title class="d-flex align-center">
        <v-icon class="mr-2">dashboard</v-icon>
        {{ t('statusMenu.title') }}
      </v-card-title>

      <v-card-text class="pa-0">
        <v-list density="compact">
          <v-list-item>
            <template #prepend>
              <v-icon color="success">print</v-icon>
            </template>
            <v-list-item-title>{{ t('printerState.printing') }}</v-list-item-title>
            <template #append>
              <v-chip size="small" color="success">{{ printingCount }}</v-chip>
            </template>
          </v-list-item>

          <v-list-item>
            <template #prepend>
              <v-icon color="info">ac_unit</v-icon>
            </template>
            <v-list-item-title>{{ t('printerState.operational') }}</v-list-item-title>
            <template #append>
              <v-chip size="small" color="info">{{ operationalCount }}</v-chip>
            </template>
          </v-list-item>

          <v-list-item>
            <template #prepend>
              <v-icon color="warning">handyman</v-icon>
            </template>
            <v-list-item-title>{{ t('printerState.maintenance') }}</v-list-item-title>
            <template #append>
              <v-chip size="small" color="warning">{{ maintenanceCount }}</v-chip>
            </template>
          </v-list-item>

          <v-list-item>
            <template #prepend>
              <v-icon color="error">usb_off</v-icon>
            </template>
            <v-list-item-title>{{ t('printerState.disconnected') }}</v-list-item-title>
            <template #append>
              <v-chip size="small" color="error">{{ disconnectedCount }}</v-chip>
            </template>
          </v-list-item>

          <v-list-item>
            <template #prepend>
              <v-icon>print_disabled</v-icon>
            </template>
            <v-list-item-title>{{ t('printerState.disabled') }}</v-list-item-title>
            <template #append>
              <v-chip size="small">{{ disabledCount }}</v-chip>
            </template>
          </v-list-item>
        </v-list>
      </v-card-text>

      <v-card-actions>
        <v-btn
          variant="tonal"
          color="primary"
          block
          prepend-icon="dashboard"
          @click="goToDashboard"
        >
          {{ t('statusMenu.viewDashboard') }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-menu>
</template>

<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { ref, computed, mergeProps } from "vue";
import { useRouter } from 'vue-router'
import { usePrinterStore } from '@/store/printer.store'
import { usePrinterStateStore } from '@/store/printer-state.store'

const { t } = useI18n()

const menu = ref(false)
const router = useRouter()
const printerStore = usePrinterStore()
const printerStateStore = usePrinterStateStore()

const totalPrinters = computed(() => printerStore.printers.length)
const printingCount = computed(() => printerStateStore.printingCount)
const operationalCount = computed(() => printerStateStore.operationalNotPrintingCount)
const maintenanceCount = computed(() => printerStore.maintenanceCount)
const disconnectedCount = computed(() => printerStore.disconnectedCount)
const disabledCount = computed(() => printerStore.disabledCount)

function goToDashboard() {
  menu.value = false
  router.push('/')
}
</script>
