import writeExcelFile from 'write-excel-file/browser'
import {
  LOG_EXPORT_PAGE_SIZE,
  LOG_EXPORT_SHEET_NAME,
} from '@/shared/config/constants'
import { triggerBrowserDownload } from '@/shared/utils/download'
import { logExportMapper } from '../mappers'
import type { LogEntry, LogFilters } from '../types'
import { getLogs } from './log.service'

export interface LogExportResult {
  count: number
  fileName: string
}

export async function fetchLogsForExport(
  filters: LogFilters,
): Promise<LogEntry[]> {
  const first = await getLogs(filters, 1, LOG_EXPORT_PAGE_SIZE)
  if (first.logs.length === 0) return []

  const collected: LogEntry[] = [...first.logs]
  // Sequential on purpose: keeps load on the API predictable and any failure
  // aborts the whole export (no partial file).
  for (let page = 2; page <= first.totalPages; page += 1) {
    const result = await getLogs(filters, page, LOG_EXPORT_PAGE_SIZE)
    if (result.logs.length === 0) break
    collected.push(...result.logs)
  }

  const unique = new Map<string, LogEntry>()
  for (const log of collected) {
    if (!unique.has(log.id)) unique.set(log.id, log)
  }
  return [...unique.values()].sort(
    (a, b) => b.timestamp.getTime() - a.timestamp.getTime(),
  )
}

export async function exportLogsToExcel(
  logs: LogEntry[],
  now: Date = new Date(),
): Promise<LogExportResult> {
  const blob = await writeExcelFile(logExportMapper.toSheetData(logs), {
    sheet: LOG_EXPORT_SHEET_NAME,
    columns: logExportMapper.columnWidths,
    stickyRowsCount: 1,
  }).toBlob()
  const fileName = logExportMapper.buildFileName(now)
  triggerBrowserDownload(blob, fileName)
  return { count: logs.length, fileName }
}
