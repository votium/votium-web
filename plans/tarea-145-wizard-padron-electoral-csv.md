# Tarea 145 — Paso 3 del wizard de elección: importación de padrón electoral por CSV

## 1. Decisiones confirmadas (con producto/backend)

| Tema                  | Decisión                                                                                                                                                                                                                                                                                                                                              |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Flujo                 | El Paso 3 (`electoral-roll`, ya declarado en `ELECTION_WIZARD_STEPS`) sustituye al placeholder: instrucciones + zona de carga CSV + importación inmediata vía `POST /api/v1/elections/{electionId}/electoral-roll/import` (multipart, campo `file`). Un solo archivo por envío; se permite reintentar/reimportar con otro archivo.                    |
| Formato CSV           | Una sola columna: `studentCode` (códigos de estudiante de votantes ya creados en el módulo de votantes). Validación cliente: solo extensión `.csv` y tamaño ≤ 5 MB (la validación de columnas la hace el backend).                                                                                                                                    |
| Plantilla             | El backend aún no expone endpoint de plantilla del padrón. Se muestra el botón «Descargar plantilla CSV» **deshabilitado** dentro de `Tooltip` con copy de disponibilidad futura (patrón `ElectionDetailActions`).                                                                                                                                    |
| Contrato import       | `200 OK` → `{ message, totalRows, registered, alreadyRegistered, notFound, invalidRows, errors?: [{ row, reason }] }`. Errores: `400` CSV faltante/inválido, `401` auth, `403` ADMIN, `404` elección no existe, `409` estado de la elección no admite registros.                                                                                      |
| Estado CREATED        | El backend pasa `PENDING → CREATED` al importar el padrón; el frontend no llama transiciones. «Finalizar» solo limpia el borrador y navega a la lista de elecciones. Habilitado tras un import exitoso en la sesión actual o, al reanudar, si `election.currentStatus === 'CREATED'`.                                                                 |
| Descarga de inválidos | No se implementa: la respuesta no incluye `failedRowsUrl`. Los errores se listan solo en pantalla.                                                                                                                                                                                                                                                    |
| Reutilización         | Módulos autónomos: se crean variantes propias en `modules/elections` (hook, progress, result). Se reutiliza solo infraestructura de `shared/` (`FileInput`, `Button`, `Alert`, `Note`, `Tooltip`, constantes `ELECTOR_CSV_ACCEPT`/`ELECTOR_CSV_MAX_SIZE_BYTES`/`ELECTOR_IMPORT_TIMEOUT_MS`, `useAsyncAction`). No se importa de `@/modules/electors`. |
| Doble envío           | Guardia `busyRef` en el hook (patrón `useElectorsImport`) + `isLoading`/`disabled` en el botón y `FileInput` deshabilitado durante `uploading`/`processing`.                                                                                                                                                                                          |
| sessionStorage        | Sin cambios en `ElectionWizardDraft`: el padrón vive en el servidor.                                                                                                                                                                                                                                                                                  |
| Placeholder           | `ElectionWizardPlaceholder` queda sin usos → se elimina.                                                                                                                                                                                                                                                                                              |

## 2. Archivos a crear

### `src/modules/elections/services/electoral-roll.service.ts`

- `importElectoralRoll(electionId: string, file: File, onUploadProgress?: (percent: number) => void): Promise<ElectoralRollImportSummary>` → `FormData` con `append('file', file)`; `apiClient.post` a `` `${API_ENDPOINTS.elections.root}/${electionId}/electoral-roll/import` `` con `timeout: ELECTOR_IMPORT_TIMEOUT_MS` y `onUploadProgress` (mismo cálculo de porcentaje que `elector.service.ts:81-88`); mapea con `electionMapper.toElectoralRollImportSummary`.
- Exportar desde `services/index.ts`.

### `src/modules/elections/hooks/useElectoralRollImport.ts`

Copia parametrizada del patrón `useElectorsImport` (~68 líneas):

- Fases `'idle' | 'uploading' | 'processing' | 'success' | 'error'`, `uploadProgress`, `errorMessage`, `result: ElectoralRollImportSummary | null`, `run(file)`, `reset()`.
- `busyRef` anti doble envío; al llegar 100 % de upload → `processing`.
- `importErrorMessage`: `causedByCancel` → «La operación fue cancelada.»; `400` con `rawMessage` → mensaje del backend; resto → `error.message` (patrón `useElectorsImport.ts:18-25`).
- Exportar desde `hooks/index.ts`.

### `src/modules/elections/components/ElectoralRollImportProgress.tsx`

Espejo de `ElectorImportProgress`: barra con `role="progressbar"` + `aria-valuenow/min/max` y texto `role="status"` («Subiendo…» / «Procesando…» según `phase`). Props: `{ phase, progress }`.

### `src/modules/elections/components/ElectoralRollImportResult.tsx`

Props: `{ result: ElectoralRollImportSummary; onReset: () => void }`. Estilo basado en `ElectorImportResult`:

