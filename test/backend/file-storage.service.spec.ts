import { describe, expect, it, vi, beforeEach } from 'vitest'

const request = vi.fn()
vi.mock('@/shared/http-client', () => ({
  getHttpClient: vi.fn(async () => ({ request }))
}))

const downloadFileByBlob = vi.fn()
vi.mock('@/utils/download-file.util', () => ({
  downloadFileByBlob: (...args: unknown[]) => downloadFileByBlob(...args)
}))

import { FileStorageService } from '@/backend/file-storage.service'

describe('FileStorageService.downloadFile', () => {
  beforeEach(() => {
    request.mockReset()
    downloadFileByBlob.mockReset()
  })

  it('fetches the file as binary and saves it under its original name', async () => {
    const data = new ArrayBuffer(4)
    request.mockResolvedValue({ data })

    await FileStorageService.downloadFile('abc-123', 'Araña_钥匙扣.gcode')

    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        method: 'GET',
        url: '/api/v2/file-storage/abc-123/download',
        responseType: 'arraybuffer'
      })
    )
    expect(downloadFileByBlob).toHaveBeenCalledWith(data, 'Araña_钥匙扣.gcode')
  })

  it('does not save anything when the request fails', async () => {
    request.mockRejectedValue(new Error('404'))

    await expect(FileStorageService.downloadFile('missing', 'x.gcode')).rejects.toThrow('404')
    expect(downloadFileByBlob).not.toHaveBeenCalled()
  })
})
