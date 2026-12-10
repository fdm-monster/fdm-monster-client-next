import { PrintQueueService } from '@/backend/print-queue.service'
import { useDialog } from '@/shared/dialog.composable'
import { DialogName } from '@/components/Generic/Dialogs/dialog.constants'
import type { FilamentMapDialogContext, FilamentMapDialogOutput } from '@/components/Generic/Dialogs/dialog.types'

/**
 * Submits a queued job to a printer. For printers where the tool head of every filament can be chosen
 * (Snapmaker U1) the filament map dialog is shown first.
 *
 * @returns false when the user cancelled the dialog
 * @throws when the printer cannot be asked for its filaments (nothing is submitted) or the submit fails
 */
export function useQueueSubmit() {
  const filamentMapDialog = useDialog<DialogName.FilamentMapDialog, FilamentMapDialogContext, FilamentMapDialogOutput | undefined>(
    DialogName.FilamentMapDialog
  )

  async function submitQueuedJob(
    jobId: number,
    printerId: number,
    fileName: string,
    printerName?: string
  ): Promise<boolean> {
    let mapping
    try {
      mapping = await PrintQueueService.getFilamentMapping(printerId, jobId)
    } catch (error: any) {
      // Never fall back to a plain submit: on a U1 that would start with the default tool heads.
      // The printer can be busy (bed leveling) or offline; the user can retry in a moment.
      const detail = error?.response?.data?.message || error?.message
      throw new Error(
        `Could not read the loaded filaments from the printer, nothing was sent. Try again in a moment.${ detail ? ` (${ detail })` : '' }`
      )
    }

    if (mapping?.supported) {
      const output = await filamentMapDialog.handleAsync({ jobId, printerId, fileName, printerName, mapping })
      if (!output) return false
      await PrintQueueService.submitToPrinter(jobId, printerId, output.filamentMap ?? undefined)
      return true
    }

    await PrintQueueService.submitToPrinter(jobId, printerId)
    return true
  }

  return { submitQueuedJob }
}
