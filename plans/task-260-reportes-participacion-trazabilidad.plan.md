# Task 37 — Reportes de elección (Admin/Auditor): participación, participación por programa y trazabilidad

## Summary

El backend expone tres reportes nuevos por elección. Cada uno es un `GET` de solo lectura que
devuelve JSON y requiere rol `ADMINISTRATOR` o `AUDITOR`:

| Reporte | Endpoint | Disponible cuando |
|---|---|---|
| R2 Participación / abstención | `GET /api/v1/reports/elections/:electionId/participation` | Elección `CLOSED` o `PUBLISHED` |
| R3 Participación por programa | `GET /api/v1/reports/elections/:electionId/participation/programs` | Elección `CLOSED` o `PUBLISHED` |
| R8 Trazabilidad del ciclo de vida | `GET /api/v1/reports/elections/:electionId/lifecycle` | Cualquier estado |

El objetivo es una página **Reportes** dentro del detalle de la elección del portal administrativo,
con tres pestañas, una por reporte.

El reporte de **resultados** (R1) ya existe: es `GET /elections/:id/results`, que se muestra en
`ElectionResultsPage`. **No forma parte de esta tarea.**

> Requisito previo: el backend todavía no está en `develop`. El código está en
> `votium-api/src/modules/reporting/`. Hay que esperar el merge o levantar la API local con esa
> rama. Swagger muestra los contratos bajo el tag `reports`.

---

## Contratos de la API

Todas las fechas llegan en ISO-8601 (UTC). Los porcentajes son números de 0 a 100 con dos
decimales.

### R2 — `GET /reports/elections/:electionId/participation`

```json
{
  "election": { "id": "uuid", "name": "Consejo 2026", "electionCode": "EL-0001", "status": "CLOSED" },
  "enabled": 120,
  "voted": 90,
  "notVoted": 30,
  "participationRate": 75,
  "abstentionRate": 25
}
```

### R3 — `GET /reports/elections/:electionId/participation/programs`

`programs` llega ordenado por `participationRate` descendente y luego por `programCode`. Es una
lista vacía si el censo está vacío.

```json
{
  "election": { "id": "uuid", "name": "Consejo 2026", "electionCode": "EL-0001", "status": "CLOSED" },
  "programs": [
    { "programCode": "SIS", "enabled": 40, "voted": 36, "notVoted": 4, "participationRate": 90, "abstentionRate": 10 },
    { "programCode": "MED", "enabled": 80, "voted": 54, "notVoted": 26, "participationRate": 67.5, "abstentionRate": 32.5 }
  ]
}
```

### R8 — `GET /reports/elections/:electionId/lifecycle`

`transitions` llega en orden cronológico ascendente. Los hitos que aún no ocurrieron llegan en
`null`. `actor.type` es `"USER"`, con `id` y `name`, o `"SYSTEM"` para un cambio automático, que no
trae `id` ni `name`.

```json
{
  "election": {
    "id": "uuid", "name": "Consejo 2026", "electionCode": "EL-0001", "status": "CLOSED",
    "createdAt": "2026-11-01T14:00:00.000Z",
    "startedAt": "2026-11-20T13:00:00.000Z",
    "closedAt": "2026-11-20T23:00:00.000Z",
    "publishedAt": null,
    "canceledAt": null
  },
  "transitions": [
    { "fromStatus": "CREATED", "toStatus": "ACTIVE", "changedAt": "2026-11-20T13:00:00.000Z",
      "actor": { "type": "USER", "id": "uuid", "name": "Ana Pérez" } },
    { "fromStatus": "ACTIVE", "toStatus": "CLOSED", "changedAt": "2026-11-20T23:00:00.000Z",
      "actor": { "type": "SYSTEM" } }
  ]
}
```

### Errores

El cuerpo de error es el estándar de la API, con `error` como código y se normaliza a `ApiError`
mediante `normalizeError`.

