# Tarea 138 — Carga masiva de votantes mediante CSV

> Branch: `feat/ts-138-carga-masiva-votantes`
> Scope: importar votantes masivamente desde un CSV (`POST /api/v1/electors/import`) mediante una **página dedicada** en el portal de administración, restringida a `ADMINISTRATOR`. El botón "Cargar votantes" existente en `ElectorsTable.tsx` (deshabilitado, Tarea 133 §8) se convierte en la puerta de entrada del flujo. No incluye alta individual de votantes.

---

## 1. Decisiones confirmadas

| Tema                        | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Superficie UI               | **Página dedicada** `/management/electors/import` (no modal). Permite instrucciones extensas, dropzone, progreso y listado de errores por fila en una sola vista. El botón "Cargar votantes" (`ElectorsTable.tsx:184`, solo ADMIN) navega a esta ruta.                                                                                                                                                                                                               |
| Columnas CSV                | Provisionalmente según el contrato existente `GET /api/v1/electors` (DTO: `firstName`, `lastName`, `studentCode`, `programCode`, `email`, `status`). Columnas **requeridas**: `firstName`, `lastName`, `studentCode`, `programCode`, `email`. `status` **no** es columna de creación (lo deriva el backend). El listado vive en una única constante editable (`ELECTOR_CSV_REQUIRED_COLUMNS`) para ajustarse cuando se comparta la especificación final del backend. |
| Límite de tamaño            | Constante editable `ELECTOR_CSV_MAX_SIZE_BYTES` inicializada en **5 MB** (5.000 filas ≈ 300–500 KB; margen amplio).                                                                                                                                                                                                                                                                                                                                                  |
| Parseo/validación           | Se incorpora **PapaParse** (`papaparse` + `@types/papaparse`) para la validación estructural previa (encabezados) con `preview` (no bloquea la UI con archivos de 5 MB). Única dependencia nueva, decidida explícitamente.                                                                                                                                                                                                                                           |
| Validación previa           | Solo estructural: extensión `.csv` / tipo `text/csv`, tamaño ≤ 5 MB, presencia de columnas requeridas en el encabezado (comparación normalizada trim+lowercase). La validación por fila la realiza el backend y llega en la respuesta (si la provee).                                                                                                                                                                                                                |
| Plantilla CSV               | Botón **deshabilitado** con estado visual + `Tooltip` ("Disponible próximamente") hasta que se defina el endpoint de descarga. No se inventa endpoint ni CDN.                                                                                                                                                                                                                                                                                                        |
| Envío                       | `POST /api/v1/electors/import` con `multipart/form-data` (`FormData` con el campo `file`). Axios fija el boundary automáticamente.                                                                                                                                                                                                                                                                                                                                   |
| Timeout                     | El `apiClient` (axios.ts:25) tiene `timeout: 10_000`. Para este request se sobrescribe con `ELECTOR_IMPORT_TIMEOUT_MS` (constante editable, p. ej. 120 s) porque el procesamiento de 5.000+ registros puede exceder 10 s.                                                                                                                                                                                                                                            |
| Progreso                    | Dos fases con anuncio accesible: subida (porcentaje vía `onUploadProgress` de Axios + `role="status"`) y procesamiento (spinner + texto "Procesando…", `role="status"`). Prevención de doble envío con guardia de busying (mismo mecanismo que `useAsyncAction`).                                                                                                                                                                                                    |
| Respuestas                  | `200` → resumen `{ message, processed, created, failed }`; `400` → `rawMessage` del backend (Missing CSV file / datos inválidos); `401` → interceptor existente (redirect); `403` → gate de rol (ruta con `AuthGuard` + botón solo ADMIN) y, si llega, mensaje de `normalize`.                                                                                                                                                                                       |
| Errores por fila / descarga | Condicionales: se renderizan si el backend los retorna en la respuesta (`errors[]`) y se prepara el enlace de descarga de inválidos si devuelve `failedRowsUrl` (descarga vía `apiClient.get` con `responseType: 'blob'` para conservar el header de auth).                                                                                                                                                                                                          |
| IDs de tarea anteriores     | El botón "Cargar votantes" deja de ser la referencia a la "Tarea 37": esta tarea la reemplaza.                                                                                                                                                                                                                                                                                                                                                                       |

---

