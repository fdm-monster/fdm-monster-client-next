<template>
  <v-card>
    <v-card-text>
      <GridLoader
        v-if="loading"
        :size="20"
        color="#a70015"
        style="margin: 250px; position: absolute"
      />

      <SettingSection :title="t('users.title')" :usecols="false">
        <div class="mb-4">
          <v-btn
            :disabled="!profile?.isRootUser"
            color="primary"
            prepend-icon="add"
            @click="openCreateUserDialog()"
          >
            {{ t('users.createVerified') }}
          </v-btn>
        </div>

        <v-table theme="dark" hover>
          <thead>
            <tr>
              <th scope="col" class="text-left">{{ t('login.username') }}</th>
              <th scope="col" class="text-left">{{ t('maintenanceLogs.status') }}</th>
              <th scope="col" class="text-left">{{ t('users.roles') }}</th>
              <th scope="col" class="text-left">{{ t('files.details.created') }}</th>
              <th scope="col" class="text-right">{{ t('printers.headers.actions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(user, index) in users"
              :key="index"
              :class="{ 'bg-grey-darken-3': isCurrentAccount(user) }"
            >
              <td>
                <div class="d-flex align-center">
                  <span class="font-weight-medium">{{ user.username }}</span>
                  <v-chip
                    v-if="isCurrentAccount(user)"
                    color="primary"
                    size="x-small"
                    class="ml-2"
                  >
                    {{ t('users.you') }}
                  </v-chip>
                </div>
              </td>
              <td>
                <div class="d-flex align-center ga-1">
                  <v-chip
                    :color="user.isVerified ? 'success' : 'warning'"
                    size="x-small"
                  >
                    {{ user.isVerified ? t('users.verified') : t('users.unverified') }}
                  </v-chip>
                  <v-chip
                    v-if="user.isDemoUser"
                    size="x-small"
                    color="info"
                  >
                    Demo
                  </v-chip>
                </div>
              </td>
              <td>
                <div v-if="profile?.isRootUser" style="min-width: 200px">
                  <v-select
                    :items="roles.map((r) => ({ title: r.name, value: r.name }))"
                    v-model="user.roles"
                    multiple
                    chips
                    density="compact"
                    variant="outlined"
                    hide-details
                    @update:model-value="updateUserRoles(user)"
                  >
                    <template v-slot:prepend-item v-if="user.isRootUser">
                      <v-list-item>
                        <v-chip size="small" color="error">{{ t('users.owner') }}</v-chip>
                      </v-list-item>
                      <v-divider />
                    </template>
                  </v-select>
                </div>
                <div v-else class="d-flex align-center ga-1 flex-wrap">
                  <v-chip
                    v-if="user.isRootUser"
                    size="x-small"
                    color="error"
                  >
                    {{ t('users.owner') }}
                  </v-chip>
                  <v-chip
                    v-for="role of user.roles"
                    :key="role"
                    size="x-small"
                  >
                    {{ role }}
                  </v-chip>
                </div>
              </td>
              <td class="text-caption">
                {{ formatIntlDate(user.createdAt) }}
              </td>
              <td>
                <div class="d-flex justify-end ga-1">
                  <v-tooltip :text="user.isVerified ? t('users.setUnverified') : t('users.setVerified')">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        v-bind="props"
                        :disabled="isCurrentAccount(user) || user.isRootUser"
                        :color="user.isVerified ? 'warning' : 'success'"
                        size="small"
                        icon
                        variant="text"
                        @click="verifyUser(user, !user.isVerified)"
                      >
                        <v-icon>{{ user.isVerified ? 'shield_off' : 'shield' }}</v-icon>
                      </v-btn>
                    </template>
                  </v-tooltip>

                  <v-tooltip :text="t('users.toggleOwner')">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        v-bind="props"
                        :disabled="isCurrentAccount(user) || !profile?.isRootUser"
                        :color="user.isRootUser ? 'warning' : 'primary'"
                        size="small"
                        icon
                        variant="text"
                        @click="setRootUser(user, !user.isRootUser)"
                      >
                        <v-icon>{{ user.isRootUser ? 'key_off' : 'key' }}</v-icon>
                      </v-btn>
                    </template>
                  </v-tooltip>

                  <v-tooltip :text="t('users.delete')">
                    <template v-slot:activator="{ props }">
                      <v-btn
                        v-bind="props"
                        :disabled="isCurrentAccount(user) || user.isRootUser"
                        color="error"
                        size="small"
                        icon
                        variant="text"
                        @click="deleteUser(user)"
                      >
                        <v-icon>delete</v-icon>
                      </v-btn>
                    </template>
                  </v-tooltip>
                </div>
              </td>
            </tr>
          </tbody>
        </v-table>
      </SettingSection>
    </v-card-text>
  </v-card>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { ref } from 'vue'
import { UserService } from '@/backend/user.service'
import { Role, User } from '@/models/user.model'
import { formatIntlDate } from '@/utils/date-time.utils'
import GridLoader from '@/components/Generic/Loaders/GridLoader.vue'
import { useQuery } from '@tanstack/vue-query'
import { useSnackbar } from '@/shared/snackbar.composable'
import { useDialog } from '@/shared/dialog.composable'
import { DialogName } from '@/components/Generic/Dialogs/dialog.constants'
import SettingSection from '@/components/Settings/Shared/SettingSection.vue'

const { t } = useI18n()

const snackbar = useSnackbar()
const loading = ref<boolean>(false)
const profile = ref<User>()
const users = ref<User[]>([])
const roles = ref<Role[]>([])

async function loadData() {
  loading.value = true
  try {
    profile.value = await UserService.getProfile()
    roles.value = await UserService.listRoles()
    users.value = await UserService.listUsers()
  } catch (e) {
    loading.value = false
    console.error(e)
    throw e
  }

  loading.value = false

  return {
    users,
    roles,
    profile
  }
}

const userQuery = useQuery({
  queryKey: ['userRolesProfile'],
  queryFn: loadData
})

function isCurrentAccount(user: User): boolean {
  return user.id == profile.value?.id
}

async function deleteUser(user: User) {
  if (!confirm(t('users.confirmDelete', { name: user.username }))) {
    return
  }

  try {
    loading.value = true
    await UserService.deleteUser(user.id)
    await userQuery.refetch()
  } catch (e) {
    loading.value = false
    console.error(e)
    throw e
  }
  loading.value = false

  snackbar.info(t('users.deleted', { name: user.username }))
}

async function verifyUser(user: User, isVerified: boolean = true) {
  if (user.isRootUser) {
    snackbar.error(t('users.notAllowedOnOwner'))
    return
  }
  if (
    !confirm(
      isVerified ? t('users.confirmVerify', { name: user.username }) : t('users.confirmUnverify', { name: user.username })
    )
  ) {
    return
  }

  try {
    loading.value = true
    await UserService.setUserVerified(user.id, isVerified)
    await userQuery.refetch()
  } catch (e) {
    loading.value = false
    console.error(e)
    throw e
  }
  loading.value = false

  snackbar.info(
    isVerified
      ? t('users.verifiedMsg', { name: user.username })
      : t('users.unverifiedMsg', { name: user.username })
  )
}

async function setRootUser(user: User, isRootUser: boolean = true) {
  if (!profile.value?.isRootUser) {
    snackbar.error(
      t('users.notOwner')
    )
  }

  if (
    !confirm(
      isRootUser ? t('users.confirmSetOwner', { name: user.username }) : t('users.confirmRemoveOwner', { name: user.username })
    )
  ) {
    return
  }

  try {
    loading.value = true
    await UserService.setRootUser(user.id, isRootUser)
    await userQuery.refetch()
  } catch (e) {
    loading.value = false
    console.error(e)
    throw e
  }
  loading.value = false

  snackbar.info(
    isRootUser
      ? t('users.ownerSet', { name: user.username })
      : t('users.ownerRemoved', { name: user.username })
  )
}

// Define the new function to update user roles
async function updateUserRoles(user: User) {
  try {
    loading.value = true
    await UserService.setUserRoles(user.id, user.roles)
    await userQuery.refetch()
    snackbar.info(t('users.rolesUpdated', { name: user.username }))
  } catch (e) {
    loading.value = false
    console.error(e)
    snackbar.error(t('users.rolesFailed', { name: user.username }))
    throw e
  }
  loading.value = false
}

async function openCreateUserDialog() {
  await useDialog(DialogName.CreateUserDialog).openDialog()
}
</script>
