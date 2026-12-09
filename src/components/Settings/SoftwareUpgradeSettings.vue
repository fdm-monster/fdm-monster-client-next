<template>
  <v-card>
    <v-card-text>
      <SettingSection :title="t('upgrade.current')" :usecols="false">
        <div>{{ t('upgrade.serverVersion', { version: serverVersion }) }}</div>
        <div>{{ t('upgrade.clientVersion', { version }) }}</div>
        <div v-if="monsterPiVersion">
          {{ t('upgrade.monsterPiVersion', { version: monsterPiVersion }) }}
        </div>
        <div v-else>
          {{ t('upgrade.noMonsterPi') }}
        </div>
      </SettingSection>

      <v-divider />

      <SettingSection
        :title="t('upgrade.serverTitle')"
        :tooltip="t('upgrade.serverTooltip')"
        :usecols="false"
      >
        <div>
          {{ t('upgrade.pleaseVisit') }}
          <a href="https://docs.fdm-monster.net/docs/installing/">
            {{ t('upgrade.installDocs') }}
          </a>
          {{ t('upgrade.serverInstructions') }}
        </div>
      </SettingSection>

      <v-divider />

      <SettingSection
        :title="t('upgrade.clientTitle')"
        :tooltip="t('upgrade.clientTooltip')"
        :usecols="false"
      >
        <div class="mb-3">
          {{ t('upgrade.pleaseVisit') }}
          <a
            href="https://docs.fdm-monster.net/docs/configuration/updating_client_bundle"
          >
            {{ t('upgrade.installDocs') }}
          </a>
          {{ t('upgrade.clientInstructions') }}
        </div>

        <div class="font-weight-bold mb-2">{{ t('upgrade.selectRelease') }}:</div>
        <div class="mb-2">
          {{ t('upgrade.minimum', { version: minimum?.tag_name }) }}
        </div>

        <v-alert v-if="loading">{{ t('upgrade.loading') }}</v-alert>
        <v-alert v-if="!loading && !filteredReleases?.length">
          {{ t('upgrade.none') }}
        </v-alert>

        <v-radio-group v-model="selectedRelease">
          <v-radio
            v-for="release in filteredReleases"
            :key="release.tag_name"
            :disabled="isDisabledRelease(release)"
            :label="calculateLabelDisabledReason(release)"
            :value="release.tag_name"
          />
        </v-radio-group>

        <v-alert
          v-if="showPreReleases"
          color="primary"
          max-width="500px"
          class="mb-3"
        >
          {{ t('upgrade.prereleaseWarning') }}
        </v-alert>

        <v-checkbox
          v-model="allowDowngrade"
          :label="t('upgrade.allowDowngrade')"
        />
        <v-checkbox
          v-model="showPreReleases"
          :disabled="getIsCurrentUnstable"
          :label="
            getIsCurrentUnstable
              ? t('upgrade.showPrereleasesCurrent')
              : t('upgrade.showPrereleases')
          "
        />

        <div class="mt-3">
          <v-btn
            class="mr-4"
            color="secondary"
            @click="loadReleases()"
          >
            {{ t('upgrade.reload') }}
          </v-btn>
          <v-btn
            :disabled="
              !selectedRelease?.length || selectedRelease === current?.tag_name
            "
            color="primary"
            variant="flat"
            @click="clickUpdateClient(selectedRelease)"
          >
            <v-icon>upgrade</v-icon>
            {{ t('upgrade.upgradeClient') }}
          </v-btn>
        </div>
      </SettingSection>
    </v-card-text>
  </v-card>
</template>
<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { AppService } from '@/backend/app.service'
import { computed, onMounted, ref } from 'vue'
import { version as packageJsonVersion } from '../../../package.json'
import { IRelease } from '@/models/server/client-releases.model'
import { compare, minor } from 'semver'
import SettingSection from '@/components/Settings/Shared/SettingSection.vue'

const { t } = useI18n()