## 2. Contrato backend

`POST {VITE_API_URL}/api/v1/electors/import` — Body: `multipart/form-data`, campo `file` (`.csv`).

| Status | Respuesta / Significado                                                                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `200`  | `{ "message": "Electoral registry imported successfully.", "processed": 250, "created": 248, "failed": 2 }` (+ campos opcionales `errors[]` por fila y `failedRowsUrl` si el backend los emite). |
| `400`  | "Missing CSV file." / datos o archivo inválidos.                                                                                                                                                 |
| `401`  | Authentication is required → interceptor existente (auth401.ts).                                                                                                                                 |
| `403`  | Requires ADMINISTRATOR role → AuthGuard por rol + botón solo ADMIN.                                                                                                                              |

DTOs en el módulo (ver §4):

```ts
ElectorImportRowErrorDTO // { row: number; field?: string; message: string }
ElectorImportResponse // { message, processed, created, failed, errors?: [], failedRowsUrl?: string }
```

Nota: `normalize.ts` mapea un `400` sin `code` en `SAFE_ERROR_CODES` a "unexpected". El flujo de importación usa el `rawMessage` del `ApiError` cuando `status === 400` (helper local del módulo, sin tocar `shared`).

---

## 3. Especificación CSV (provisional, ajustable)

| Columna (encabezado CSV) | Requerida | Formato esperado                             |
| ------------------------ | --------- | -------------------------------------------- |
| `firstName`              | Sí        | Texto, nombre                                |
| `lastName`               | Sí        | Texto, apellido                              |
| `studentCode`            | Sí        | 9 dígitos (consistente con candidatos)       |
| `programCode`            | Sí        | 4 dígitos                                    |
| `email`                  | Sí        | Email válido                                 |
| `status`                 | No        | Derivado por el backend (ACTIVE por defecto) |

- Comparación de encabezados: `trim()` + `toLowerCase()`; se ignoran columnas extra, pero si falta alguna requerida se bloquea el envío con mensaje que lista las columnas ausentes.
- `ELECTOR_CSV_ACCEPT = '.csv, text/csv'`.

---

## 4. Archivos

### 4.1 Dependencias (instalación)

`npm install papaparse` y `npm install -D @types/papaparse`. Actualiza `package.json`/`package-lock.json`. Única dependencia nueva, justificada por la decisión de la tarea; sin tocar versiones existentes.

### 4.2 Nuevos

