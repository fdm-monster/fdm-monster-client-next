<template>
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
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { SUPPORTED_LANGUAGES } from '@/plugins/i18n'
import { browserLanguage } from '@/shared/language'
import { useProfileStore } from '@/store/profile.store'
import { useSnackbar } from '@/shared/snackbar.composable'

const { t } = useI18n()
const profileStore = useProfileStore()
const snackbar = useSnackbar()

const browserLanguageName = computed(
  () => SUPPORTED_LANGUAGES.find((l) => l.code === browserLanguage())?.name ?? browserLanguage()
)

async function changeLanguage(language: string | null) {
  try {
    await profileStore.setLanguage(language)
  } catch (e) {
    console.error('Failed to save language on the server', e)
    snackbar.error(t('language.saveFailed'))
  }
}
</script>
