# Tarea 129 — Consulta de logs del sistema

> Branch: `feat/ts-129-consulta-logs-sistema`
> Alcance: vista de solo consulta para administradores y auditores. Sin edición ni eliminación de logs.

---

## 1. Objetivo

Sustituir el placeholder de `LogsPage` por un listado paginado de logs que consuma `GET /api/v1/logs`, con filtros por rango de fechas y usuario, estados de carga/vacío/error/reintento y un modal de detalle que use el registro ya cargado, sin peticiones adicionales.

## 2. Contexto y decisiones

| Tema                 | Decisión                                                                                                                                                                                                                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ruta                 | `ROUTES.protected.management.logs` (`/management/logs`) ya existe en `src/shared/config/constants.ts:32` y está registrada en `src/routes/index.tsx:300`. No se crean rutas nuevas.                                                                                                                |
| Página actual        | `src/pages/management/LogsPage.tsx` solo renderiza `PagePlaceholder`; se reemplaza por composición real con un único `h1` y `usePage`.                                                                                                                                                             |
| Autorización         | `ManagementLayout` ya envuelve todas las rutas de gestión con `AuthGuard allowedRoles={[ADMINISTRATOR, AUDITOR]}` (`src/shared/components/layouts/ManagementLayout.tsx:28-31`). No se añaden permisos ni guards nuevos. El ítem «Registros» ya está en `management-nav.ts:37-41` para ambos roles. |
| Navegación existente | El enlace «Ver todos los registros» del dashboard ya apunta a esta ruta. No requiere cambios.                                                                                                                                                                                                      |
| Estado de servidor   | El proyecto no usa TanStack Query en la implementación real: hooks manuales con `useEffect`, estado local, `useSearchParams`, `normalizeError` y guardia `active` (patrón `useElectors` / `useElectorElectionHistory`).                                                                            |
| Tabla                | Reutilizar `DataTable` (`src/shared/components/ui/data-table.tsx`), que ya ofrece skeleton, error con reintento, `EmptyState`, filtros `search`/`select`/`date`, paginación con `totalPages`, resumen de resultados y vista móvil.                                                                 |
| Paginación           | `page` y `limit` en la URL; valores `1..n` y `[10, 25, 50, 100]`. `total` y `totalPages` salen de `meta` del backend.                                                                                                                                                                              |
| Filtros              | `startDate` y `endDate` con `DataTableFilter.type = 'date'` (`YYYY-MM-DD`); `userId` como búsqueda exacta de UUID. No se implementan filtros de acción/entidad porque el contrato no los expone.                                                                                                   |
| Detalle              | Modal reutilizable `Modal` con el objeto seleccionado del listado. Sin `GET /api/v1/logs/{id}` ni petición adicional.                                                                                                                                                                              |
| Acciones de fila     | Solo «Ver detalle». Sin modificar/eliminar. `DataTable` no soporta fila clicable, por lo que se usa una columna de acción accesible.                                                                                                                                                               |
| Fechas               | `formatDateTime` (`src/shared/utils/formatters.ts:20`) en tabla y modal.                                                                                                                                                                                                                           |
| JSON                 | `details` se presenta como texto seguro, nunca con `dangerouslySetInnerHTML`; se intenta formatear si es JSON válido y se muestra el valor crudo si no lo es.                                                                                                                                      |
| Dependencias         | Ninguna nueva.                                                                                                                                                                                                                                                                                     |

## 3. Contrato del endpoint

```
GET /api/v1/logs
```

Query params:

| Param       | Uso                                   |
| ----------- | ------------------------------------- |
| `page`      | Página 1-based.                       |
| `limit`     | Tamaño de página (`10/25/50/100`).    |
| `userId`    | UUID del usuario asociado, opcional.  |
| `startDate` | Fecha inicial `YYYY-MM-DD`, opcional. |
| `endDate`   | Fecha final `YYYY-MM-DD`, opcional.   |

Respuesta esperada:

```jsonc
{
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "action": "USER_CREATED",
      "reason": "Appeal accepted",
      "details": "{\"userId\":\"uuid\"}",
      "timestamp": "2026-11-10T15:00:00.000Z",
    },
  ],
  "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 },
}
```

Integración:

- Añadir `API_ENDPOINTS.logs = { root: '/api/v1/logs' }` en `src/shared/config/constants.ts`.
- Construir params omitiendo cadenas vacías tras `trim()` (patrón `toQueryParams` de `elector.service.ts`).
- Mapear la respuesta a un resultado de dominio `{ logs, total, totalPages }`, como `electorMapper.toListResult`.
- Errores: `normalizeError`; `401` lo gestiona el interceptor global; `403` se muestra con el mensaje de permisos existente.

## 4. Cambios críticos

