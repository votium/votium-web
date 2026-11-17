# Tarea 123 — Exportación de logs a Excel

> Branch: `feat/ts-123-exportacion-logs-excel`
> Alcance: exportación cliente-side de los logs filtrados a `.xlsx`. Sin cambios en el backend.

---

## 1. Objetivo

Añadir a la vista de registros (`/management/logs`) un botón que descargue todos los logs
que coinciden con los filtros activos en un archivo Excel (`.xlsx`), con estados de carga,
errores accesibles, permisos heredados de la ruta y un nombre de archivo descriptivo.

El backend solo expone `GET /api/v1/logs`; no existe endpoint de exportación. Por tanto, el
frontend obtiene todas las páginas necesarias y genera el libro con `write-excel-file`.

Referencias:

- Spec: `specs/ts-123-exportacion-logs-excel-web.spec.md`.
- Vista actual: `src/modules/logs/` y `src/pages/management/LogsPage.tsx`.
- Contrato: `GET /api/v1/logs` con `userId`, `startDate`, `endDate`, `page`, `limit`.

## 2. Contexto y decisiones

| Tema               | Decisión                                                                                                                                                               |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Generación         | Frontend. El backend no ofrece exportación directa.                                                                                                                    |
| Librería           | Añadir `write-excel-file@4.1.1` (`write-excel-file/browser`). Librería pequeña, orientada a navegador y sin los problemas de procedencia de la versión npm de SheetJS. |
| Alcance            | Todos los registros que coinciden con los filtros aplicados, no solo la página visible.                                                                                |
| Paginación interna | Peticiones secuenciales de `limit=100`; se confía en `meta.totalPages` de la primera respuesta.                                                                        |
| Filtros            | Se reutilizan `userId`, `startDate` y `endDate`; no se añaden filtros nuevos.                                                                                          |
| Permisos           | Sin guards nuevos: `ManagementLayout` ya limita la vista a `ADMINISTRATOR` y `AUDITOR`, y el endpoint aplica la autorización real.                                     |
| Estado             | `useAsyncAction` para evitar dobles exportaciones y normalizar errores.                                                                                                |
| Fuente de filtros  | `useLogs` expondrá `appliedFilters` (filtros debounced) para que la exportación coincida con la consulta vigente de la tabla.                                          |
| Feedback           | Toasts de Sonner (`notify`) con región `aria-live`; botón con `isLoading` y `aria-busy`.                                                                               |
| Nombre de archivo  | `registros-actividad_YYYY-MM-DD_HH-mm-ss.xlsx` con hora local.                                                                                                         |
| Cambios de backend | Ninguno.                                                                                                                                                               |

## 3. Contrato del endpoint

```
GET /api/v1/logs
```

Roles permitidos: `ADMINISTRATOR` y `AUDITOR`.

Query params opcionales:

| Param       | Uso                         |
| ----------- | --------------------------- |
| `userId`    | UUID del usuario asociado.  |
| `startDate` | Fecha inicial `YYYY-MM-DD`. |
| `endDate`   | Fecha final `YYYY-MM-DD`.   |
| `page`      | Página 1-based.             |
| `limit`     | Tamaño de página.           |

Respuesta:

```jsonc
{
  "data": [
    {
      "id": "uuid",
      "userId": "uuid",
      "action": "ELECTION_STATUS_CHANGED",
      "reason": null,
      "details": "{\"electionId\":\"uuid\",\"from\":\"CREATED\",\"to\":\"ACTIVE\"}",
      "timestamp": "2026-11-16T21:51:00.000Z",
    },
  ],
  "meta": { "page": 1, "limit": 10, "total": 2, "totalPages": 1 },
}
```

Reglas del contrato:

- `details` es un string JSON crudo; no se debe parsear ni reformatear.
- `reason` y `details` pueden ser `null`.
- `timestamp` es ISO-8601 y el listado llega ordenado de forma descendente.
- `total` y `totalPages` provienen del backend; el frontend no los recalcula.

## 4. Cambios críticos

1. **Dependencia**: añadir `write-excel-file@4.1.1`.
2. **Constantes**: tamaño de página de exportación, nombre de hoja, prefijo de archivo y
   límite de celda de Excel.
3. **Servicio de exportación**: obtener todas las páginas con los filtros activos y generar
   el Blob `.xlsx`.
4. **Mapper del Excel**: construir filas, cabeceras, anchos y nombre de archivo.
5. **Hook `useLogExport`**: orquestar la exportación, estados, toasts y errores.
6. **Componente `ExportLogsButton`**: botón accesible con estado de carga.
7. **Integración**: exponer `appliedFilters` en `useLogs` y renderizar el botón en
   `LogsTable`.
