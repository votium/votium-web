const countFormatter = new Intl.NumberFormat('es-ES')

const rateFormatter = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

export function formatCount(value: number): string {
  return countFormatter.format(value)
}

/** Porcentaje 0–100 con hasta dos decimales (p. ej. `67,5 %`). */
export function formatRate(value: number): string {
  return `${rateFormatter.format(value)} %`
}
