import { describe, expect, it } from 'vitest'
import {
  allFolderPaths,
  childFolders,
  folderBreadcrumbs,
  folderOf,
  isInFolder,
  joinFolder,
  parentFolder,
  validateFolderName
} from '@/utils/virtual-folders.util'

describe('virtual folders util', () => {
  it('reads the folder of a file (root when missing)', () => {
    expect(folderOf({ metadata: { _path: 'Navidad' } })).toBe('Navidad')
    expect(folderOf({ metadata: {} })).toBe('')
    expect(folderOf({})).toBe('')
  })

  it('checks folder membership without prefix false positives', () => {
    expect(isInFolder('Navidad/Arboles', 'Navidad')).toBe(true)
    expect(isInFolder('Navidad', 'Navidad')).toBe(true)
    expect(isInFolder('NavidadVieja', 'Navidad')).toBe(false)
    expect(isInFolder('cualquiera', '')).toBe(true)
  })

  it('builds parents, names and joined paths', () => {
    expect(parentFolder('Figuras/Anime')).toBe('Figuras')
    expect(parentFolder('Figuras')).toBe('')
    expect(joinFolder('Figuras', ' Anime ')).toBe('Figuras/Anime')
    expect(joinFolder('', 'Llaveros')).toBe('Llaveros')
  })

  it('lists all folders including parents only known from nested paths', () => {
    expect(allFolderPaths(['Figuras/Anime', '', 'Navidad'], ['Bases'])).toEqual([
      'Bases',
      'Figuras',
      'Figuras/Anime',
      'Navidad'
    ])
  })

  it('lists direct sub-folders with recursive file counts', () => {
    const filePaths = ['Figuras', 'Figuras/Anime', 'Figuras/Anime', 'Navidad', '']
    const folders = allFolderPaths(filePaths, ['Vacía'])
    expect(childFolders('', folders, filePaths)).toEqual([
      { path: 'Figuras', name: 'Figuras', fileCount: 3 },
      { path: 'Navidad', name: 'Navidad', fileCount: 1 },
      { path: 'Vacía', name: 'Vacía', fileCount: 0 }
    ])
    expect(childFolders('Figuras', folders, filePaths)).toEqual([
      { path: 'Figuras/Anime', name: 'Anime', fileCount: 2 }
    ])
  })

  it('builds breadcrumbs from the root', () => {
    expect(folderBreadcrumbs('Figuras/Anime').map((c) => c.path)).toEqual(['', 'Figuras', 'Figuras/Anime'])
    expect(folderBreadcrumbs('')).toHaveLength(1)
  })

  it('validates folder names like the server', () => {
    expect(validateFolderName('Año Nuevo (2027)')).toBeNull()
    expect(validateFolderName('  ')).not.toBeNull()
    expect(validateFolderName('a/b')).not.toBeNull()
    expect(validateFolderName('..')).not.toBeNull()
    expect(validateFolderName('emoji🎄')).not.toBeNull()
  })
})