8. **Barriles**: exportar los nuevos servicios, mapper, hook y componente.

## 5. Archivos previstos

### Nuevos

- `src/modules/logs/services/log-export.service.ts`
- `src/modules/logs/mappers/log-export.mapper.ts`
- `src/modules/logs/hooks/useLogExport.ts`
- `src/modules/logs/components/ExportLogsButton.tsx`

### Modificados

- `package.json` — añadir `write-excel-file@4.1.1`.
- `package-lock.json` — actualización generada por npm.
- `src/shared/config/constants.ts` — constantes de exportación.
- `src/modules/logs/hooks/useLogs.ts` — exponer `appliedFilters`.
- `src/modules/logs/components/LogsTable.tsx` — integrar el botón en `toolbarActions`.
- `src/modules/logs/services/index.ts`
- `src/modules/logs/mappers/index.ts`
- `src/modules/logs/hooks/index.ts`
- `src/modules/logs/components/index.ts`
- `src/modules/logs/index.ts`

### Sin cambios

- Backend, contratos HTTP y `API_ENDPOINTS.logs`.
- Rutas, `ManagementLayout`, `AuthGuard` y navegación.
- `DataTable`, `Modal`, `useAsyncAction`, `normalizeError`, `notify`.
- Filtros existentes, paginación de la tabla y modal de detalle.

## 6. Constantes

Añadir en `src/shared/config/constants.ts`:

```ts
export const LOG_EXPORT_PAGE_SIZE = 100 as const
export const LOG_EXPORT_SHEET_NAME = 'Registros' as const
export const LOG_EXPORT_FILE_PREFIX = 'registros-actividad' as const
export const EXCEL_CELL_MAX_LENGTH = 32_767 as const
```

No se modifica `API_ENDPOINTS.logs`.

## 7. Servicio de exportación

Crear `src/modules/logs/services/log-export.service.ts`:

```ts
export interface LogExportResult {
  count: number
  fileName: string
}

export async function fetchLogsForExport(
  filters: LogFilters,
): Promise<LogEntry[]>

export async function exportLogsToExcel(
  logs: LogEntry[],
  now?: Date,
): Promise<LogExportResult>
```

### 7.1 Obtención de todas las páginas

`fetchLogsForExport(filters)`:

1. Llama a `getLogs(filters, 1, LOG_EXPORT_PAGE_SIZE)`.
2. Si `result.logs` está vacío, devuelve `[]`.
3. Guarda `result.totalPages` y acumula los registros.
4. Recorre `page = 2..totalPages` de forma secuencial con el mismo objeto `filters`.
5. Si una página falla, propaga el error y descarta la exportación completa. No se genera
   archivo parcial.
6. Si una página intermedia devuelve `logs: []`, detiene el recorrido.
7. Deduplica por `id`, conservando una sola aparición.
8. Ordena de nuevo por `timestamp` descendente.
9. Devuelve la lista final.

Notas:

- No se paralelizan peticiones.
- El tamaño real de página lo manda `meta`; si el backend limita `limit` por debajo de 100,
  `totalPages` seguirá siendo correcto.
- Se reutiliza `getLogs` para aplicar el mapper y la normalización existentes.

### 7.2 Generación y descarga

`exportLogsToExcel(logs, now)`:

1. Construye `sheetData` con `logExportMapper.toSheetData(logs)`.
2. Genera el Blob:

```ts
const blob = await writeExcelFile(sheetData, {
  sheet: LOG_EXPORT_SHEET_NAME,
  columns: logExportMapper.columnWidths,
  stickyRowsCount: 1,
}).toBlob()
```

3. Calcula `fileName` con `logExportMapper.buildFileName(now)`.
4. Llama a `triggerBrowserDownload(blob, fileName)`.
5. Devuelve `{ count: logs.length, fileName }`.

Importación:

```ts
import writeExcelFile from 'write-excel-file/browser'
```

## 8. Mapper del Excel

Crear `src/modules/logs/mappers/log-export.mapper.ts`:

```ts
export const logExportMapper = {
  buildFileName(now?: Date): string,
  toSheetData(logs: LogEntry[]): ExcelCell[][],
  columnWidths: { width: number }[],
}
```

### 8.1 Nombre de archivo

Formato:

```
registros-actividad_2026-11-16_21-51-00.xlsx
```

Reglas:

- Fecha y hora local del navegador.
- Componentes con cero a la izquierda.
- Sin espacios, acentos ni `:`.
- Prefijo `LOG_EXPORT_FILE_PREFIX`.
- Extensión `.xlsx`.

### 8.2 Columnas