const errorMessage = ref('')
const loading = ref(true)
const rateLimitExceeded = ref(false)
const allowDowngrade = ref(false)
const serverVersion = ref('')
const monsterPiVersion = ref<string>('')
const version = ref(packageJsonVersion)
const current = ref<IRelease>()
const minimum = ref<IRelease>()
const selectedRelease = ref<string>()
const showPreReleases = ref<boolean>(false)
const loadedClientReleases = ref<IRelease[]>([])

onMounted(async () => {
  await loadReleases()

  const versionSpec = await AppService.getVersion()
  serverVersion.value = versionSpec.version
  monsterPiVersion.value = versionSpec.monsterPi?.trim() || ''
})

async function loadReleases() {
  loading.value = true
  errorMessage.value = ''
  rateLimitExceeded.value = false

  try {
    const rateLimit = await AppService.getGithubRateLimit()
    if (rateLimit.rate.remaining === 0) {
      const limitResetAt = new Date(rateLimit.rate.reset)
      const time = limitResetAt.toLocaleTimeString()
      const diff = rateLimit.rate.reset * 1000 - Date.now()
      const diffMinutes = Math.ceil(diff / 60000)
      errorMessage.value = t('upgrade.rateLimit', { time, minutes: diffMinutes })
      loading.value = false
      rateLimitExceeded.value = true
      return
    }
  } catch (e) {
    loading.value = false
    return
  }

  try {
    const clientReleases = await AppService.getClientReleases()
    current.value = clientReleases.current
    minimum.value = clientReleases.minimum
    loadedClientReleases.value = clientReleases.releases
  } catch (e: any) {
    errorMessage.value = t('upgrade.loadError', { error: e.message })
  } finally {
    loading.value = false
  }
}

const filteredReleases = computed(() => {
  return loadedClientReleases.value.filter((release) => {
    const isMinimumVersionOrHigher =
      minor(release.tag_name) === minor(minimum.value!.tag_name)
    const isReleaseCandidate = isVersionUnstable(release)
    const isDraft = release.draft

    return (
      isMinimumVersionOrHigher &&
      (isCurrentUnstable() || showPreReleases.value || !isReleaseCandidate) &&
      !isDraft
    )
  })
})

const getIsCurrentUnstable = computed(() => {
  return isCurrentUnstable()
})

function isCurrentUnstable() {
  // Determine if current is rc/unstable, meaning we should ignore prerelease filter checkbox
  const currentRelease = current.value
  return isVersionUnstable(currentRelease)
}

function isDisabledRelease(release: IRelease) {
  return (
    isCurrentRelease(release) ||
    !isUpgradeOrAllowedDowngrade(release, current.value) ||
    isBelowMinimum(release)
  )
}

function calculateLabelDisabledReason(release: IRelease) {
  const prefix = isVersionUnstable(release)
    ? `${release.tag_name}, unstable`
    : release.tag_name

  if (isCurrentRelease(release)) {
    return `${prefix}, currently installed`
  }
  if (isBelowMinimum(release)) {
    return `${prefix}, below minimum`
  }
  if (!isUpgradeOrAllowedDowngrade(release, current.value)) {
    return `${prefix}, downgrade not allowed`
  }

  return prefix
}

function isVersionUnstable(release?: IRelease) {
  if (release?.tag_name?.length) {
    return (
      release.prerelease ||
      release.tag_name.includes('rc') ||
      release.tag_name.includes('unstable')
    )
  }
  return false
}

function isBelowMinimum(release: IRelease) {
  return compare(release.tag_name, minimum.value!.tag_name) === -1
}

function isUpgradeOrAllowedDowngrade(release: IRelease, current?: IRelease) {
  // If no current release is known, we need to throw
  if (!current) {
    throw new Error('No current release is known, cannot compare.')
  }
  if (allowDowngrade.value) {
    return true
  }

  return (
    compare(release.tag_name, current.tag_name) !== -1 &&
    compare(release.tag_name, minimum.value!.tag_name) !== -1
  )
}

function isCurrentRelease(release: IRelease) {
  return release.tag_name === current.value?.tag_name
}

async function clickUpdateClient(version?: string) {
  if (
    !confirm(
      t('upgrade.confirm')
    )
  ) {
    return
  }

  await AppService.updateClientDistGithub(version, allowDowngrade.value)
  location.reload()
}
</script>
