import { formatDateTime } from '@/shared/utils/formatters'

/** `YYYY-MM-DD` + `HH:mm[:ss]` → fecha local, sin desfase horario. */
export function parseElectionDateTime(date: string, time: string): Date | null {
  const value = new Date(`${date}T${time}`)
  return Number.isNaN(value.getTime()) ? null : value
}

export function formatElectionDateTime(date: string, time: string): string {
  const value = parseElectionDateTime(date, time)
  return value ? formatDateTime(value) : 'Fecha no disponible'
}