| Columna            | Fuente          | Formato                                     |
| ------------------ | --------------- | ------------------------------------------- |
| `ID`               | `log.id`        | Texto.                                      |
| `Fecha y hora`     | `log.timestamp` | `formatDateTime(log.timestamp)` (es-ES).    |
| `Timestamp (ISO)`  | `log.timestamp` | `log.timestamp.toISOString()`.              |
| `Acción`           | `log.action`    | `ACTIVITY_ACTION_LABELS[action] ?? action`. |
| `Código de acción` | `log.action`    | Código crudo.                               |
| `ID de usuario`    | `log.userId`    | Texto.                                      |
| `Motivo`           | `log.reason`    | Texto; vacío si no hay motivo.              |
| `Detalles`         | `log.details`   | String JSON crudo; vacío si es `null`.      |

- Cabecera en negrita (`fontWeight: 'bold'`).
- Fila de cabecera fija con `stickyRowsCount: 1`.
- Anchos orientativos: 38, 20, 24, 30, 30, 38, 32, 60.
- Todas las celdas de datos se fuerzan a texto (`type: String`) para evitar que Excel
  interprete UUIDs, JSON, fechas o valores que empiezan por `=`, `+`, `-` o `@` como
  fórmulas o números.
- `details` nunca se parsea ni se reformatea.
- Si un valor supera `EXCEL_CELL_MAX_LENGTH`, se trunca y se añade `…[truncado]`.

## 9. Hook `useLogExport`

Crear `src/modules/logs/hooks/useLogExport.ts`:

```ts
interface UseLogExportOptions {
  filters: LogFilters
  total: number
}

export function useLogExport({ filters, total }: UseLogExportOptions): {
  exportLogs: () => Promise<void>
  isExporting: boolean
}
```

Comportamiento:

- Envuelve la acción con `useAsyncAction` para bloquear dobles clics y normalizar errores.
- Al iniciar:
  - si `total === 0`, emite
    `notify.warning('No hay registros para exportar', 'Ajusta los filtros o espera a que exista actividad.')`
    y termina sin descargar;
  - captura una instantánea de `filters` en el cierre de la acción, de modo que el archivo
    corresponda a los filtros del momento del clic.
- Obtiene todos los registros con `fetchLogsForExport`.
- Si la lista resultante queda vacía, emite el mismo warning y termina.
- Genera y descarga con `exportLogsToExcel`.
- En éxito:
  ```ts
  notify.success(
    'Exportación lista',
    `${result.count} registros descargados en ${result.fileName}.`,
  )
  ```
- En error:
  - si `error.isForbidden`, muestra
    `notify.error('No tienes permisos para exportar registros')`;
  - en cualquier otro caso, muestra `notify.error('No se pudo exportar', error.message)`;
  - ignora errores cancelados.
- Usa una guardia de montaje (`mountedRef`) para no emitir toasts si el componente se
  desmontó durante la exportación.
- No persiste estado entre exportaciones.

## 10. Componente `ExportLogsButton`

Crear `src/modules/logs/components/ExportLogsButton.tsx`:

```ts
interface ExportLogsButtonProps {
  filters: LogFilters
  total: number
  disabled?: boolean
}
```

- Renderiza un `Button` `variant="secondary"` `size="sm"` con icono `Download`.
- Texto visible: “Exportar a Excel”.
- `isLoading={isExporting}`.
- `loadingText="Exportando…"`.
- `disabled={disabled || isExporting}`.
- `aria-label="Exportar registros a Excel"`.
- `onClick={() => void exportLogs()}`.
- No se deshabilita por `total === 0`; el feedback de “sin datos” se da al pulsar.

## 11. Integración

### 11.1 `useLogs`

Modificar `src/modules/logs/hooks/useLogs.ts`:

- Añadir al retorno `appliedFilters: debouncedFilters`.
- No cambiar el comportamiento existente de filtros, debounce, paginación ni recarga.

### 11.2 `LogsTable`

Modificar `src/modules/logs/components/LogsTable.tsx`:

- Consumir `appliedFilters` desde `useLogs`.
- Renderizar `ExportLogsButton` dentro de `toolbarActions`, siempre visible.
- Pasar `filters={appliedFilters}` y `total={total}`.
- Pasar `disabled={isLoading}` para evitar exportar mientras la tabla carga o el debounce de
  filtros sigue pendiente.
- Mantener el botón “Limpiar filtros” cuando `hasActiveFilters` sea `true`.
- Orden visual: “Exportar a Excel” primero, “Limpiar filtros” después.

`toolbarActions` admite un `ReactNode`, por lo que se puede envolver ambos botones en un
`Fragment` sin modificar `DataTable`.

