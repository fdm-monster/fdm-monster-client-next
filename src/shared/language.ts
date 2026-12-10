import { DEFAULT_LANGUAGE, isSupportedLanguage, type LanguageCode, setI18nLanguage, SUPPORTED_LANGUAGES } from '@/plugins/i18n'

/**
 * Language preference: a language code, or null for "automatic" (follow the browser).
 *
 * The preference is stored per user on the server (user profile) so it follows the user across devices.
 * A copy is kept in localStorage so the app (and the login page, before the profile is known) starts in the
 * right language without flashing English first.
 */
const STORAGE_KEY = 'fdmm.language'
const AUTOMATIC = 'auto'

export function browserLanguage(languages: readonly string[] = navigator.languages ?? [navigator.language]): LanguageCode {
  for (const tag of languages) {
    const code = tag?.toLowerCase()
    if (!code) continue
    // Exact match first ("pt-BR"), then the base language ("es-MX" -> "es")
    const exact = SUPPORTED_LANGUAGES.find((l) => l.code.toLowerCase() === code)
    if (exact) return exact.code
    const base = code.split('-')[0]
    if (isSupportedLanguage(base)) return base
  }
  return DEFAULT_LANGUAGE
}

export function resolveLanguage(preference: string | null | undefined, languages?: readonly string[]): LanguageCode {
  return isSupportedLanguage(preference) ? preference : browserLanguage(languages)
}

export function readCachedPreference(): string | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    return value && value !== AUTOMATIC ? value : null
  } catch {
    return null
  }
}

function cachePreference(preference: string | null) {
  try {
    localStorage.setItem(STORAGE_KEY, preference ?? AUTOMATIC)
  } catch {
    // Storage unavailable (private mode): the server profile still has the preference
  }
}

/**
 * Activates the language for a preference (null = automatic) and remembers it in this browser.
 */
export async function applyLanguagePreference(preference: string | null): Promise<LanguageCode> {
  cachePreference(preference)
  return await setI18nLanguage(resolveLanguage(preference))
}

/**
 * Startup: language from this browser's cached preference, before the user profile is loaded.
 */
export async function initLanguage(): Promise<LanguageCode> {
  return await setI18nLanguage(resolveLanguage(readCachedPreference()))
}
