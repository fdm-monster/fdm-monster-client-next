<template>
  <v-card>
    <v-card-text>
      <v-alert v-if="!loginEnabled" color="primary" variant="tonal" class="mb-4">
        {{ t('account.loginDisabled') }}
      </v-alert>

      <SettingSection :title="t('account.changeUsername')" :usecols="false">
        <v-text-field
          v-model="formData.username"
          :disabled="!loginEnabled"
          :label="t('account.usernameLabel')"
        />
        <v-btn
          :disabled="!loginEnabled"
          color="primary"
          class="mt-2"
          @click="changeUsername()"
        >
          {{ t('account.changeUsernameButton') }}
        </v-btn>
      </SettingSection>

      <v-divider />

      <SettingSection :title="t('account.changePassword')" :usecols="false">
        <v-text-field
          v-model="formData.oldPassword"
          :disabled="!loginEnabled"
          :placeholder="t('account.oldPassword')"
          type="password"
          :label="t('account.oldPassword')"
          class="mb-3"
        />
        <v-text-field
          v-model="formData.newPassword"
          :disabled="!loginEnabled"
          :placeholder="t('account.newPassword')"
          type="password"
          :label="t('account.newPassword')"
          class="mb-3"
        />
        <v-text-field
          v-model="formData.repeatPassword"
          :disabled="!loginEnabled"
          :placeholder="t('account.repeatNewPassword')"
          type="password"
          :label="t('account.repeatNewPassword')"
          class="mb-3"
        />
        <v-btn
          :disabled="!loginEnabled"
          color="primary"
          @click="changePassword()"
        >
          {{ t('account.changePasswordButton') }}
        </v-btn>
      </SettingSection>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { useProfileStore } from '@/store/profile.store'
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { UserService } from '@/backend/user.service'
import { useSnackbar } from '@/shared/snackbar.composable'
import { useAuthStore } from '@/store/auth.store'
import { routeToLogin } from '@/router/utils'
import { useSettingsStore } from '@/store/settings.store'
import SettingSection from '@/components/Settings/Shared/SettingSection.vue'

const { t } = useI18n()

const settingsStore = useSettingsStore()
const profileStore = useProfileStore()
const authStore = useAuthStore()
const router = useRouter()
const snackbar = useSnackbar()
const loginEnabled = ref<boolean>()
const userId = ref<number | null>(null)
const formData = ref<{
  username: string
  oldPassword: string
  newPassword: string
  repeatPassword: string
}>({ username: '', newPassword: '', oldPassword: '', repeatPassword: '' })

onMounted(async () => {
  await settingsStore.loadSettings()
  loginEnabled.value = settingsStore.settings?.server.loginRequired

  await profileStore.getProfile()
  formData.value.username = profileStore.username as string
  userId.value = profileStore.userId
})

async function changeUsername() {
  if (!userId.value?.toString()?.length) {
    snackbar.openErrorMessage({ title: t('account.userNotLoaded') })
    return
  }
  await UserService.changeUsername(userId.value, formData.value.username)

  await profileStore.getProfile()
  formData.value.username = profileStore.username as string
  snackbar.openInfoMessage({ title: t('account.usernameChanged') })
}

async function changePassword() {
  if (!userId.value?.toString()?.length) {
    snackbar.openErrorMessage({ title: t('account.userNotLoaded') })
    return
  }
  if (formData.value.newPassword !== formData.value.repeatPassword) {
    snackbar.openErrorMessage({ title: t('setup.passwordsDontMatch') })
    return
  }
  await UserService.changePassword(
    userId.value,
    formData.value.oldPassword,
    formData.value.newPassword
  )
  formData.value.oldPassword = ''
  formData.value.newPassword = ''
  formData.value.repeatPassword = ''
  snackbar.openInfoMessage({ title: t('account.passwordChanged') })
  await authStore.logout(true)
  await routeToLogin(router)
}
</script>
