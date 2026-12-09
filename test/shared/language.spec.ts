import { describe, expect, it } from 'vitest'
import { browserLanguage, resolveLanguage } from '@/shared/language'

describe('language', () => {
  it('picks the first supported browser language, matching regional variants to the base language', () => {
    expect(browserLanguage(['es-MX', 'en-US'])).toBe('es')
    expect(browserLanguage(['fr-FR', 'es'])).toBe('es')
    expect(browserLanguage(['en-GB'])).toBe('en')
  })

  it('falls back to English for unsupported browser languages', () => {
    expect(browserLanguage(['fr-FR', 'de'])).toBe('en')
    expect(browserLanguage([])).toBe('en')
  })

  it('uses the user preference when supported, otherwise the browser language', () => {
    expect(resolveLanguage('es', ['en-US'])).toBe('es')
    expect(resolveLanguage(null, ['es-SV'])).toBe('es')
    expect(resolveLanguage('xx', ['es-SV'])).toBe('es')
  })
})
