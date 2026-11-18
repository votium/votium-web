import { useCallback, useEffect, useRef } from 'react'
import { notify } from '@/shared/components/ui'
import { useAsyncAction } from '@/shared/hooks/useAsyncAction'
import { exportLogsToExcel, fetchLogsForExport } from '../services'
import type { LogExportResult } from '../services'
import type { LogFilters } from '../types'

interface UseLogExportOptions {
  filters: LogFilters
  total: number
}

function notifyEmpty(): void {
  notify.warning(
    'No hay registros para exportar',
    'Ajusta los filtros o espera a que exista actividad.',
  )
}

export function useLogExport({ filters, total }: UseLogExportOptions) {
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const action = useCallback(
    async (snapshot: LogFilters): Promise<LogExportResult | null> => {
      const logs = await fetchLogsForExport(snapshot)
      if (logs.length === 0) return null
      return exportLogsToExcel(logs)
    },
    [],
  )

  const { run, isLoading } = useAsyncAction(action, {
    onSuccess: (result) => {
      if (!mountedRef.current) return
      if (!result) {
        notifyEmpty()
        return
      }
      notify.success(
        'Exportación lista',
        `${result.count} registros descargados en ${result.fileName}.`,
      )
    },
    onError: (error) => {
      if (!mountedRef.current || error.causedByCancel) return
      if (error.isForbidden) {
        notify.error('No tienes permisos para exportar registros')
        return
      }
      notify.error('No se pudo exportar', error.message)
    },
  })

  const exportLogs = useCallback(async (): Promise<void> => {
    if (total === 0) {
      notifyEmpty()
      return
    }
    // Snapshot of the filters at click time.
    await run({ ...filters })
  }, [filters, run, total])

  return { exportLogs, isExporting: isLoading }
}
