import { describe, expect, it } from 'vitest'
import { uniqueFilamentTypes } from '@/utils/filament.util'

describe('uniqueFilamentTypes', () => {
  it('returns the distinct types in order', () => {
    expect(uniqueFilamentTypes('PLA;PLA;PETG;PLA')).toEqual(['PLA', 'PETG'])
    expect(uniqueFilamentTypes('PETG')).toEqual(['PETG'])
    expect(uniqueFilamentTypes(' PLA , ABS ')).toEqual(['PLA', 'ABS'])
  })

  it('handles missing values', () => {
    expect(uniqueFilamentTypes(null)).toEqual([])
    expect(uniqueFilamentTypes(undefined)).toEqual([])
    expect(uniqueFilamentTypes(';;')).toEqual([])
  })
})
