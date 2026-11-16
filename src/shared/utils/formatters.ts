const dateFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

export function formatDate(date: Date): string {
  return dateFormatter.format(date)
}

const dateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** Fecha + hora en es-ES (p. ej. `29/08/2026, 15:00`). */
export function formatDateTime(date: Date): string {
  return dateTimeFormatter.format(date)
}

const longDateTimeFormatter = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'long',
  timeStyle: 'short',
})

/** Fecha larga + hora en es-ES (p. ej. `29 de agosto de 2026, 15:00`). */
export function formatLongDateTime(date: Date): string {
  return longDateTimeFormatter.format(date)
}