| HTTP | `code` | Cuándo | Qué mostrar |
|---|---|---|---|
| 401 | — | Sin sesión | Lo maneja `auth401` |
| 403 | — | Rol sin permiso | Lo maneja el flujo existente |
| 404 | `ELECTION_NOT_FOUND` | La elección no existe | Página de no encontrado |
| 409 | `ELECTION_REPORT_NOT_AVAILABLE` | R2 o R3 con la elección sin finalizar | «Disponible cuando la elección finalice» |

---

## Affected Layers

Se crea un módulo nuevo, `src/modules/reports/`, con la misma estructura que `src/modules/dashboard/`.

| Capa / módulo | Archivo | Cambio |
|---|---|---|
| Config | `src/shared/config/constants.ts` | `API_ENDPOINTS.reports` con las 3 rutas; `ROUTES.protected.management.electionReports = '/management/elections/:id/reports'` |
| Types | `src/modules/reports/types/reports.dto.ts` | DTOs tal como llegan del backend (contratos de arriba) |
| Types | `src/modules/reports/types/reports.types.ts` | Modelos del front, con fechas como `Date \| null` y `status` como `ElectionStatusKey` |
| Mappers | `src/modules/reports/mappers/reports.mapper.ts` | DTO → modelo: parsea fechas y normaliza el estado con `electionMapper.toStatusKey` |
| Services | `src/modules/reports/services/reports.service.ts` | `getParticipationReport(id)`, `getParticipationByProgramReport(id)` y `getLifecycleReport(id)` con `apiClient` |
| Hooks | `src/modules/reports/hooks/*.ts` | `useParticipationReport(id, enabled)`, `useParticipationByProgramReport(id, enabled)` y `useLifecycleReport(id)` |
| Components | `src/modules/reports/components/` | `ElectionReportsView`, `ParticipationReport`, `ParticipationByProgramReport`, `LifecycleReport` y `ReportNotAvailable` |
| Constants | `src/modules/reports/reports.constants.ts` | Textos, etiquetas de pestañas y `FINISHED_STATUSES = ['CLOSED', 'PUBLISHED']` |
| Page | `src/pages/management/ElectionReportsPage.tsx` | Página que lee `:id`, carga la elección y renderiza `ElectionReportsView` |
| Routes | `src/routes/index.tsx` | `lazyImport` de la página y su ruta bajo management |
| Elections | `src/modules/elections/components/ElectionDetailActions.tsx` | Botón **Ver reportes**, visible para ADMINISTRATOR y AUDITOR en cualquier estado |

---

## Required Changes

1. **Constantes y rutas.** Agregar los endpoints y la ruta de la página. Registrar la página en
   `routes/index.tsx` con el mismo guard que `ElectionResultsPage`, que permite ADMINISTRATOR y
   AUDITOR.

2. **Tipos, mapper y service.** Seguir el patrón de `dashboard.service.ts`: `apiClient.get` →
   mapper → modelo. No hace falta `unwrap`, porque estos endpoints no envuelven la respuesta en
   `data`.

3. **Hooks.** Reutilizar el patrón de `useDashboardQuery`: estado de carga, `ApiError` normalizado y
   `reload`. Hay dos opciones:
   - Moverlo a `src/shared/hooks/` con un nombre genérico (`useAsyncQuery`) y actualizar los imports
     del dashboard.
   - Crear `useReportQuery` en el módulo.

   Se recomienda moverlo, para no duplicar el código. Los hooks de R2 y R3 reciben `enabled`: si la
   elección no está finalizada **no hacen la petición**, así se evita un 409 que ya se sabe que va a
   ocurrir.

4. **`ElectionReportsView`.** Encabezado con nombre, código y badge de estado, usando
   `electionStatusBadgeMeta`. Debajo, `Tabs` con tres pestañas:
   - **Participación (R2)**
   - **Por programa (R3)**
   - **Trazabilidad (R8)**

   Cuando la elección no está en `CLOSED` ni `PUBLISHED`, las pestañas R2 y R3 muestran
   `ReportNotAvailable` (un `EmptyState` o `Note` con el texto «Este reporte estará disponible
   cuando la elección finalice»). Si de todas formas llega un 409 con
   `ELECTION_REPORT_NOT_AVAILABLE`, por ejemplo porque el estado cambió, también se muestra
   `ReportNotAvailable`.