- `Alert variant={invalidRows > 0 ? 'warning' : 'success'} role="status"` con resumen (totalRows, registrados, no encontrados…).
- Cuadrícula de 5 `StatCard` locales (componente privado duplicado del de `ElectorImportResult`, que no es exportado): Total de filas, Registrados (`emphasis="success"`), Ya registrados, No encontrados, Filas inválidas (`emphasis="error"`). `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`, `tabular-nums`.
- Si `invalidRows > 0 && errors?.length`: `Alert variant="error"` «Errores por fila» con `<ol className="max-h-56 list-decimal … overflow-y-auto">` → «Fila {row}: {reason}».
- Botón ghost «Cargar otro archivo» → `onReset`. Sin botón de descarga de inválidos.

### `src/modules/elections/components/ElectionElectoralRollStep.tsx`

Props: `{ electionId: string; disabled: boolean; onImportSuccess: () => void }`. Contenido:

- **Instrucciones**: `<details>`/`<ol>` (patrón `ElectorImportInstructions`) con el formato: una columna `studentCode`, votantes creados previamente en el módulo de votantes, `.csv` ≤ 5 MB.
- **Plantilla**: `Button variant="secondary"` «Descargar plantilla CSV» envuelto en `Tooltip label={ELECTION_ROLL_TEMPLATE_TOOLTIP}` con `aria-disabled` (patrón `ElectionDetailActions.tsx:108-136`: botón no `disabled` real para conservar la enfocabilidad del tooltip). Copy de la constante en §3.
- `Note variant="info"` con enlace a `ROUTES.protected.management.electors` («Los votantes deben existir en el sistema»).
- **Carga**: `FileInput` (`id="electoral-roll-import-file"`, `accept={ELECTOR_CSV_ACCEPT}`, `maxSizeBytes={ELECTOR_CSV_MAX_SIZE_BYTES}`, `ctaText`/`dragText`, `disabled={busy || disabled}`); validación local de extensión `.csv` en `onFilesChange` (mensaje tipo `typeError`, patrón `ElectorImportForm.tsx:27-36`; el tamaño ya lo valida `FileInput`).
- **Progreso**: `ElectoralRollImportProgress` en fases `uploading`/`processing`.
- **Error**: `Alert variant="error" title="No se pudo importar el archivo"` con `errorMessage` en fase `error`.
- **Acción**: `Button` «Importar padrón electoral» (`Upload` icon, `isLoading`, `loadingText` «Subiendo…»/«Procesando…», `disabled={!file || busy || disabled}`) → `run(file)`; en éxito llama `onImportSuccess()` y `notify.success`. Botón ghost «Quitar archivo» cuando hay archivo y no hay busy.
- **Éxito**: al tener `phase === 'success' && result`, renderiza `ElectoralRollImportResult` (con las instrucciones encima, patrón `ElectorImportForm.tsx:46-53`); «Cargar otro archivo» → `reset()` + limpiar `file`/`typeError`.

## 3. Archivos a modificar

