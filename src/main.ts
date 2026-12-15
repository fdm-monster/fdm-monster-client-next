import App from '@/App.vue'
import router from './router'
import {
  createSentryPiniaPlugin,
  browserTracingIntegration,
  captureException,
  replayIntegration, init as initSentry
} from '@sentry/vue'
import { createApp } from 'vue'
import { AxiosError } from 'axios'
import { useSnackbar } from './shared/snackbar.composable'
import { getFileDropDirective } from './directives/file-upload.directive'
import { getDropPrinterPositionDirective } from './directives/printer-drop-position.directive'
import { VueQueryPlugin } from "@tanstack/vue-query";
import { createPinia } from "pinia";
import { vuetify } from "@/plugins/vuetify";
import { i18n } from "@/plugins/i18n";
import { initLanguage } from "@/shared/language";

const { t } = i18n.global

const app = createApp(App)

console.log(
  `[DEV: ${ import.meta.env.DEV }][PROD: ${ import.meta.env.PROD }]`,
  import.meta.env.PACKAGE_VERSION
)

initSentry({
  app,
  dsn: 'https://0831d0eec221b85ee4ae69b8410fe31c@o4503975545733120.ingest.us.sentry.io/4510641487937536',
  integrations: [
    browserTracingIntegration({
      router
    }),
    replayIntegration()
  ],
  release: import.meta.env.PACKAGE_VERSION,
  environment: process.env.NODE_ENV,
  enabled: process.env.NODE_ENV === 'production', // Set tracesSampleRate to 1.0 to capture 100%
  // of transactions for performance monitoring.
  // We recommend adjusting this value in production
  tracesSampleRate: 1, // tracePropagationTargets: ["localhost", /^https:\/\/yourserver\.io\/api/],
  // Capture Replay for 10% of all sessions,
  // plus for 100% of sessions with an error
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1,
  sendDefaultPii: false
})

app.config.errorHandler = (err: unknown) => {
  if (err instanceof AxiosError) {
    console.error(
      `An error was caught [${ err.name }]:\n ${ err.message }\n ${ err.config?.url }\n${ err.stack }`
    )

    // Check for common HTTP status codes and provide better messages
    let title = t('errors.generic')
    let subtitle = err.message
    const status = err.response?.status

    if (status === 500) {
      title = t('errors.serverError')
      subtitle = t('errors.serverErrorUnexpected')
    } else if (status === 404) {
      title = t('errors.notFound')
      subtitle = t('errors.notFoundSubtitle')
    } else if (status === 403) {
      title = t('errors.accessDenied')
      subtitle = t('errors.accessDeniedSubtitle')
    } else if (status === 401) {
      title = t('errors.authenticationRequired')
      subtitle = t('errors.authenticationRequiredSubtitle')
    } else if (status && status >= 400 && status < 500) {
      title = t('errors.requestError')
      subtitle = t('errors.requestErrorSubtitle')
    } else if (status && status >= 500) {
      title = t('errors.serverError')
      subtitle = t('errors.serverErrorDifficulties')
    } else if (err.code === 'NETWORK_ERROR' || err.code === 'ECONNREFUSED') {
      title = t('errors.connectionError')
      subtitle = t('errors.connectionErrorSubtitle')
    }

    useSnackbar().openErrorMessage({
      title,
      subtitle,
      timeout: 5000
    })
    return
  } else if (err instanceof Error) {
    console.error(
      `An error was caught [${ err.name }]:\n ${ err.message }\n ${ err.stack }`
    )
    useSnackbar().openErrorMessage({
      title: t('errors.generic'),
      subtitle: err.message,
      timeout: 5000
    })
  } else {
    console.error('Unknown error caught:', err)
    useSnackbar().openErrorMessage({
      title: t('errors.generic'),
      subtitle: t('errors.unexpected'),
      timeout: 5000
    })
  }

  captureException(err)
}

app.directive('drop-upload', getFileDropDirective())
app.directive('drop-printer-position', getDropPrinterPositionDirective())

const pinia = createPinia();
pinia.use(createSentryPiniaPlugin());
app.use(pinia)

app.use(VueQueryPlugin)
app.use(i18n)
app.use(vuetify)
app.use(router)

// Start in this browser's language preference (no English flash); the user profile may change it after login
initLanguage()
  .catch((e) => console.error('Failed to load language, using English', e))
  .finally(() => app.mount('#app'))
