/**
 * plugins/i18n.ts
 *
 * UI translations with vue-i18n. English (src/locales/en.json) is the source of truth and is always bundled;
 * other languages are loaded on demand. Missing keys fall back to English, so a language can be partially
 * translated.
 *
 * Adding a language:
 * 1. Copy src/locales/en.json to src/locales/<code>.json and translate the values (keep the keys).
 * 2. Add it to SUPPORTED_LANGUAGES below with its own name.
 * Vuetify's built-in texts (tables, pagination, date pickers) are translated automatically.
 */
import { createI18n } from 'vue-i18n'
import { en as vuetifyEn } from 'vuetify/locale'
import en from '@/locales/en.json'

export const DEFAULT_LANGUAGE = 'en'

// Name of each language written in that language, so anyone can find their own
export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'es', name: 'Español' }
] as const

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code']

// Keys are checked by test/locales.spec.ts (every locale has exactly the keys of en.json)
const messages: Record<string, any> = {
  en: { ...en, $vuetify: vuetifyEn }
}

export const i18n = createI18n({
  legacy: false,
  locale: DEFAULT_LANGUAGE as string,
  fallbackLocale: DEFAULT_LANGUAGE,
  messages,
  // Partially translated languages fall back to English silently
  missingWarn: false,
  fallbackWarn: false
})

const localeFiles = import.meta.glob<{ default: Record<string, unknown> }>('../locales/*.json')

export function isSupportedLanguage(code: string | null | undefined): code is LanguageCode {
  return SUPPORTED_LANGUAGES.some((language) => language.code === code)
}

/**
 * Loads (once) and activates a language. Unknown codes activate English.
 */
export async function setI18nLanguage(code: string): Promise<LanguageCode> {
  const language: LanguageCode = isSupportedLanguage(code) ? code : DEFAULT_LANGUAGE

  if (!i18n.global.availableLocales.includes(language)) {
    const loadMessages = localeFiles[`../locales/${ language }.json`]
    const [loaded, vuetifyLocales] = await Promise.all([loadMessages(), import('vuetify/locale')])
    const vuetifyMessages = (vuetifyLocales as Record<string, unknown>)[language] ?? vuetifyEn
    i18n.global.setLocaleMessage(language, { ...loaded.default, $vuetify: vuetifyMessages })
  }

  i18n.global.locale.value = language
  document.documentElement.setAttribute('lang', language)
  return language
}