| Archivo                                                     | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/modules/elections/election.constants.ts`               | `export const ELECTORAL_ROLL_STEP_INDEX = 2`; `ELECTION_ROLL_TEMPLATE_TOOLTIP = 'La descarga de la plantilla estará disponible en una versión futura'` (junto a los tooltips diferidos existentes).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `src/modules/elections/types/election.dto.ts`               | `ElectoralRollImportRowErrorDTO { row: number; reason: string }` y `ElectoralRollImportResponseDTO { message: string; totalRows: number; registered: number; alreadyRegistered: number; notFound: number; invalidRows: number; errors?: ElectoralRollImportRowErrorDTO[] }`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/modules/elections/types/election.types.ts`             | `ElectoralRollImportRowError { row: number; reason: string }` y `ElectoralRollImportSummary` (espejo del DTO de dominio, patrón `ElectorImportSummary`). Exportar desde `types/index.ts`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/modules/elections/mappers/election.mapper.ts`          | `toElectoralRollImportSummary(dto)` (mapeo directo; `errors: dto.errors ?? []`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `src/modules/elections/components/ElectionWizard.tsx`       | 1) `const isElectoralRoll = currentStep === ELECTORAL_ROLL_STEP_INDEX`. 2) Rama de render: si `isElectoralRoll && targetId` → `<ElectionElectoralRollStep electionId={targetId} disabled={!isEditable} onImportSuccess={() => setElectoralRollImported(true)} />`; si `isElectoralRoll && !targetId` → `Alert` «Elección no identificada» (mismo texto que el de candidaturas). 3) Estado local `electoralRollImported` (init `false`; en resume init `isResume && election?.currentStatus === 'CREATED'` — requiere que `election` ya esté cargado, inicializar en un `useEffect` o calcular derivado). 4) Footer del Paso 3: sustituir el botón «Siguiente» deshabilitado por «Finalizar» (`Check` icon, `variant="primary"`, `disabled={!isEditable |     | !canFinish}`) → `clearDraft()`+`navigate(ROUTES.protected.management.elections)`. `canFinish = electoralRollImported |     | (isResume && election?.currentStatus === 'CREATED')`. 5) Quitar el import y uso de `ElectionWizardPlaceholder`. |
| `src/modules/elections/components/index.ts`                 | Exportar `ElectionElectoralRollStep`, `ElectoralRollImportResult`, `ElectoralRollImportProgress`; eliminar export de `ElectionWizardPlaceholder`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `src/modules/elections/index.ts`                            | Eliminar el export de `ElectionWizardPlaceholder` (L20).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `src/modules/elections/hooks/index.ts`, `services/index.ts` | Exportar `useElectoralRollImport` e `importElectoralRoll`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |

No se añaden claves a `ERROR_MESSAGES` (se reutilizan `electionRequiresAdmin`, `electionNotFound`, `electionInvalidState`) ni entradas nuevas en `API_ENDPOINTS` (la URL se construye en el servicio, como las transiciones de `election.service.ts`).

## 4. Manejo de errores (mapeo `ApiError → mensaje`)

| Status              | Comportamiento                                                                                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| 400                 | `apiError.rawMessage` si existe (mensaje del backend sobre el CSV), si no `error.message`.                   |
| 403                 | `ERROR_MESSAGES.electionRequiresAdmin`.                                                                      |
| 404                 | `ERROR_MESSAGES.electionNotFound`.                                                                           |
| 409                 | `ERROR_MESSAGES.electionInvalidState` (la elección ya no admite registros — p. ej. ya fue importada/creada). |
| 401 / red / timeout | Flujo global del `apiClient` (mismo que el resto del wizard).                                                |

El error se muestra en el `Alert` del paso (fase `error`); no se cierra ni se resetea el archivo para permitir reintentar.

## 5. Accesibilidad y responsive

- `FileInput` accesible existente (teclado, drag-and-drop, `aria-invalid`, `aria-describedby`); deshabilitado durante el envío.
- Progreso con `role="progressbar"` + `aria-valuenow/min/max`; fases en `role="status"`.
- Resumen en `Alert role="status"` (único anuncio vivo del paso, junto al anuncio de cambio de paso del wizard); errores por fila en `Alert` de lista semántica `<ol>`.
- Tooltip enfocable con `aria-describedby` (patrón ya usado en detalle de elección).
- Iconos `aria-hidden="true"`; estado por texto + icono, nunca solo color (DS §4.5).
- Responsive: `StatCard`s en `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`; botones apilados en móvil (`flex-col sm:flex-row`); targets ≥ 44 px (DS §19.3/§20.12).

## 6. Supuestos y riesgos abiertos

1. **«Finalizar» no llama al backend**: se asume que el `POST` de import es quien transiciona `PENDING → CREATED`. Si el backend no lo hace, el usuario verá la elección aún «Pendiente» en la lista (la acción «Iniciar» requiere `CREATED`).
2. **Reanudar una elección `CREATED`**: el import devolvería `409`; el paso muestra el mensaje y «Finalizar» ya está habilitado por estado. No se recarga `useElection` tras importar en modo resume: `isEditable` sigue siendo `true` tanto en `PENDING` como en `CREATED`, por lo que la UI no se degrada de forma errónea.
3. **Plantilla del padrón**: botón diferido; cuando el backend publique el endpoint, se reutilizará el patrón de `downloadTemplateCsv` (`import-download.ts`) trasladando el helper de blob a `modules/elections` o a `shared` (decisión de esa tarea).
4. **Validación estructural del CSV**: no se usa papaparse en el cliente (a diferencia del flujo de votantes, donde `validateCsvStructure` quedó sin invocar); la estructura la valida el backend. Si producto pide pre-validar la columna `studentCode`, se añadiría con el patrón ya existente.
5. Constantes compartidas con prefijo `ELECTOR_` (`ELECTOR_CSV_ACCEPT`, etc.) viven en `shared/config/constants.ts` y se reutilizan tal cual para no duplicar; un rename global queda fuera de esta tarea.

## 7. Verificación

1. `npm run format`, `npm run lint` (incluye `jsx-a11y`), `npm run build` (`tsc -b`).
2. Manual en `/management/elections/new`: Paso 1 → Paso 2 → Paso 3; archivo no `.csv` → error de extensión; > 5 MB → error de tamaño; import válido → progreso (uploading → processing) con botón bloqueado; resultado con 5 contadores y lista de errores; «Cargar otro archivo» resetea; «Finalizar» solo tras éxito → limpia borrador y navega a la lista; elección en `CREATED` al reanudar → «Finalizar» habilitado sin importar.
3. Errores 400/403/404/409 visibles en el `Alert` del paso; 409 en elección `CREATED`.
4. Navegación por teclado (FileInput, botón plantilla con tooltip enfocable), anuncio del resumen con lector de pantalla, vistas móvil/tablet/escritorio (DS §20.15).
