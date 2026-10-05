# Tarea 180 — Descarga de la plantilla CSV para carga masiva de votantes

> Branch: `feat/ts-180-descargar-plantilla-csv-votantes`
> Scope: activar el botón "Descargar plantilla CSV" de `ElectorImportInstructions.tsx` (deshabilitado desde la Tarea 138, §1 y nota 2) contra `GET /api/v1/electors/template/csv`, descarga binaria autenticada vía `apiClient`, con nombre de archivo desde `Content-Disposition` y fallback, estado de carga, toasts y parseo de errores en formato blob.

---

## 1. Decisiones

| Tema                               | Decisión                                                                                                                                                                                                                                                                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoint                           | `GET /api/v1/electors/template/csv` como `API_ENDPOINTS.electors.templateCsv` en `src/shared/config/constants.ts`. Sin parámetros ni body.                                                                                                                                                                                |
| Cliente HTTP                       | `apiClient.get<Blob>(url, { responseType: 'blob' })` (Axios). Se conserva el header de auth vía interceptor de request (`axios.ts:36`) y `withCredentials`.                                                                                                                                                               |
| Ubicación del servicio             | `downloadTemplateCsv()` en `src/modules/electors/services/import-download.ts`, junto al `downloadFailedRows` existente. Sin servicio nuevo ni hook nuevo.                                                                                                                                                                 |
| Helper de descarga                 | Se **promueven a `shared`** las utilidades genéricas de descarga en el nuevo `src/shared/utils/download.ts`; `import-download.ts` deja de tener su copia privada.                                                                                                                                                         |
| Nombre del archivo                 | Se parsea `Content-Disposition` (`filename*` con prioridad sobre `filename`) y, si no está disponible, se usa el fallback `ELECTOR_CSV_TEMPLATE_FILE_NAME = 'plantilla_carga_votantes.csv'`.                                                                                                                              |
| Errores con `responseType: 'blob'` | Helper **local del módulo**: el interceptor de respuesta de `axios.ts:44` reemplaza el `AxiosError` por un `ApiError` y descarta el cuerpo, por lo que la petición de plantilla se lanza con `validateStatus: () => true` y el servicio inspecciona `status` + cuerpo blob. No se modifica `shared/lib/api/normalize.ts`. |
| `401`                              | Se invoca `handleUnauthorized()` (exportado en `@/shared/lib/api`) desde el servicio para replicar la invalidación de sesión + redirección que hace el interceptor.                                                                                                                                                       |
| `403` / `500`                      | Se lee el cuerpo blob (`blob.text()` + `JSON.parse`), se toma `message`/`code` y se construye el `ApiError` con `buildError('business', message, { status, code, rawMessage })`. Si el cuerpo no es JSON, se usa `ERROR_MESSAGES.forbidden` / `ERROR_MESSAGES.server`.                                                    |
| Error de red/timeout               | Se delega en `normalizeError` (ya exportado en `@/shared/lib/api`) sobre el `AxiosError` capturado.                                                                                                                                                                                                                       |
| Estado de carga                    | `useAsyncAction` (`src/shared/hooks/useAsyncAction.ts`) con `isLoading` + guardia anti doble clic (mismo patrón que `ElectorImportResult.tsx:51`). No se usa TanStack Query: el módulo `electors` mantiene estado manual.                                                                                                 |
| Feedback                           | `notify.success` con el nombre de archivo resuelto (el servicio devuelve `Promise<string>`) y `notify.error` con título en español + mensaje del backend.                                                                                                                                                                 |
| ARIA                               | `Button` ya aplica `aria-disabled` y `aria-busy` (`button.tsx:62-63`); no se añaden atributos redundantes (§20.9). Se retira el `Tooltip` "Disponible próximamente".                                                                                                                                                      |
| Timeout                            | `30_000` ms como constante local `DOWNLOAD_TIMEOUT_MS` en `import-download.ts`, reutilizada por ambas descargas (el default global de 10 s queda sobrescrito).                                                                                                                                                            |

---

## 2. Contrato backend

