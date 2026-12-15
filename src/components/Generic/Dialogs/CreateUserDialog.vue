<template>
  <BaseDialog
    :id="dialog.dialogId"
    :max-width="'700px'"
    @beforeOpened="onBeforeDialogOpened()"
    @escape="closeDialog()"
    @opened="onDialogOpened()"
  >
    <v-card class="pa-4">
      <v-card-title>
        <span class="text-h5">
          <v-avatar
            color="primary"
            size="56"
            >{{ avatarInitials }}</v-avatar
          >
          <span class="pl-5"
            >{{ t('users.newVerified') }}

            <v-tooltip top>
              <template v-slot:activator="{ props }">
                <v-btn
                  class="ma-2"
                  fab
                  v-bind="props"
                  x-small
                >
                  <v-icon>question_mark</v-icon>
                </v-btn>
              </template>
              <template v-slot:default>
                {{ t('users.createHint') }}
              </template>
            </v-tooltip>
          </span>
        </span>
      </v-card-title>
      <v-card-text>
        <v-row>
          <v-col :cols="12">
            <v-container>
              <v-row>
                <v-col
                  cols="12"
                  md="6"
                >
                  <v-text-field
                    v-model="formData.username"
                    :rules="[rules.required, rules.minLength]"
                    autofocus
                    :label="t('login.username') + '*'"
                    prepend-icon="person"
                    required
                  />
                  <v-text-field
                    v-model="formData.password"
                    :rules="[rules.required, rules.password]"
                    :label="t('login.password') + '*'"
                    prepend-icon="lock"
                    required
                    type="password"
                  />
                  <v-text-field
                    v-model="passwordConfirm"
                    :rules="[rules.required, rules.passwordMatch]"
                    :label="t('users.confirmPassword') + '*'"
                    prepend-icon="lock"
                    required
                    type="password"
                  />
                  <v-select
                    v-model="formData.roles"
                    :items="roles.map((r) => ({ text: r.name, value: r.name }))"
                    :rules="[rules.required]"
                    :label="t('users.roles') + '*'"
                    multiple
                    prepend-icon="shield"
                    required
                  />
                </v-col>
              </v-row>
            </v-container>
          </v-col>
        </v-row>
      </v-card-text>
      <v-card-actions>
        <em class="text-red"> {{ t('common.requiredHint') }} </em>
        <v-spacer />
        <v-btn
          variant="text"
          @click="closeDialog"
          >{{ t('common.close') }}</v-btn
        >
        <v-btn
          color="blue-darken-1"
          variant="text"
          @click="submit"
          >{{ t('common.create') }}</v-btn
        >
      </v-card-actions>
    </v-card>
  </BaseDialog>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { computed, ref } from 'vue'
import { generateInitials } from '@/shared/noun-adjectives.data'
import { UserService } from '@/backend/user.service'
import { DialogName } from '@/components/Generic/Dialogs/dialog.constants'
import { useDialog } from '@/shared/dialog.composable'
import { appConstants } from '@/shared/app.constants'
import { useSnackbar } from '@/shared/snackbar.composable'
import { Role } from '@/models/user.model'

const { t } = useI18n()

interface CreateUserForm {
  username: string
  password: string
  roles: string[]
}

const dialog = useDialog(DialogName.CreateUserDialog)
const snackbar = useSnackbar()

const formData = ref<CreateUserForm>({
  username: '',
  password: '',
  roles: []
})

const passwordConfirm = ref('')
const roles = ref<Role[]>([])

function onBeforeDialogOpened() {}

async function onDialogOpened() {
  try {
    roles.value = await UserService.listRoles()
  } catch (error) {
    snackbar.openErrorMessage({
      title: t('users.rolesLoadFailed'),
      subtitle: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}

const avatarInitials = computed(() => {
  return formData.value?.username?.length
    ? generateInitials(formData.value.username)
    : '??'
})

const rules = {
  required: (value: string) => !!value || t('common.required'),
  minLength: (value: string) =>
    value.length >= appConstants.minUsernameLength ||
    t('users.minChars', { n: appConstants.minUsernameLength }),
  password: (value: string) => {
    const hasMinLength = value.length >= 8

    if (!hasMinLength) return t('setup.passwordMin')

    return true
  },
  passwordMatch: (value: string) =>
    value === formData.value.password || t('setup.passwordsDontMatch')
}

const validateFormData = () => {
  if (
    !formData.value.username ||
    formData.value.username.length < appConstants.minUsernameLength
  ) {
    snackbar.openErrorMessage({ title: t('users.invalidUsername') })
    return false
  }
  if (
    !formData.value.password ||
    rules.password(formData.value.password) !== true
  ) {
    snackbar.openErrorMessage({ title: t('users.invalidPassword') })
    return false
  }
  if (formData.value.password !== passwordConfirm.value) {
    snackbar.openErrorMessage({ title: t('setup.passwordsDontMatch') })
    return false
  }
  if (!formData.value.roles.length) {
    snackbar.openErrorMessage({ title: t('users.selectRole') })
    return false
  }
  return true
}

const submit = async () => {
  if (!validateFormData()) return
  try {
    await UserService.createUser(formData.value)
    snackbar.openInfoMessage({
      title: t('users.created', { name: formData.value.username })
    })
    closeDialog()
  } catch (error) {
    snackbar.openErrorMessage({
      title: t('users.createFailed'),
      subtitle: error instanceof Error ? error.message : 'Unknown error'
    })
  }
}

const closeDialog = () => {
  formData.value = {
    username: '',
    password: '',
    roles: []
  }
  passwordConfirm.value = ''
  dialog.closeDialog()
}
</script>