| Ruta                                                            | Responsabilidad                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/management/ElectorsImportPage.tsx`                   | Página dedicada: `usePage('Cargar votantes')`, un único `h1`, `Link` de volver a `/management/electors`, compone `ElectorImportForm` del módulo. Sin lógica de negocio.                                                                                                                      |
| `src/modules/electors/components/ElectorImportInstructions.tsx` | Instrucciones del proceso + explicación detallada del formato (tabla de columnas/tipos de §3) + botón "Descargar plantilla CSV" **deshabilitado** con `Tooltip`.                                                                                                                             |
| `src/modules/electors/components/ElectorImportForm.tsx`         | Orquesta el flujo: `FileInput` (dropzone) → selección/validación de archivo → `validateCsvStructure` → submit → estados de subida/procesamiento → `ElectorImportResult`. Solo ADMIN lo renderiza (gate por rol). Anti double-submit.                                                         |
| `src/modules/electors/components/ElectorImportResult.tsx`       | Resumen `processed/created/failed` (contadores con `tabular-nums`), lista de errores por fila si `errors[]` existe (con `role="alert"`), y enlace "Descargar registros inválidos" si `failedRowsUrl` existe (a través del servicio de descarga).                                             |
| `src/modules/electors/components/ElectorImportProgress.tsx`     | Indicador de progreso de subida (barra con porcentaje) y estado de procesamiento (spinner + texto). Anunciado con `role="status"`.                                                                                                                                                           |
| `src/modules/electors/hooks/useElectorsImport.ts`               | Máquina de estados `idle → validating → uploading (uploadProgress) → processing → success                                                                                                                                                                                                    | error`. Guardia de doble envío (ref de busying como `useAsyncAction`). `reset()`para reiniciar tras éxito/error. Usa`validateCsvStructure`y`importElectors`. Resuelve mensajes 400/403 con helper local. |
| `src/modules/electors/services/csv-validator.ts`                | `validateCsvStructure(file: File): Promise<CsvValidation>` usando PapaParse (`preview: 1`, `skipEmptyLines`, `transformHeader` normalizado) contra `ELECTOR_CSV_REQUIRED_COLUMNS`. Devuelve `{ valid, missingColumns[] }`. También valida extensión/MIME/tamaño (o se delega al componente). |
| `src/modules/electors/services/import-download.ts`              | `downloadFailedRows(url: string): Promise<void>` → `apiClient.get(url, { responseType: 'blob' })`, crea object URL, dispara descarga y revoca.                                                                                                                                               |

### 4.3 Modificados

| Ruta                                                | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/shared/config/constants.ts`                    | Añadir `API_ENDPOINTS.electors.import = '/api/v1/electors/import'`; `ROUTES.protected.management.electorsImport = '/management/electors/import'`; constantes `ELECTOR_CSV_REQUIRED_COLUMNS`, `ELECTOR_CSV_MAX_SIZE_BYTES = 5 * 1024 * 1024`, `ELECTOR_CSV_ACCEPT`, `ELECTOR_IMPORT_TIMEOUT_MS`.                                                                                                                                                                                                                                                                          |
| `src/routes/index.tsx`                              | Lazy import de `ElectorsImportPage`; nueva ruta hija `electors/import` bajo `ManagementLayout` envuelta en `AuthGuard` con `allowedRoles={[USER_ROLES.ADMINISTRATOR]}` (redirect a `management.electors`).                                                                                                                                                                                                                                                                                                                                                               |
| `src/modules/electors/components/ElectorsTable.tsx` | Reemplazar el botón deshabilitado con `Tooltip` del toolbar (`ElectorsTable.tsx:183-187`) por un `Button` con `Upload` + label "Cargar votantes" que navega a `electorsImport` (solo ADMIN). Se elimina el tooltip "Disponible próximamente (Tarea 37)".                                                                                                                                                                                                                                                                                                                 |
| `src/modules/electors/types/elector.dto.ts`         | Añadir `ElectorImportResponse` y `ElectorImportRowErrorDTO`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `src/modules/electors/types/elector.types.ts`       | Añadir dominio `ElectorImportSummary` y `ElectorImportRowError`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `src/modules/electors/mappers/elector.mapper.ts`    | Añadir `toImportSummary(dto)` (mapeo DTO→dominio; sin transformaciones de fecha).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `src/modules/electors/services/elector.service.ts`  | Añadir `importElectors(file: File, onUploadProgress?: (percent: number) => void)` → construye `FormData`, `apiClient.post(API_ENDPOINTS.electors.import, formData, { timeout: ELECTOR_IMPORT_TIMEOUT_MS, onUploadProgress })`, aplica `toImportSummary`.                                                                                                                                                                                                                                                                                                                 |
| `src/modules/electors/services/index.ts`            | Exportar `importElectors`, `validateCsvStructure`, `downloadFailedRows`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/modules/electors/hooks/index.ts`               | Exportar `useElectorsImport`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/modules/electors/components/index.ts`          | Exportar `ElectorImportForm` (y `ElectorImportResult` si se reutiliza).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/modules/electors/types/index.ts`               | Exportar los nuevos tipos DTO y de dominio.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `src/modules/electors/index.ts`                     | Re-exportar página/componentes, hook y servicios nuevos.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/shared/components/ui/file-input.tsx`           | Convertirlo en **dropzone accesible real**: manejadores `onDragOver/onDragLeave/onDrop` en el contenedor (estado `isDragging` con feedback visual), transferir los archivos soltados al `input` oculto vía `DataTransfer` y reusar la misma lógica de validación de tamaño; mostrar nombre/tamaño del archivo seleccionado; `accept` y `aria-describedby`/`aria-invalid` intactos. El `input` `sr-only` mantiene la operación por teclado (Tab + Enter/Espacio abre el selector). Es la única reutilización en producción (hoy solo se usa en `ComponentsShowcasePage`). |
| `src/shared/components/ui/index.ts`                 | Sin cambios (tipos ya exportados); verificar que las props nuevas de `FileInput` no rompan su export.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

No se modifica `DataTable`, `normalize.ts`, ni el resto de `shared/lib/api`. `ADMIN_ONLY_MANAGEMENT_PAGES` no aplica: la página de importación no es un ítem de sidebar.

