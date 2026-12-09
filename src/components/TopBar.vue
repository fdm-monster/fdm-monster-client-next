<template>
  <v-app-bar :color="badge.palette.value ?? undefined" elevation="0">
    <div class="d-none d-xl-flex align-center flex-shrink-0 text-h6 text-uppercase pl-4">
      <span class="font-weight-light">FDM&nbsp;</span>
      <strong>Monster</strong>
    </div>

    <v-chip
      v-if="badge.chipText.value"
      color="yellow"
      variant="elevated"
      size="small"
      class="ml-3 mr-3 flex-shrink-0 text-black font-weight-bold text-uppercase"
    >
      {{ badge.chipText.value }}
    </v-chip>

    <span
      v-if="pageTitle"
      class="text-h6 font-weight-light text-uppercase pl-2 page-title-divider flex-shrink-0"
    >
      {{ pageTitle }}
    </span>

    <v-spacer />

    <PrinterStatusMenu />

    <QueueMenu />

    <PrintJobsMenu />

    <v-menu
      v-if="authStore.hasAuthToken && !authStore.isLoginExpired"
      :close-on-content-click="false"
      location="bottom right"
      open-on-hover
      transition="slide-y-transition"
    >
      <template #activator="{ props }">
        <v-tooltip location="bottom" :text="username ?? t('topBar.account')">
          <template #activator="{ props: tooltipProps }">
            <v-btn
              class="ml-2"
              variant="tonal"
              v-bind="mergeProps(props, tooltipProps)"
            >
              <v-icon>mdi:mdi-account</v-icon>
              <span class="d-none d-lg-inline ml-2">{{ username }}</span>
            </v-btn>
          </template>
        </v-tooltip>
      </template>

      <v-list>
        <v-list-item
          v-for="(item, index) in items"
          :key="index"
          :to="item.path"
          :title="t(item.titleKey)"
          :prepend-icon="item.icon"
          link
        />
        <v-menu location="start" open-on-hover>
          <template #activator="{ props: languageProps }">
            <v-list-item
              v-bind="languageProps"
              prepend-icon="translate"
              :title="t('language.label')"
              :subtitle="currentLanguageLabel"
              data-testid="language-menu"
            />
          </template>
          <v-list density="compact">
            <v-list-item
              :active="profileStore.language === null"
              :title="t('language.automatic', { language: browserLanguageName })"
              @click="changeLanguage(null)"
            />
            <v-list-item
              v-for="language in SUPPORTED_LANGUAGES"
              :key="language.code"
              :active="profileStore.language === language.code"
              :title="language.name"
              :lang="language.code"
              @click="changeLanguage(language.code)"
            />
          </v-list>
        </v-menu>
        <v-divider v-if="isDevEnv" />
        <v-list-item v-if="isDevEnv && expiry" disabled>
          <template #prepend>
            <v-icon>schedule</v-icon>
          </template>
          <v-list-item-title class="text-caption">
            {{ t('topBar.authExpiry', { expiry }) }}
          </v-list-item-title>
        </v-list-item>
        <v-list-item v-if="isDevEnv" disabled>
          <template #prepend>
            <v-icon>wifi</v-icon>
          </template>
          <v-list-item-title class="text-caption font-monospace">
            SocketIO: S{{ socketState.setup ? 1 : 0 }} C{{ socketState.connected ? 1 : 0 }} A{{ socketState.active ? 1 : 0 }}
          </v-list-item-title>
          <v-list-item-subtitle class="text-caption">
            {{ socketState.id }}
          </v-list-item-subtitle>
        </v-list-item>
      </v-list>
    </v-menu>

    <TooltipButton
      v-if="authStore.loginRequired === true"
      :tooltip="t('topBar.logoutTooltip')"
      :text="t('topBar.logout')"
      text-class="d-none d-lg-inline"
      icon="logout"
      variant="tonal"
      @click="logout()"
    />

    <HelpOverlay />
  </v-app-bar>
</template>