### 11.3 Barriles

Actualizar:

- `src/modules/logs/services/index.ts` — `fetchLogsForExport`, `exportLogsToExcel`.
- `src/modules/logs/mappers/index.ts` — `logExportMapper`.
- `src/modules/logs/hooks/index.ts` — `useLogExport`.
- `src/modules/logs/components/index.ts` — `ExportLogsButton`.
- `src/modules/logs/index.ts` — reexportar lo anterior.

## 12. Estados de interfaz

| Estado               | Comportamiento                                                                      |
| -------------------- | ----------------------------------------------------------------------------------- |
| Reposo               | Botón “Exportar a Excel” habilitado.                                                |
| Tabla cargando       | Botón deshabilitado mientras `isLoading` es `true`, incluido el debounce pendiente. |
| Exportando           | Botón deshabilitado, spinner, “Exportando…”, `aria-busy="true"`.                    |
| Sin datos            | Toast warning; no se descarga archivo.                                              |
| Éxito                | Toast de éxito con cantidad y nombre de archivo.                                    |
| Error de red/timeout | Toast de error con mensaje normalizado; el botón vuelve a estar disponible.         |
| `403`                | Toast de permisos; no se descarga archivo.                                          |
| Desmontaje           | No se emiten toasts si el componente ya no está montado.                            |

## 13. Permisos

- No se añaden guards ni comprobaciones de rol en el botón.
- `ManagementLayout` ya aplica `AuthGuard` con `ADMINISTRATOR` y `AUDITOR`.
- La exportación consume el mismo `GET /api/v1/logs` que la tabla.
- `401` lo gestiona el interceptor global de sesión.
- `403` se muestra como error de permisos y no genera archivo.
- No se exportan datos que el usuario no pueda consultar previamente con el mismo endpoint.

## 14. Accesibilidad

- Botón con nombre accesible explícito y foco visible.
- `aria-busy="true"` y texto de carga durante la exportación.
- No se comunica el estado solo por color.
- Los toasts de Sonner ya usan `aria-live="polite"`; no se añade una segunda región.
- Nombre de archivo descriptivo y estable.
- Activación con Enter/Espacio sin interacción adicional.

## 15. Verificación prevista

- `npm install write-excel-file@4.1.1`.
- `npm run format && npm run lint && npm run build`.
- Probar en `/management/logs`:
  1. Exportar sin filtros y comprobar que el archivo contiene el total completo.
  2. Exportar con `userId` y confirmar que solo aparecen esos registros.
  3. Exportar con rango de fechas y confirmar el alcance.
  4. Exportar con filtros sin resultados: warning, sin descarga.
  5. Repetir como administrador y auditor.
  6. Abrir el `.xlsx` en Excel y LibreOffice: cabeceras, anchos, fila fija.
  7. Revisar un registro con `details` JSON, uno con `details: null` y uno con
     `reason: null`.
  8. Simular fallo de red (DevTools offline): toast de error, sin archivo parcial.
  9. Simular `403` con un usuario no autorizado: toast de permisos.
  10. Comprobar nombre de archivo, toast de éxito y bloqueo durante la exportación.
  11. Recorrer la vista solo con teclado y verificar foco visible y activación.

## 16. Riesgos y casos límite

- **Volumen de datos:** recorrer todas las páginas de forma secuencial puede tardar y
  consumir memoria con miles de registros. Si el volumen crece, valorar un límite máximo de
  filas o una exportación generada en backend.
- **Consistencia:** no hay instantánea transaccional; si se insertan logs durante la
  exportación, las páginas pueden desplazarse. La deduplicación por `id` evita duplicados,
  pero no garantiza una foto perfecta.
- **Límite de `limit`:** se solicita `100`, pero se confía en `meta.totalPages` por si el
  backend impone un máximo menor.
- **Límite de celda de Excel:** los `details` que superen 32.767 caracteres se truncan.
- **Fórmulas:** todas las celdas se escriben como texto para evitar inyección de fórmulas.
- **Dependencia nueva:** `write-excel-file` añade peso al bundle; se importa solo en el
  servicio de exportación para que Vite pueda aplicar code splitting si corresponde.
- **Timestamp inválido:** el contrato garantiza ISO-8601 válido; no se añade lógica
  defensiva adicional porque la tabla ya asume la misma garantía.

## 17. Información pendiente de confirmar

- Límite máximo real de `limit` aceptado por `GET /api/v1/logs`.
- Si se desea un tope máximo de filas exportables para proteger el navegador.
- Si el equipo prefiere exportar `timestamp` solo en ISO o mantener las dos columnas
  (local + ISO).
