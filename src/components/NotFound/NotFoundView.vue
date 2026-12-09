<template>
  <v-container>
    <h2 class="text-center mt-lg-12">{{ t('notFound.title') }}</h2>

    <h1 class="text-center">: (</h1>
    <br />
    <h4 class="text-center">
      <v-btn
        class="align-center"
        color="primary"
        to="/"
        variant="elevated"
      >
        <v-icon class="mr-2">home</v-icon>
        {{ t('notFound.home') }}
      </v-btn>

      <span class="pa-5"> {{ t('notFound.or') }} </span>
      <v-btn
        class="align-center"
        variant="elevated"
        @click="goBack()"
      >
        <v-icon class="mr-2">arrow_left</v-icon>
        {{ t('notFound.back') }}
      </v-btn>
    </h4>
  </v-container>
</template>

<script lang="ts" setup>
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'

const { t } = useI18n()

const router = useRouter()

const goBack = () => {
  router.go(-1)
}
</script>
