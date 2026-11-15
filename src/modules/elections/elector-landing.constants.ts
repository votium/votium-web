export interface UpcomingElectionsSummary {
  upcomingElectionsCount: number
}

/**
 * Dato temporal: el endpoint de resumen de próximas elecciones aún no existe.
 * Sustituir este objeto por el resultado del servicio cuando esté disponible.
 * No derivar este valor del endpoint de elecciones activas.
 */
export const upcomingElectionsSummary: UpcomingElectionsSummary = {
  upcomingElectionsCount: 2,
}
