<template>
  <v-card>
    <v-card-title>{{ t('about.title') }}</v-card-title>
    <v-card-text>
      <p>
        {{ t('about.description') }}
      </p>
      <p class="mt-4">
        <strong>{{ t('about.serverVersion') }}:</strong> {{ serverVersion }}<br />
        <strong>{{ t('about.clientVersion') }}:</strong> {{ version }}<br />
        <strong v-if="monsterPiVersion">{{ t('about.monsterPiVersion') }}: {{ monsterPiVersion }}</strong>
        <strong v-else>{{ t('upgrade.noMonsterPi') }}</strong>
      </p>
      <v-btn
        class="mt-3"
        variant="outlined"
        to="/settings/software-upgrade"
      >
        <v-icon>mdi:mdi-upgrade</v-icon>
        {{ t('about.upgradeSettings') }}
      </v-btn>
    </v-card-text>

    <v-card-title>{{ t('about.docsSupport') }}</v-card-title>
    <v-card-text>
      <v-btn
        href="https://docs.fdm-monster.net"
        target="_blank"
        variant="tonal"
        class="mb-2"
      >
        <v-icon class="mr-2">menu_book</v-icon>
        {{ t('common.documentation') }}
      </v-btn>
      <br />

      <DiscordInviteButton class="mb-2" />

      <br />
      <GithubIssuesButton />
    </v-card-text>

    <v-card-title>{{ t('about.author') }}</v-card-title>
    <v-card-text>
      <div class="d-flex align-center">
        <img
          src="/img/DavidZwart.jpg"
          width="100"
          class="mr-4"
          alt="Creator David Zwart"
        />
        <div>
          <div class="mb-2">David Zwart MSc.</div>
          <div class="d-flex gap-2">
            <v-btn
              icon
              size="small"
              variant="tonal"
              class="mr-2"
              href="https://www.linkedin.com/in/david-zwart-88514083/"
              target="_blank"
            >
              <v-icon>mdi:mdi-linkedin</v-icon>
            </v-btn>
            <v-btn
              icon
              size="small"
              variant="tonal"
              href="https://github.com/davidzwa"
              target="_blank"
            >
              <v-icon>mdi:mdi-github</v-icon>
            </v-btn>
          </div>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { onMounted, ref } from 'vue'
import { AppService } from '@/backend/app.service'
import { version as clientVersion } from '../../../package.json'
import DiscordInviteButton from '@/components/Generic/Actions/DiscordInviteButton.vue'
import GithubIssuesButton from '@/components/Generic/Actions/GithubIssuesButton.vue'

const { t } = useI18n()

const serverVersion = ref('')
const monsterPiVersion = ref<string | null>('')
const version = ref(clientVersion)

onMounted(async () => {
  const versionSpec = await AppService.getVersion()
  serverVersion.value = versionSpec.version
  monsterPiVersion.value = versionSpec.monsterPi
})
</script>
