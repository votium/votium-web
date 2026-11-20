import { formatDateTime } from '@/shared/utils/formatters'

const pad = (value: number) => String(value).padStart(2, '0')

/** `HH:mm` o `HH:mm:ss` → `HH:mm:ss`. */
function normalizeTime(time: string): string {
  const [hours, minutes, seconds = '00'] = time.split(':')
  if (!hours || !minutes) return time
  return `${hours}:${minutes}:${seconds}`
}

/**
 * `YYYY-MM-DD` + `HH:mm[:ss]` del backend (guardados en UTC) → `Date`.
 * Única fuente de verdad para interpretar fechas de elecciones del API.
 */
export function parseElectionDateTime(date: string, time: string): Date | null {
  if (!date || !time) return null
  const value = new Date(`${date}T${normalizeTime(time)}Z`)
  return Number.isNaN(value.getTime()) ? null : value
}

/**
 * Fecha/hora UTC del backend → componentes en hora local para el formulario
 * (`YYYY-MM-DD`, `HH:mm`). Inverso de `toUtcDateTime` del mapper.
 */
export function toLocalDateTimeParts(
  date: string,
  time: string,
): { date: string; time: string } {
  const value = parseElectionDateTime(date, time)
  if (!value) return { date, time: time.slice(0, 5) }
  return {
    date: `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`,
    time: `${pad(value.getHours())}:${pad(value.getMinutes())}`,
  }
}

export function formatElectionDateTime(date: string, time: string): string {
  const value = parseElectionDateTime(date, time)
  return value ? formatDateTime(value) : 'Fecha no disponible'
}
