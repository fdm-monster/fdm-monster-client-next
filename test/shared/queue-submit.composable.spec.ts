import { beforeEach, describe, expect, it, vi } from 'vitest'

const getFilamentMapping = vi.fn()
const submitToPrinter = vi.fn()
const handleAsync = vi.fn()

vi.mock('@/backend/print-queue.service', () => ({
  PrintQueueService: { getFilamentMapping, submitToPrinter }
}))
vi.mock('@/shared/dialog.composable', () => ({
  useDialog: () => ({ handleAsync })
}))

const { useQueueSubmit } = await import('@/shared/queue-submit.composable')

const u1Mapping = {
  supported: true,
  machineType: 'Snapmaker U1',
  loaded: [],
  required: [{ tool: 2, color: '#FF0008', type: 'PLA', grams: 1.16 }],
  suggested: [{ tool: 2, head: 2 }]
}

describe('useQueueSubmit', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    submitToPrinter.mockResolvedValue({})
  })

  it('submits directly to printers without filament mapping', async () => {
    getFilamentMapping.mockResolvedValue({ supported: false })

    const submitted = await useQueueSubmit().submitQueuedJob(5, 1, 'a.gcode')

    expect(submitted).toBe(true)
    expect(handleAsync).not.toHaveBeenCalled()
    expect(submitToPrinter).toHaveBeenCalledWith(5, 1)
  })

  it('asks for the tool heads on a U1 and submits the chosen map', async () => {
    getFilamentMapping.mockResolvedValue(u1Mapping)
    const filamentMap = { mapTable: [[2, 3]], bedLevel: true, flowCalibrate: true, timelapse: false }
    handleAsync.mockResolvedValue({ filamentMap })

    const submitted = await useQueueSubmit().submitQueuedJob(5, 6, 'aranna.gcode', 'Lihua')

    expect(submitted).toBe(true)
    expect(handleAsync).toHaveBeenCalledWith({
      jobId: 5,
      printerId: 6,
      fileName: 'aranna.gcode',
      printerName: 'Lihua',
      mapping: u1Mapping
    })
    expect(submitToPrinter).toHaveBeenCalledWith(5, 6, filamentMap)
  })

  it('does not submit when the dialog is cancelled', async () => {
    getFilamentMapping.mockResolvedValue(u1Mapping)
    handleAsync.mockResolvedValue(undefined)

    expect(await useQueueSubmit().submitQueuedJob(5, 6, 'aranna.gcode')).toBe(false)
    expect(submitToPrinter).not.toHaveBeenCalled()
  })

  it('does not submit when the mapping cannot be read', async () => {
    getFilamentMapping.mockRejectedValue({ response: { data: { message: 'timeout of 10000ms exceeded' } } })

    await expect(useQueueSubmit().submitQueuedJob(5, 6, 'aranna.gcode')).rejects.toThrow(
      /nothing was sent.*timeout of 10000ms exceeded/
    )
    expect(submitToPrinter).not.toHaveBeenCalled()
  })
})
