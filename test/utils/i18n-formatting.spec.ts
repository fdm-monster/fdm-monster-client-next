import { afterEach, describe, expect, it } from 'vitest'
import { i18n, setI18nLanguage } from '@/plugins/i18n'
import { formatDate, formatRelativeTime } from '@/utils/date-time.utils'
import { translatePrinterState } from '@/shared/printer-state.constants'
import { translateJobStatus } from '@/shared/job-status.i18n'

describe('texts follow the active language', () => {
  afterEach(async () => {
    await setI18nLanguage('en')
  })

  it('uses singular and plural forms', async () => {
    const { t } = i18n.global
    expect(t('octofarm.submit', 1)).toBe('Submit 1 printer')
    expect(t('octofarm.submit', 3)).toBe('Submit 3 printers')

    await setI18nLanguage('es')
    expect(t('octofarm.submit', 1)).toBe('Importar 1 impresora')
    expect(t('octofarm.submit', 0)).toBe('Importar 0 impresoras')
  })

  it('translates relative times and dates', async () => {
    const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000)
    expect(formatRelativeTime(tenMinutesAgo)).toBe('10m ago')

    await setI18nLanguage('es')
    expect(formatRelativeTime(tenMinutesAgo)).toBe('hace 10 min')
    // Day before month in Spanish
    expect(formatDate('2026-12-31T15:30:00')).toMatch(/^31\/12\/2026/)
  })

  it('translates printer states and job statuses only for display', async () => {
    await setI18nLanguage('es')
    expect(translatePrinterState('Printing')).toBe('Imprimiendo')
    expect(translateJobStatus('COMPLETED')).toBe('TERMINADO')
    // Texts reported by the printer itself are kept as-is
    expect(translatePrinterState('Offline after error: SerialException')).toBe('Offline after error: SerialException')
    expect(translateJobStatus('SOMETHING_NEW')).toBe('SOMETHING_NEW')
  })
})