---

## 5. Flujo de datos

```
ElectorsTable (toolbar ADMIN) → navigate(/management/electors/import)
  └── ElectorsImportPage (usePage, h1, Link volver)
        └── ElectorImportForm (módulo)
              ├── ElectorImportInstructions (plantilla deshabilitada)
              ├── FileInput (dropzone .csv, max 5 MB, acepta foco/teclado)
              ├── csvValidator.validateCsvStructure(file)   [validación de cabeceras]
              ├── useElectorsImport.run(file)
              │     ├── phase 'uploading' (onUploadProgress → %)
              │     ├── phase 'processing'
              │     └── electorService.importElectors(file) → POST /api/v1/electors/import (FormData)
              │           ├── 200 → toImportSummary → ElectorImportResult
              │           ├── 400 → rawMessage (helper local)
              │           ├── 401 → interceptor (redirect login)
              │           └── 403 → gate UI/AuthGuard (nunca debería llegar)
              └── downloadFailedRows(failedRowsUrl) si el backend la provee
```

- `useElectorsImport` no usa TanStack Query (sin test runner en el proyecto; patrón de estado manual como `useElectors.ts`).
- Nota: en el proyecto no hay runner de tests (ver `ARCHITECTURE.md` Testing); la verificación es format + lint + build + matriz manual.
- Tras éxito se mantiene el resumen en pantalla y se ofrece `reset()` (o "Cargar otro archivo") para reiniciar; el listado de votantes se refresca al volver a `/management/electors` (el fetch de `useElectors` ocurre al montar).

---

## 6. Estados y progreso

| Fase                  | UI                                                                                                                      | Annuncio                                          |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| `idle` / `validating` | Dropzone activa; si faltan columnas → `Alert variant="error"` junto al dropzone y submit bloqueado.                     | `role="alert"` para el error.                     |
| `uploading`           | Barra de progreso + porcentaje (contador). Botón de enviar en `isLoading`, dropzone `disabled`.                         | `role="status"` (p. ej. "Subiendo archivo… 45%"). |
| `processing`          | Spinner + "Procesando votantes…" (duración del procesamiento servidor). Interacción deshabilitada (anti double-submit). | `role="status"`.                                  |
| `success`             | `ElectorImportResult` con desglose; toast `notify.success`.                                                             | Resumen en `Alert role="status"`.                 |
| `error` (400/403/red) | `Alert variant="error"` con mensaje; botón reintentar/limpiar.                                                          | `role="alert"`.                                   |

Prevención de duplicados: guardia de busying en el hook (mismo patrón que `useAsyncAction.ts:27-38`), `Button isLoading`/`loadingText`, dropzone deshabilitado durante subida/procesamiento.

---

## 7. Resultados e informe

- Desglose visual `processed` / `created` / `failed` (3 estadísticas, `grid-cols-1 sm:grid-cols-3`, `tabular-nums`, nunca color solo → ícono + texto).
- `failed > 0`: alerta de advertencia/error + lista de errores por fila (p. ej. `<ol>` con "Fila N: mensaje") si `errors[]` está presente.
- Enlace "Descargar registros inválidos" únicamente si `failedRowsUrl` existe (descarga autenticada vía `downloadFailedRows`).
- Si el backend no envía `errors` ni `failedRowsUrl`, la sección de errores por fila simplemente no se renderiza (flujo preparado, no bloqueante).

---

## 8. Accesibilidad (DESIGN_SYSTEM.md §20)

- Dropzone enfocable y operable por teclado: `input` `sr-only` en el tab order + label asociado; drag & drop como mejora progresiva (`isDragging` visible, sin `preventDefault` invasivo al flujo de teclado).
- Errores de validación del archivo: junto al control, `aria-describedby` → mensaje con `role="alert"`, `aria-invalid` en el input, y foco al primer campo inválido si aplica.
- Progreso: `role="status"` (polite) una sola vez por transición de estado (no en cada render ni por píxel de progreso).
- Resumen de resultado: `Alert` con `role="status"` (polite) para el desglose; errores por fila en `role="alert"`.
- Plantilla: botón deshabilitado con `Tooltip` explicativo (patrón ya usado en `ElectorsTable`), `aria-disabled` nativo de `<button disabled>`.
- Página: `usePage` con título "Cargar votantes", un único `h1`, sin saltos de jerarquía, `<main>` único provisto por `ManagementLayout`.
- Barra de progreso con `role="progressbar"` `aria-valuemin/max/now` si se usa el elemento nativo `<progress>` (anunciable); en su defecto, texto de estado.
- Checklist §20.15 completo antes de cerrar; `npm run lint` (incluye `eslint-plugin-jsx-a11y`).