1. **Nuevo módulo `src/modules/logs/`** con la estructura habitual: `types/`, `mappers/`, `services/`, `hooks/`, `components/` e `index.ts`. Sin `schemas/` (no hay formularios).
2. **Contrato y modelo**: DTO con fechas string y modelo de dominio con `timestamp: Date`; `reason` y `details` opcionales/nullables.
3. **Servicio `getLogs(filters, page, limit)`** con `apiClient.get` y mapper.
4. **Hook `useLogs`** con filtros debounced (300 ms), `page`/`limit` en URL, reinicio de página al filtrar, `reload`, `hasActiveFilters`, `clearFilters` y corrección de página fuera de rango.
5. **`LogsTable`** con columnas, filtros, estados y acción «Ver detalle».
6. **`LogDetailModal`** que recibe el `LogEntry` seleccionado y muestra todos los campos del contrato.
7. **`LogsPage` real** que compone `LogsTable` con `usePage('Registros')`.
8. **Reutilización de etiquetas de acción**: mover `ACTIVITY_ACTION_LABELS` de `src/modules/dashboard/dashboard.constants.ts` a `src/shared/config/activity-labels.ts` y reexportarlo desde dashboard, para que `logs` no importe directamente desde otro módulo. `RecentActivity` conserva su import actual.
9. **Sin cambios de autorización ni de rutas**: `ManagementLayout` ya limita el acceso a administrador y auditor.

## 5. Archivos previstos

### Nuevos

- `src/modules/logs/types/log.dto.ts`
- `src/modules/logs/types/log.types.ts`
- `src/modules/logs/types/index.ts`
- `src/modules/logs/mappers/log.mapper.ts`
- `src/modules/logs/mappers/index.ts`
- `src/modules/logs/services/log.service.ts`
- `src/modules/logs/services/index.ts`
- `src/modules/logs/hooks/useLogs.ts`
- `src/modules/logs/hooks/index.ts`
- `src/modules/logs/components/LogsTable.tsx`
- `src/modules/logs/components/LogDetailModal.tsx`
- `src/modules/logs/components/index.ts`
- `src/modules/logs/index.ts`
- `src/shared/config/activity-labels.ts`

### Modificados

- `src/shared/config/constants.ts` — añadir `API_ENDPOINTS.logs.root`.
- `src/pages/management/LogsPage.tsx` — reemplazar el placeholder por la vista real.
- `src/modules/dashboard/dashboard.constants.ts` — reexportar `ACTIVITY_ACTION_LABELS` desde `shared/config/activity-labels.ts` sin cambiar el contenido.

### Sin cambios

- `src/routes/index.tsx`, `src/shared/components/auth/*`, `src/shared/components/layouts/management-nav.ts`, `DataTable`, `Modal`, `Pagination` y `useFocusTrap`.

## 6. Tipos, mapper y hook

- `LogDTO`: `id`, `userId`, `action`, `reason?: string | null`, `details?: string | null`, `timestamp: string`.
- `LogEntry`: `id`, `userId`, `action`, `reason: string`, `details: string | null`, `timestamp: Date`.
- `LogFilters`: `{ userId: string; startDate: string; endDate: string }`.
- `LogQueryParams`: `page`, `limit` y los tres filtros opcionales.
- `LogListResult`: `{ logs: LogEntry[]; total: number; totalPages: number }`.
- Mapper: `timestamp: new Date(dto.timestamp)`, `reason: dto.reason ?? ''`, `details: dto.details ?? null`; lista con `toDomainList` y `toListResult`.
- `useLogs`: mismo esqueleto que `useElectors` / `useElectorElectionHistory`, con `isLoading` también activo mientras hay filtros pendientes de debounce.

## 7. Estrategia de filtros y paginación

- `DataTableFilter[]`:
  - `startDate`: `type: 'date'`, etiqueta «Fecha inicial».
  - `endDate`: `type: 'date'`, etiqueta «Fecha final».
  - `userId`: `type: 'search'`, etiqueta «ID de usuario», placeholder «UUID del usuario…».
- Los filtros viven en estado local del hook; `page`/`limit` en la URL con `useSearchParams`.
- Cambiar cualquier filtro o `limit` reinicia `page=1`. El debounce solo afecta a filtros, no a la paginación.
- `total` y `totalPages` se pasan directamente a `DataTable` desde `meta`; no se recalculan.
- `clearFilters` vacía los tres filtros y vuelve a la primera página.
- `toolbarActions`: botón «Limpiar filtros» visible solo con filtros activos (patrón `ElectorHistoryView`).

## 8. Tabla