5. **`ParticipationReport` (R2).**
   - Tarjetas de métricas para habilitados, votaron, no votaron, participación % y abstención %.
     Se puede reutilizar el estilo de `ElectorMetricCard` o el de `DashboardSummary`.
   - Una barra o gráfico de dona de votaron frente a no votaron con Plotly, igual que
     `ElectionResultsChart`.
   - Si `enabled === 0`, mostrar `EmptyState` con el texto «La elección no tiene electores
     habilitados».

6. **`ParticipationByProgramReport` (R3).**
   - Tabla con `data-table` y las columnas programa, habilitados, votaron, no votaron, % de
     participación y % de abstención. El orden viene del backend, y el usuario puede reordenar en la
     tabla si `data-table` lo permite.
   - Opcionalmente, un gráfico de barras horizontales de participación por programa.
   - Si `programs` está vacío, mostrar `EmptyState`.

7. **`LifecycleReport` (R8).**
   - Bloque de hitos con cinco filas: Creada, Iniciada, Cerrada, Publicada y Cancelada. Cada fila
     muestra `formatDateTime(fecha)` o «—» cuando la fecha es `null`. No se muestran juntas
     Cancelada y Publicada si una es `null`.
   - Línea de tiempo con `Timeline`/`TimelineItem`, igual que `ElectionStatusHistory`. Cada ítem
     muestra el badge del estado anterior → el badge del estado nuevo, la fecha y el actor: el
     nombre del usuario, o «Sistema (automático)» cuando `actor.type === 'SYSTEM'`.
   - Diferencia con el `ElectionStatusHistory` existente: aquel solo trae el estado y la fecha
     desde el detalle de la elección, y R8 agrega el estado de origen y el actor. **No se reemplaza**
     el historial del detalle.

8. **Acceso desde el detalle.** En `ElectionDetailActions`, agregar **Ver reportes** con
   `routeTo(ROUTES.protected.management.electionReports, { id })`. Ojo: hoy el componente hace
   `return null` cuando `!canManage && !showResults`. Hay que ajustar esa condición para que el
   AUDITOR vea el botón en cualquier estado.

---

## Testing Plan

Usar el mismo framework de pruebas que ya tiene el repo.

- **Mapper:** fechas `null` y no `null`, estado desconocido con su fallback, y actor `USER` frente a
  `SYSTEM`.
- **Hooks:** con `enabled = false` no se llama al service; un 409 se expone como error con
  `code === 'ELECTION_REPORT_NOT_AVAILABLE'`.
- **Componentes:**
  - `ElectionReportsView` muestra `ReportNotAvailable` en R2/R3 para `ACTIVE` y los datos para
    `CLOSED`/`PUBLISHED`. R8 se muestra en `ACTIVE`.
  - R2 con `enabled = 0` muestra el estado vacío.
  - R3 con lista vacía muestra el estado vacío.
  - R8 muestra «Sistema (automático)» y «—» en los hitos nulos.
- **`ElectionDetailActions`:** el AUDITOR ve **Ver reportes** en un estado no publicado.
- **Manual (local con la API):**
  - Una elección `ACTIVE`: R2/R3 bloqueados y R8 visible.
  - Una elección `CLOSED`: todo visible.
  - Un UUID inexistente: página de 404.
  - Sesión de elector: no puede entrar a la ruta.

---

## Risks

- **Rama del backend:** si se prueba contra una API sin el módulo `reporting`, los endpoints
  responden 404.
- **Elección `CANCELLED`:** no cuenta como finalizada, así que R2 y R3 no están disponibles. Es una
  decisión de producto; si cambia, solo hay que tocar `FINISHED_STATUSES` en el front y el backend.
- **`programCode`:** llega como código, por ejemplo `SIS`. Si existe un catálogo de nombres de
  programa en el front, mapearlo; si no, mostrar el código.
- **Secreto del voto:** ningún reporte indica por quién votó cada elector. No hay que intentar cruzar
  estos datos con el censo para inferirlo.