---

## 9. Responsive

- Página de una columna en móvil; instrucciones colapsables en cards; dropzone a ancho completo (min-height táctil ≈ 44 px).
- Estadísticas del resumen: 1 columna en `<sm`, 3 en `sm+`.
- Lista de errores: contenedor con `max-h` + scroll vertical (patrón modular), legible en 375 px.
- Componentes base usados ya son responsive (Button, Alert, Modal no aplica, Field).

---

## 10. Verificación

`npm install` (nuevas deps) → `npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

1. Botón "Cargar votantes" (solo ADMIN) navega a `/management/electors/import`; AUDITOR no ve el botón y el acceso directo a la URL redirige a la lista.
2. Instrucciones y tabla de columnas legibles; botón de plantilla deshabilitado con tooltip.
3. Selección por clic y por teclado (Tab + Enter); drag & drop de archivo aplica selección; feedback visual al arrastrar.
4. Extensiones/tipos no CSV → error; archivo > 5 MB → error (mensaje del `FileInput`).
5. CSV sin columnas requeridas → `Alert` listando ausentes y submit bloqueado; CSV válido → pasa.
6. Submit: barra de progreso sube con `onUploadProgress`; luego "Procesando…"; botón/dropzone deshabilitados (doble clic no duplica el envío).
7. `200` → resumen `processed/created/failed` correcto, anunciado; toast de éxito.
8. Respuesta con `errors[]` → lista de filas; con `failedRowsUrl` → enlace descarga inválidos funcional (blob con auth).
9. `400` → mensaje del backend (Missing CSV file / inválidos); `401` → redirect; `403` → bloqueado por rol.
10. `reset()` ("Cargar otro archivo") reinicia el flujo; volver a `/management/electors` muestra la lista actualizada.
11. Teclado/lector de pantalla: anuncios de estado/progreso sin duplicación, `role="alert"` en errores, foco visible en dropzone/plantilla/resultado.
12. Responsive ~375 px y desktop: instrucciones, dropzone, estadísticas y errores legibles.

---

## 11. Notas e inconsistencias detectadas

1. **Columnas CSV provisionales**: derivadas del DTO de `GET /api/v1/electors`. Deben revalidarse contra la especificación del backend; el cambio se limita a `ELECTOR_CSV_REQUIRED_COLUMNS` y los textos de `ElectorImportInstructions`.
2. **Endpoint de plantilla**: sin definir; el botón queda deshabilitado. Cuando exista, añadir `API_ENDPOINTS.electors.templateCsv` y conectar el botón (descarga blob autenticada, mismo patrón que `downloadFailedRows`).
3. **Errores por fila / descarga de inválidos**: condicionales; el contrato oficial (200) solo define contadores. Los campos `errors`/`failedRowsUrl` se tipan como opcionales para no romper el contrato actual.
4. **`normalize.ts` mapea `400` a "unexpected"** (no hay caso 400 en `genericMessageForStatus`). Se resuelve localmente en el módulo mostrando `rawMessage`; no se modifica `shared/lib/api` para no ampliar el alcance.
5. **Timeout global 10 s (axios.ts:25)**: insuficiente para procesar 5.000+ registros; se sobrescribe por request. Si el backend migra a procesamiento asíncrono (job + polling), el flujo requiere revisión futura.
6. **`FileInput` hoy sin drag & drop real**: el texto "or drag and drop" es declarativo; se implementa el drop real en esta tarea. Solo se usa en `ComponentsShowcasePage`, por lo que el cambio es de bajo riesgo y reusable.
7. **`status` y `identificationNumber` excluidos** del CSV: `status` lo deriva el backend; `identificationNumber` no existe en el DTO de votantes (solo en candidatos). Si el backend lo requiere, añadir la columna a la constante da soporte sin refactor.