| Columna      | Fuente      | Render                                                                                                                 |
| ------------ | ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| Fecha y hora | `timestamp` | `formatDateTime`, clase `tabular-nums`.                                                                                |
| Acción       | `action`    | `Badge variant="info"` con etiqueta de `ACTIVITY_ACTION_LABELS`; fallback `neutral` con el código crudo.               |
| Usuario      | `userId`    | Código en `font-mono text-xs`, truncado con `title`; el valor completo se ve en el modal.                              |
| Motivo       | `reason`    | Texto truncado con `title`; vacío → `—`.                                                                               |
| Detalle      | —           | `Button` `size="sm"` `variant="ghost"` `iconOnly` con `Eye` y `Tooltip` «Ver detalle»; `aria-label` incluye acción/id. |

- `rowKey = (log) => log.id`, `itemLabel="registros"`, `totalPages` desde backend.
- No se usa selección de filas ni acciones de modificación.
- El campo `details` no se muestra en la tabla para evitar ruido; se reserva al modal.

## 9. Modal de detalle

- `LogDetailModal` recibe `log: LogEntry | null`, `open` y `onOpenChange`; no realiza peticiones.
- Título «Detalle del registro»; cuerpo con `<dl>` para `id`, `userId`, `action`, `reason`, `timestamp` y `details`.
- Campos ausentes: `reason` vacío → «No disponible»; `details` nulo/vacío → «Sin detalles».
- `details`:
  - Si es objeto/array, `JSON.stringify(value, null, 2)`.
  - Si es string, intentar `JSON.parse` y formatear; si falla, mostrar el texto original.
  - Cualquier otro tipo se convierte con `String()`.
  - Renderizar siempre como texto en `<pre>` con `whitespace-pre-wrap break-words`, sin `dangerouslySetInnerHTML`.
- `id`/`userId` largos con `break-all` para no desbordar.
- Footer con «Cerrar». `Modal` ya aporta `aria-modal`, `aria-labelledby`, foco inicial, trampa de foco, Escape y restauración del foco (`src/shared/components/ui/modal.tsx:49-105`).

## 10. Estados de interfaz

- **Carga:** skeleton de `DataTable`; también mientras el debounce de filtros está pendiente.
- **Vacío:** `total === 0` sin filtros → «No hay registros de actividad».
- **Sin resultados:** `total === 0` con filtros activos → «No se encontraron registros» + «Limpiar filtros».
- **Error:** `Alert` de `DataTable` + «Reintentar» (`onRetry={reload}`).
- **Contenido:** tabla, filtros, resumen, selector de tamaño y paginación.
- **Detalle:** modal abierto con el registro seleccionado y cierre por botón, Escape o backdrop.

## 11. Responsive y accesibilidad

- `DataTable` ya transforma la tabla en lista de tarjetas en móvil y mantiene scroll horizontal accesible en escritorio; no se modifica.
- Filtros en toolbar reutilizan el panel colapsable móvil de `DataTable`.
- Modal con ancho adaptable (`w-[calc(100%-2rem)]`, `max-h-full`) y contenido con scroll interno.
- Trigger «Ver detalle» con nombre accesible y foco visible; el modal restaura el foco al cerrar.
- Uso de HTML semántico (`table`, `dl`, `pre`) y sin comunicación de estados solo por color.

## 12. Riesgos y dependencias

- El contrato de logs no está tipado actualmente en el repositorio; los nombres y opcionalidad de `reason`/`details` se toman de la tarea. Si el backend devuelve `details` como objeto en lugar de string, el formateador defensivo lo cubre.
- Confirmar la semántica exacta de `startDate`/`endDate` (inclusivos, zona horaria y filtro por fecha del `timestamp`) y que `userId` sea coincidencia exacta por UUID.
- El filtro de usuario solo admite UUID; no hay endpoint en el contrato para resolver nombres, así que la tabla muestra el identificador.
- Las etiquetas de acción se reutilizan del catálogo existente del dashboard; cualquier acción nueva se muestra cruda hasta que se amplíe el mapa.
- `Pagination` mantiene textos en inglés («Page X of Y») en el componente compartido; es una limitación preexistente y fuera del alcance de esta tarea.
- No se añaden acciones de escritura, por lo que no existe riesgo de modificar o eliminar logs desde la interfaz.

## 13. Verificación prevista

- `npm run format && npm run lint && npm run build`.
- Comprobar que la ruta sigue accesible solo para administrador/auditor mediante `ManagementLayout`.
- Verificar filtros, reinicio de página, persistencia de filtros al paginar, estados de carga/vacío/error y reapertura del modal sin peticiones adicionales en Network.
- Verificar teclado: foco en «Ver detalle», Escape cierra, foco vuelve al botón, `details` inválido se muestra como texto y no rompe el modal.

## 14. Información pendiente de confirmar

- Opcionalidad real de `reason` y `details` en la respuesta.
- Formato y zona horaria de `timestamp`.
- Semántica inclusiva de `startDate`/`endDate`.
- Confirmación de que `GET /api/v1/logs` responde `403` para roles no autorizados.
