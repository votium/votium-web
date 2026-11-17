import type { CellObject, SheetData } from 'write-excel-file/browser'
import { ACTIVITY_ACTION_LABELS } from '@/shared/config/activity-labels'
import {
  EXCEL_CELL_MAX_LENGTH,
  LOG_EXPORT_FILE_PREFIX,
} from '@/shared/config/constants'
import { formatDateTime } from '@/shared/utils/formatters'
import type { LogEntry } from '../types'

const TRUNCATION_SUFFIX = '…[truncado]'

const HEADERS = [
  'ID',
  'Fecha y hora',
  'Timestamp (ISO)',
  'Acción',
  'Código de acción',
  'ID de usuario',
  'Motivo',
  'Detalles',
] as const

function pad(value: number): string {
  return value.toString().padStart(2, '0')
}

function truncate(value: string): string {
  if (value.length <= EXCEL_CELL_MAX_LENGTH) return value
  return (
    value.slice(0, EXCEL_CELL_MAX_LENGTH - TRUNCATION_SUFFIX.length) +
    TRUNCATION_SUFFIX
  )
}

// Every data cell is written as a String so Excel never interprets UUIDs,
// JSON or values starting with =, +, - or @ as numbers or formulas.
function textCell(value: string | null | undefined): CellObject {
  return { type: String, value: truncate(value ?? '') }
}

function toRow(log: LogEntry): CellObject[] {
  return [
    textCell(log.id),
    textCell(formatDateTime(log.timestamp)),
    textCell(log.timestamp.toISOString()),
    textCell(ACTIVITY_ACTION_LABELS[log.action] ?? log.action),
    textCell(log.action),
    textCell(log.userId),
    textCell(log.reason),
    textCell(log.details),
  ]
}

export const logExportMapper = {
  buildFileName(now: Date = new Date()): string {
    const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    const time = `${pad(now.getHours())}-${pad(now.getMinutes())}-${pad(now.getSeconds())}`
    return `${LOG_EXPORT_FILE_PREFIX}_${date}_${time}.xlsx`
  },

  toSheetData(logs: LogEntry[]): SheetData {
    const header: CellObject[] = HEADERS.map((value) => ({
      value,
      fontWeight: 'bold',
    }))
    return [header, ...logs.map(toRow)]
  },

  columnWidths: [38, 20, 24, 30, 30, 38, 32, 60].map((width) => ({ width })),
}
