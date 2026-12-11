import { describe, expect, it } from 'vitest'
import { transformToPlateView } from '@/queries/global-queue.query'
import type { GlobalQueueResponse } from '@/backend/print-queue.service'

const item = (
  jobId: number,
  fileName: string,
  printerId: number,
  filamentColors?: string[] | null,
  estimatedTimeSeconds?: number,
  filamentGrams?: number
) => ({
  jobId,
  fileName,
  printerId,
  printerName: `Printer ${ printerId }`,
  queuePosition: 0,
  status: 'QUEUED',
  createdAt: new Date(),
  filamentColors,
  filamentType: filamentColors?.length ? 'PLA;PLA;PETG' : null,
  fileStorageId: filamentColors?.length ? 'file-a' : null,
  thumbnails: filamentColors?.length ? [{ index: 0, width: 16, height: 16, format: 'png', size: 10 }] : [],
  estimatedTimeSeconds,
  filamentGrams
})

describe('transformToPlateView', () => {
  it('groups jobs by file name and keeps the filament colors', () => {
    const response: GlobalQueueResponse = {
      items: [
        item(1, 'a.gcode', 1, null, undefined, 0),
        item(2, 'a.gcode', 2, ['#FF0000', '#00FF00'], 4320, 18.89),
        item(3, 'b.gcode', 1)
      ],
      page: 1,
      pageSize: 50,
      totalCount: 3,
      totalPages: 1
    }

    const view = transformToPlateView(response)

    expect(view.totalPlates).toBe(2)
    expect(view.plates[0]).toMatchObject({
      fileName: 'a.gcode',
      totalQueued: 2,
      filamentColors: ['#FF0000', '#00FF00'],
      filamentTypes: ['PLA', 'PETG'],
      fileStorageId: 'file-a',
      estimatedTimeSeconds: 4320,
      filamentGrams: 18.89
    })
    expect(view.plates[1]).toMatchObject({ fileName: 'b.gcode', totalQueued: 1, filamentColors: [], filamentTypes: [] })
    expect(view.plates[0].thumbnails).toHaveLength(1)
    expect(view.plates[1].fileStorageId).toBeNull()
    expect(view.plates[1].estimatedTimeSeconds).toBeUndefined()
    expect(view.plates[1].filamentGrams).toBeUndefined()
  })
})