<script lang="ts" setup>
import { computed, mergeProps, ref } from "vue";
import { useRouter, useRoute } from 'vue-router'
import { useIntervalFn } from '@vueuse/core'
import PrinterStatusMenu from '@/components/Generic/PrinterStatusMenu.vue'
import QueueMenu from '@/components/Generic/QueueMenu.vue'
import PrintJobsMenu from '@/components/Generic/PrintJobsMenu.vue'
import { useAuthStore } from '@/store/auth.store'
import { useProfileStore } from '@/store/profile.store'
import { routeToLogin } from '@/router/utils'
import { isDevEnv, isProdEnv } from '@/shared/app.constants'
import { socketState } from "@/shared/socketio.service";
import { useDevInstanceBadge } from '@/shared/dev-instance-badge.composable'
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LANGUAGES } from '@/plugins/i18n'
import { browserLanguage } from '@/shared/language'
import { useSnackbar } from '@/shared/snackbar.composable'

const profileStore = useProfileStore()
const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()
const badge = useDevInstanceBadge()
const { t } = useI18n()
const snackbar = useSnackbar()

const languageName = (code: string) => SUPPORTED_LANGUAGES.find((l) => l.code === code)?.name ?? code
const browserLanguageName = computed(() => languageName(browserLanguage()))
const currentLanguageLabel = computed(() =>
  profileStore.language === null
    ? t('language.automatic', { language: browserLanguageName.value })
    : languageName(profileStore.language)
)

async function changeLanguage(language: string | null) {
  try {
    await profileStore.setLanguage(language)
  } catch (e) {
    console.error('Failed to save language on the server', e)
    snackbar.error(t('language.saveFailed'))
  }
}

// Page title translation keys based on route
const pageTitles: Record<string, string> = {
  'Print Jobs': 'pageTitle.printJobs',
  'Print Queue': 'pageTitle.printQueue',
  CameraGridView: 'pageTitle.cameras',
  PrintersView: 'pageTitle.printerList',
  PrinterGrid: 'pageTitle.printerGrid',
  Settings: 'pageTitle.settings',
  Files: 'pageTitle.files',
  MaintenanceLogs: 'pageTitle.maintenanceLogs'
  // Add more page titles as needed
}

const pageTitle = computed(() => {
  const routeName = route.name as string
  const routePath = route.path as string

  // Handle settings pages based on path with breadcrumb format
  if (routePath.startsWith('/settings/')) {
    const settingsPageMap: Record<string, string> = {
      '/settings/floors': 'floors',
      '/settings/printer': 'printer',
      '/settings/emergency-commands': 'emergencyCommands',
      '/settings/server-protection': 'serverProtection',
      '/settings/user-management': 'users',
      '/settings/account': 'account',
      '/settings/software-upgrade': 'softwareUpgrade',
      '/settings/diagnostics': 'diagnostics',
      '/settings/experimental': 'experimental',
      '/settings/debug-socket': 'debugSocket',
      '/settings/about': 'about'
    }
    const section = settingsPageMap[routePath]
    return section
      ? t('pageTitle.settingsSection', { section: t(`pageTitle.settingsSections.${ section }`) })
      : t('pageTitle.settings')
  }

  const titleKey = pageTitles[routeName]
  return titleKey ? t(titleKey) : ''
})

const items = [
  { titleKey: 'topBar.openProfile', icon: 'mdi:mdi-account', path: '/settings/account' }
]

const now = ref(Date.now())
if (isDevEnv) {
  useIntervalFn(() => {
    now.value = Date.now()
  }, 1000)
}

const expiry = computed(() => {
  if (isProdEnv) {
    return ''
  }
  if (!authStore.tokenClaims?.exp) {
    return ''
  }
  const diffValue = authStore.tokenClaims.exp - now.value / 1000
  return `${Math.round(diffValue)}s`
})

const username = computed(() => {
  return profileStore.username
})

async function logout() {
  await authStore.logout(true)
  await routeToLogin(router)
}
</script>

<style scoped>
.page-title-container {
  display: flex;
  flex-direction: column;
  gap: 2px;
  flex-shrink: 0;
  white-space: nowrap;
}

.page-title-divider {
  border-left: 2px solid rgb(var(--v-theme-primary));
}

:deep(.v-toolbar__content) {
  flex-wrap: nowrap !important;
}
</style>