`GET {VITE_API_URL}/api/v1/electors/template/csv`

| Status | Respuesta                                                | Tratamiento en el frontend                                                                                        |
| ------ | -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `200`  | `text/csv` binario + `Content-Disposition` (recomendado) | Se descarga con el nombre del header; si el header no es legible (CORS), fallback `plantilla_carga_votantes.csv`. |
| `401`  | JSON de error                                            | `handleUnauthorized()` + `ApiError` 401; el toast no llega a mostrarse porque hay redirección.                    |
| `403`  | JSON de error ("Requires ADMINISTRATOR role")            | `ApiError` 403 con mensaje del backend → toast. La ruta ya está gateada por `AuthGuard` + `ADMINISTRATOR`.        |
| `500`  | JSON de error                                            | `ApiError` 500 con mensaje del backend → toast.                                                                   |

> El endpoint no está documentado en este repositorio (solo en la nota 2 del plan 138 como pendiente). El path, el nombre del header y el fallback se identiques a lo definido en el enunciado de la tarea.

---

## 3. Archivos

### 3.1 Nuevos

| Ruta                           | Responsabilidad                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/utils/download.ts` | Utilidades genéricas de descarga de archivos. `triggerBrowserDownload(blob: Blob, fileName: string): void` (createObjectURL → `<a>` dinámico → `click()` → `remove()` → `revokeObjectURL`, lógica trasladada desde `import-download.ts:3-12`) y `fileNameFromContentDisposition(headerValue: string \| undefined, fallback: string): string` (prioriza `filename*=UTF-8''…` con `decodeURIComponent`, luego `filename="…"`, sanea separadores de ruta, fuerza extensión `.csv` si falta y devuelve el fallback si no obtiene nada). Sin imports de `modules/`. |

> `src/shared/utils/` no tiene barrel; los demás archivos se importan por ruta directa (`@/shared/utils/cn`). Se mantiene ese patrón.

### 3.2 Modificados

| Ruta                                                            | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`                                | Añadir `API_ENDPOINTS.electors.templateCsv = '/api/v1/electors/template/csv'` y `ELECTOR_CSV_TEMPLATE_FILE_NAME = 'plantilla_carga_votantes.csv'` (junto a las constantes `ELECTOR_CSV_*`/`ELECTOR_IMPORT_TIMEOUT_MS`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/modules/electors/services/import-download.ts`              | 1) Eliminar el helper privado `triggerBrowserDownload` e importar `triggerBrowserDownload` y `fileNameFromContentDisposition` desde `@/shared/utils/download` (reutilizado por `downloadFailedRows`, cuyo comportamiento de errores **no** cambia). 2) Añadir la constante local `DOWNLOAD_TIMEOUT_MS = 30_000`. 3) Añadir `downloadTemplateCsv(): Promise<string>`: request con `responseType: 'blob'`, `validateStatus: () => true` y `timeout`; si `status === 401` → `handleUnauthorized()` y error 401; si `status >= 400` → leer el blob, parsear JSON y lanzar `buildError('business', …)` con `status`/`code`/`rawMessage` (fallback a `ERROR_MESSAGES`); si `blob.size === 0` → error explícito de descarga vacía; en éxito, resolver el nombre con `fileNameFromContentDisposition(response.headers['content-disposition'], ELECTOR_CSV_TEMPLATE_FILE_NAME)`, llamar a `triggerBrowserDownload` y devolver el nombre. 4) `try/catch` que re-lanza `ApiError` sin tocar y normaliza el resto con `normalizeError`. |
| `src/modules/electors/components/ElectorImportInstructions.tsx` | Quitar el `Tooltip label="Disponible próximamente"` y el `disabled` del botón. Añadir `useAsyncAction` que invoque `downloadTemplateCsv`: `onSuccess: (fileName) => notify.success('Plantilla CSV descargada', \`Se descargó el archivo ${fileName}.\`)`y`onError: (error) => notify.error('No se pudo descargar la plantilla', error.message)`. El `Button`pasa a`isLoading={download.isLoading}`+`loadingText="Descargando…"`, `size="md"`y`className="w-full sm:w-auto"`(objetivo táctil de 44 px, §19.3/§20.12); conserva`variant="secondary"`, icono `Download`y el texto "Descargar plantilla CSV". Imports: se retiran`Tooltip`; se añaden `notify`(de`@/shared/components/ui`), `useAsyncAction`y`downloadTemplateCsv`(de`../services`).                                                                                                                                                                                                                                                                            |
| `src/modules/electors/services/index.ts`                        | Exportar `downloadTemplateCsv` junto a `downloadFailedRows`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/modules/electors/index.ts`                                 | Añadir `downloadTemplateCsv` al re-export de `./services`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

No se modifican: `shared/lib/api/normalize.ts`, `shared/lib/api/axios.ts`, `shared/lib/api/auth401.ts`, `shared/components/ui/button.tsx`, `ElectorImportForm.tsx`, `ElectorImportResult.tsx`, `ElectorsImportPage.tsx`, `src/routes/index.tsx` (la ruta ya está registrada y gateada por rol).

---

## 4. Flujo de datos

```
ElectorImportInstructions (useAsyncAction)
  └── download.run()
        └── downloadTemplateCsv()                       [import-download.ts]
              ├── apiClient.get(templateCsv, { responseType: 'blob', validateStatus: () => true })
              │     ├── request interceptor → Authorization: Bearer <token>
              │     ├── 200 → blob + headers
              │     ├── 401 → handleUnauthorized() → ApiError(401)
              │     └── 4xx/5xx → blob → blob.text() → JSON → buildError('business', …)
              ├── fileNameFromContentDisposition(headers['content-disposition'], ELECTOR_CSV_TEMPLATE_FILE_NAME)
              ├── triggerBrowserDownload(blob, fileName)   [@/shared/utils/download]
              │     └── URL.createObjectURL → <a download> → click → remove → URL.revokeObjectURL
              └── Promise<string> fileName
        ├── onSuccess → notify.success('Plantilla CSV descargada', `Se descargó el archivo ${fileName}.`)
        └── onError   → notify.error('No se pudo descargar la plantilla', error.message)
```

El botón permanece habilitado durante una importación en curso (`uploading`/`processing`): la descarga es de solo lectura e independiente del flujo de importación.

---

## 5. Manejo de errores

| Escenario                     | Detalle                                                                                                                                                                                |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cuerpo JSON en respuesta blob | `message` (o `data.message`) + `code` del backend → `ApiError.rawMessage`; el toast muestra ese texto. Coherente con el flujo de importación existente (`useElectorsImport.ts:18-25`). |
| Cuerpo no JSON / texto plano  | `ERROR_MESSAGES.forbidden` (403) / `ERROR_MESSAGES.server` (5xx) / `ERROR_MESSAGES.unexpected`. Sin `JSON.parse` sin try/catch.                                                        |
| Sin red / timeout             | `normalizeError` → `ERROR_MESSAGES.network` / `.timeout` (mensajes ya en `shared/config/constants.ts`).                                                                                |
| Blob vacío en 200             | Error explícito: no se dispara ninguna descarga; el toast informa que el archivo llegó vacío.                                                                                          |
| Doble clic                    | `useAsyncAction` ignora ejecuciones mientras `loadingRef` está activo; `Button` queda `disabled` por `isLoading`.                                                                      |

`buildError`, `normalizeError`, `isApiError` y `handleUnauthorized` ya están exportados por `@/shared/lib/api`; no se requiere ninguna firma nueva en `shared`.

---

## 6. Accesibilidad y responsive

- El estado de descarga lo comunica el propio `Button`: `disabled` nativo + `aria-disabled` + `aria-busy` (`button.tsx:59-63`) y `Spinner` con `loadingText="Descargando…"` (§16.1). No se agregan atributos ARIA manuales (§20.9).
- El botón es un `<button type="button">` nativo: operable con Tab + Enter/Espacio, con foco visible (`focus-visible:ring-2` en `baseClasses`) y nombre accesible "Descargar plantilla CSV" (§20.2, §20.3, §20.4).
- Se elimina el `Tooltip` que envolvía un control deshabilitado; el `Button` queda como control real, sin `role="tooltip"` ni `aria-describedby` colgando.
- Sin `aria-live` nuevo: el anuncio de éxito/error va por toast (§14.2, §20.9) y el estado de carga es visual + `aria-busy`.
- Responsive: `w-full sm:w-auto` y `size="md"` (44 px) garantizan un objetivo táctil adecuado en móvil; el contenedor `space-y-2` y el `Note` informativo no cambian (§19).
- La descarga es una acción secundaria de la vista: no compite visualmente con "Importar votantes" (`variant="primary"`, §1.6).

---

## 7. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

1. ADMIN en `/management/electors/import`: el botón "Descargar plantilla CSV" está habilitado, sin tooltip, y descarga el archivo.
2. Clic: el botón muestra spinner + "Descargando…", `aria-busy="true"`; el doble clic no dispara dos peticiones.
3. Nombre: con `Content-Disposition` expuesto usa el nombre del backend; sin el header (o con `Access-Control-Expose-Headers` ausente) descarga como `plantilla_carga_votantes.csv`.
4. Toast de éxito con el nombre real del archivo descargado.
5. `403` (sesión con rol no autorizado) → toast con el mensaje del backend; ningún archivo se descarga.
6. `500` → toast con el mensaje del backend; ningún archivo se descarga.
7. `401` → sesión limpiada y redirección al login (mismo comportamiento que el resto de endpoints).
8. Backend caído / timeout → toast con el mensaje de red o timeout de `ERROR_MESSAGES`.
9. El archivo descargado se abre y contiene el encabezado con las columnas de `ELECTOR_CSV_REQUIRED_COLUMNS`.
10. Flujo de importación completo sigue funcionando: `downloadFailedRows` ("Descargar registros inválidos") no se rompe tras mover el helper a `shared`.
11. Teclado y lector de pantalla: activación por teclado, foco visible, sin anuncios duplicados.
12. Responsive ~375 px y desktop: botón a ancho completo en móvil y alineado a la izquierda en escritorio.

---

## 8. Notas y riesgos

1. **`validateStatus: () => true` es necesario para leer el cuerpo del error.** El interceptor de `axios.ts:44` normaliza y reemplaza el `AxiosError`, de modo que el cuerpo blob se pierde y `normalizeError` acaba siempre en el mensaje genérico por status (`normalize.ts:71-81,146-167`). Desactivar el rechazo para esta única petición y tratar el status en el servicio es lo que permite mostrar el mensaje real del backend sin tocar `shared`. Efecto secundario: el `devWarn` de `normalize.ts` no se emite en este camino (el error queda visible en el toast).
2. **`Content-Disposition` puede no ser legible.** Con `withCredentials: true` y API cross-origin, Axios solo expone el header si el backend envía `Access-Control-Expose-Headers: Content-Disposition`. Por eso el fallback es obligatorio y el plan no depende de esa configuración. Si el backend no lo envía, el nombre final será siempre `plantilla_carga_votantes.csv`.
3. **Mensajes del backend en inglés.** El contrato de error del backend está en inglés y así se muestra (igual que el `rawMessage` de la Tarea 138); el título del toast y la UI permanecen en español. No se añaden traducciones nuevas.
4. **`downloadFailedRows` conserva su comportamiento actual.** Solo se extrae el helper de descarga a `shared`; su flujo de errores (mensaje genérico ante fallo) queda fuera del alcance de esta tarea.
5. **Endpoint no verificado contra el backend desde este repositorio.** Si el path real difiere de `/api/v1/electors/template/csv`, el único cambio necesario es la constante en `constants.ts`.
6. **Promoción a `shared/utils/download.ts`:** el archivo no importará nada de `modules/` (regla de capas de `ARCHITECTURE.md`); queda disponible para futuras descargas de otros módulos (candidatos, reportes) sin duplicar lógica.
