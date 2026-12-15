/**
 * Helpers for the virtual folders of the file storage. A folder is a path like "Navidad" or
 * "Figuras/Anime"; "" is the root. Files keep their folder in `metadata._path`.
 */

export const ROOT_FOLDER = ''

export interface FolderEntry {
  path: string
  name: string
  // Files in this folder and all its sub-folders
  fileCount: number
}

export function folderOf(file: { metadata?: { _path?: string } | null }): string {
  return file.metadata?._path || ROOT_FOLDER
}

/** True when `path` is `folder` itself or inside it. Every path is inside the root. */
export function isInFolder(path: string, folder: string): boolean {
  if (folder === ROOT_FOLDER) return true
  return path === folder || path.startsWith(folder + '/')
}

export function parentFolder(path: string): string {
  const index = path.lastIndexOf('/')
  return index === -1 ? ROOT_FOLDER : path.substring(0, index)
}

export function folderName(path: string): string {
  return path.substring(path.lastIndexOf('/') + 1)
}

export function joinFolder(parent: string, name: string): string {
  const clean = name.trim().replace(/^\/+|\/+$/g, '')
  return parent ? `${ parent }/${ clean }` : clean
}

/** Every folder path known from files and folder markers, including parent folders, sorted. */
export function allFolderPaths(filePaths: string[], directoryPaths: string[]): string[] {
  const paths = new Set<string>()
  for (const path of [...filePaths, ...directoryPaths]) {
    if (!path) continue
    const parts = path.split('/')
    for (let i = 1; i <= parts.length; i++) {
      paths.add(parts.slice(0, i).join('/'))
    }
  }
  return [...paths].sort((a, b) => a.localeCompare(b))
}

/** Direct sub-folders of `folder`, with the number of files they contain (recursively). */
export function childFolders(folder: string, folderPaths: string[], filePaths: string[]): FolderEntry[] {
  return folderPaths
    .filter((path) => path !== folder && isInFolder(path, folder) && parentFolder(path) === folder)
    .map((path) => ({
      path,
      name: folderName(path),
      fileCount: filePaths.filter((filePath) => isInFolder(filePath, path)).length
    }))
}

/** Breadcrumb trail from the root to `folder`. */
export function folderBreadcrumbs(folder: string): Array<{ path: string; name: string }> {
  const crumbs = [{ path: ROOT_FOLDER, name: 'All files' }]
  if (!folder) return crumbs
  const parts = folder.split('/')
  for (let i = 1; i <= parts.length; i++) {
    crumbs.push({ path: parts.slice(0, i).join('/'), name: parts[i - 1] })
  }
  return crumbs
}

const INVALID_FOLDER_NAME = /[^\p{L}\p{N}_\-.() ]/u

/** Validation message for a single folder name (no "/"), or null when valid. Mirrors the server rules. */
export function validateFolderName(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Folder name cannot be empty'
  if (trimmed === '.' || trimmed === '..' || trimmed.includes('..')) return 'Folder name cannot contain ".."'
  if (INVALID_FOLDER_NAME.test(trimmed)) return 'Use letters, numbers, spaces and - _ . ( )'
  return null
}
