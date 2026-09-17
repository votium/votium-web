import { parse as parseCsv } from 'papaparse'
import {
  ELECTOR_CSV_MAX_SIZE_BYTES,
  ELECTOR_CSV_REQUIRED_COLUMNS,
} from '@/shared/config/constants'

export interface CsvValidation {
  valid: boolean
  missingColumns: string[]
}

function normalizeHeader(value: string): string {
  return value.trim().toLowerCase()
}

export function validateCsvSize(file: File): boolean {
  return file.size > 0 && file.size <= ELECTOR_CSV_MAX_SIZE_BYTES
}

export function validateCsvStructure(file: File): Promise<CsvValidation> {
  return new Promise((resolve, reject) => {
    parseCsv<Record<string, string>>(file, {
      header: true,
      preview: 1,
      skipEmptyLines: 'greedy',
      transformHeader: normalizeHeader,
      complete: (results) => {
        const fields = (results.meta.fields ?? []).map(normalizeHeader)
        const present = new Set(fields)
        const missingColumns = ELECTOR_CSV_REQUIRED_COLUMNS.filter(
          (column) => !present.has(column),
        )
        resolve({ valid: missingColumns.length === 0, missingColumns })
      },
      error: (error) => reject(error),
    })
  })
}
