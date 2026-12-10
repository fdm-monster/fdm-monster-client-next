import { i18n } from '@/plugins/i18n'

// Untyped view of the translator: keys here are built at runtime
const translator = i18n.global as unknown as {
  t: (key: string) => string
  te: (key: string, locale?: string) => boolean
}

/**
 * Print job statuses are stored in English upper case (QUEUED, PRINTING...). Translate only for display.
 * Unknown values are shown as-is.
 */
export function translateJobStatus(status?: string | null): string {
  if (!status) return translator.t('common.unknown')
  const key = `jobStatus.${ status }`
  return translator.te(key, 'en') ? translator.t(key) : status
}
