import { i18n } from '@/plugins/i18n'

// English keeps its US format; other languages use their own conventions (es: DD/MM/YYYY, 24h)
function dateLocale(): string {
  const language = i18n.global.locale.value
  return language === 'en' ? 'en-US' : language
}

export function formatIntlDate(dateString: string | Date) {
  const date = new Date(dateString)
  // Then specify how you want your dates to be formatted
  return new Intl.DateTimeFormat('default', { dateStyle: 'long' }).format(date)
}

/**
 * Format a date to a localized string
 * @param dateString - Date to format
 * @returns Formatted date string (MM/DD/YYYY, HH:MM)
 */
export function formatDate(dateString: Date | string | null | undefined): string {
  if (!dateString) return i18n.global.t('time.notAvailable')
  return new Date(dateString).toLocaleString(dateLocale(), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

/**
 * Format a date to a relative time string (e.g., "5m ago", "2h ago")
 * @param dateString - Date to format
 * @returns Relative time string
 */
export function formatRelativeTime(dateString: Date | string): string {
  const now = new Date()
  const date = new Date(dateString)
  const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

  const { t } = i18n.global
  if (diffInMinutes < 1) return t('time.justNow')
  if (diffInMinutes < 60) return t('time.minutesAgo', { n: diffInMinutes })

  const diffInHours = Math.floor(diffInMinutes / 60)
  if (diffInHours < 24) return t('time.hoursAgo', { n: diffInHours })

  const diffInDays = Math.floor(diffInHours / 24)
  if (diffInDays < 7) return t('time.daysAgo', { n: diffInDays })

  const diffInWeeks = Math.floor(diffInDays / 7)
  return t('time.weeksAgo', { n: diffInWeeks })
}

/**
 * Format a duration in seconds to a human-readable string (e.g., "2h 30m")
 * @param seconds - Duration in seconds
 * @returns Formatted duration string or '-' if null/undefined
 */
export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return '-'

  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const secs = Math.floor(seconds % 60)

  if (hours > 0) {
    return `${ hours }h ${ minutes }m ${ secs }s`
  } else if (minutes > 0) {
    return `${ minutes }m ${ secs }s`
  }
  return `${ secs }s`
}
