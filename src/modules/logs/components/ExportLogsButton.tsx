import { Download } from 'lucide-react'
import { Button } from '@/shared/components/ui'
import { useLogExport } from '../hooks'
import type { LogFilters } from '../types'

interface ExportLogsButtonProps {
  filters: LogFilters
  total: number
  disabled?: boolean
}

export function ExportLogsButton({
  filters,
  total,
  disabled = false,
}: ExportLogsButtonProps) {
  const { exportLogs, isExporting } = useLogExport({ filters, total })

  return (
    <Button
      size="sm"
      variant="secondary"
      icon={<Download className="h-4 w-4" />}
      isLoading={isExporting}
      loadingText="Exportando…"
      disabled={disabled || isExporting}
      aria-label="Exportar registros a Excel"
      onClick={() => void exportLogs()}
    >
      Exportar a Excel
    </Button>
  )
}

export type { ExportLogsButtonProps }
