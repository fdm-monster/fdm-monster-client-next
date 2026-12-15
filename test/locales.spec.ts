import { describe, expect, it } from 'vitest'
import { SUPPORTED_LANGUAGES } from '@/plugins/i18n'
import en from '@/locales/en.json'

// Every locale must have exactly the keys of en.json (the source of truth) and keep its {placeholders}.
// Missing keys would silently fall back to English; extra keys are usually typos or removed texts.

const localeFiles = import.meta.glob<{ default: Record<string, unknown> }>('@/locales/*.json', { eager: true })

function flatten(value: unknown, prefix = ''): Record<string, string> {
  if (Array.isArray(value)) {
    return { [prefix]: `[array:${ value.length }]`, ...Object.assign({}, ...value.map((v, i) => flatten(v, `${ prefix }[${ i }]`))) }
  }
  if (value && typeof value === 'object') {
    return Object.assign({}, ...Object.entries(value).map(([k, v]) => flatten(v, prefix ? `${ prefix }.${ k }` : k)))
  }
  return { [prefix]: String(value) }
}

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort()

const english = flatten(en)

describe('locales', () => {
  it('has a translation file for every supported language', () => {
    for (const { code } of SUPPORTED_LANGUAGES) {
      expect(Object.keys(localeFiles)).toContainEqual(expect.stringMatching(new RegExp(`/${ code }\\.json$`)))
    }
  })

  for (const [file, module] of Object.entries(localeFiles)) {
    if (file.endsWith('/en.json')) continue

    describe(file.substring(file.lastIndexOf('/') + 1), () => {
      const translated = flatten(module.default)

      it('has the same keys as en.json', () => {
        expect(Object.keys(translated).sort()).toEqual(Object.keys(english).sort())
      })

      it('keeps the {placeholders} of en.json', () => {
        for (const [key, text] of Object.entries(english)) {
          if (translated[key] === undefined) continue
          expect(placeholders(translated[key]), key).toEqual(placeholders(text))
        }
      })

      it('has no empty texts', () => {
        expect(Object.entries(translated).filter(([, text]) => !text.trim())).toEqual([])
      })
    })
  }
})
