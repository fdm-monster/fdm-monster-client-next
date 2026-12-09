import { BaseService } from '@/backend/base.service'

export interface ThumbnailInfo {
  index: number
  width: number
  height: number
  format: string
  size: number
}

export interface FileMetadata {
  fileStorageId: string
  fileName: string
  fileFormat: string
  fileSize: number
  fileHash: string
  createdAt: Date
  thumbnails: ThumbnailInfo[]
  metadata?: {
    gcodePrintTimeSeconds?: number
    filamentUsedGrams?: number
    nozzleDiameterMm?: number
    layerHeight?: number
    totalLayers?: number
    // Virtual folder ("Navidad", "Figuras/Anime"); missing = root
    _path?: string
    [key: string]: any
  }
}

export interface FilesListResponse {
  files: FileMetadata[]
  totalCount: number
}

export interface VirtualDirectory {
  markerId: string
  path: string
  createdAt: string
}

// Server limit for PATCH /file-storage/batch
const BATCH_UPDATE_LIMIT = 100

export class FileStorageService extends BaseService {
  static async listVirtualDirectories(): Promise<{ directories: VirtualDirectory[]; count: number }> {
    return this.get('/api/v2/file-storage/virtual-directories')
  }

  static async createVirtualDirectory(path: string): Promise<{ markerId: string; path: string }> {
    return this.post('/api/v2/file-storage/virtual-directories', { path })
  }

  static async deleteVirtualDirectory(markerId: string): Promise<void> {
    return this.delete(`/api/v2/file-storage/virtual-directories/${ markerId }`)
  }

  static async renameVirtualDirectory(from: string, to: string): Promise<{ movedFiles: number }> {
    return this.post('/api/v2/file-storage/virtual-directories/rename', { from, to })
  }

  /**
   * Move files to a virtual folder ("" = root). Sent in chunks of the server batch limit.
   */
  static async moveFiles(fileStorageIds: string[], path: string): Promise<{ successCount: number; failedCount: number }> {
    let successCount = 0
    let failedCount = 0
    for (let i = 0; i < fileStorageIds.length; i += BATCH_UPDATE_LIMIT) {
      const updates = fileStorageIds.slice(i, i + BATCH_UPDATE_LIMIT).map((fileStorageId) => ({ fileStorageId, path }))
      const result = await this.patch<{ successCount: number; failedCount: number }>(
        '/api/v2/file-storage/batch',
        { updates }
      )
      successCount += result.successCount
      failedCount += result.failedCount
    }
    return { successCount, failedCount }
  }

  static async listFiles(): Promise<FilesListResponse> {
    return this.get<FilesListResponse>('/api/v2/file-storage')
  }

  static async getFileMetadata(fileStorageId: string): Promise<FileMetadata> {
    const path = `/api/v2/file-storage/${ fileStorageId }`
    return this.get<FileMetadata>(path)
  }

  static async deleteFile(fileStorageId: string): Promise<void> {
    const path = `/api/v2/file-storage/${ fileStorageId }`
    return this.delete(path)
  }

  static async analyzeFile(fileStorageId: string): Promise<{
    message: string
    fileStorageId: string
    metadata: any
    thumbnailCount: number
  }> {
    const path = `/api/v2/file-storage/${ fileStorageId }/analyze`
    return this.post(path, {})
  }

  static async uploadFile(file: File): Promise<any> {
    const formData = new FormData()
    formData.append('file', file)

    const path = '/api/v2/file-storage/upload'
    const response = await this.postUpload(path, formData, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    })
    return response.data
  }

  static async getThumbnailBase64(fileStorageId: string, index: number = 0): Promise<string> {
    const path = `/api/v2/file-storage/${fileStorageId}/thumbnail/${index}`
    const response = await this.get<{ thumbnailBase64: string }>(path)
    return response.thumbnailBase64
  }
}
