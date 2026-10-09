# Tarea 142 — Paso 2 del wizard de elección: selección de candidatos

## 1. Decisiones confirmadas (con producto/backend)

| Tema | Decisión |
|---|---|
| Flujo | **Alta/baja inmediata, un candidato a la vez**: cada candidato activo tiene botón «Agregar» (con `ConfirmDialog`) → `POST /api/v1/candidacies`; los ya asociados tienen «Quitar» (con `ConfirmDialog` destructivo) → `DELETE /api/v1/elections/{electionId}/candidacies/{candidacyId}`. No hay envío en lote al avanzar. |
| Contrato alta | `POST /api/v1/candidacies` body `{ electionId, candidateId }` → `201 { id, electionId, candidateId, positionNumber, imageUrl, createdAt }`. Errores: `400` datos inválidos, `401` auth, `403` requiere ADMIN, `404` elección/candidato no existe, `409` candidatura duplicada o elección no `PENDING`. |
| Contrato baja | `DELETE /api/v1/elections/{electionId}/candidacies/{candidacyId}` → `204`. Errores: `400`, `401`, `403`, `404`, `409` (elección no pendiente; no se puede quitar). |
| Precarga | Al entrar al paso se lee `candidacies` de `GET /api/v1/elections/{id}` (ya tipado en esta tarea) y se mapea `candidacy.id → candidate.id`. |
| «Siguiente» / «Guardar y salir» | Ambas acciones habilitadas en el Paso 2. Como las candidaturas ya están persistidas en el servidor, «Siguiente» solo avanza (`goToStep(2)`) y «Guardar y salir» persiste el Paso 1 (PATCH, patrón actual) y sale. El Paso 3 sigue siendo placeholder con «Siguiente» deshabilitado. |
| Búsqueda/paginación | Listado paginado contra backend (`page`/`limit`) con filtros **nombre** y **studentCode**. `studentCode` se envía como query param; el backend no expone filtro por nombre → **el filtro de nombre se aplica en cliente sobre la página cargada** (limitación asumida, ver §6). |
| Mínimo de candidatos | Sin validación de mínimo en esta tarea (la hará el backend en un paso posterior). |
| Import entre módulos | Permitido importar `getCandidates` y tipos desde `@/modules/candidates` (excepción confirmada a `docs/ARCHITECTURE.md` L148). |
| Desmarcar precargados | Permitido, con efecto real: ejecuta el `DELETE`. |
| sessionStorage | **No se amplía** `ElectionWizardDraft.values`: el estado de candidaturas vive en el servidor; solo se conserva `currentStep` existente. |

## 2. Archivos a crear

### `src/modules/elections/components/ElectionCandidaciesStep.tsx`
Componente del Paso 2 (sustituye al placeholder en ese índice). Props: `{ electionId: string; disabled: boolean }`.

- **Nota informativa** superior: `Note variant="info"` — «Solo puedes agregar candidatos creados previamente en el módulo de administración de candidatos.»
- **Filtros**: `FilterInput` (nombre) + `Input` (`hideLabel`, label «Código de estudiante») con debounce 300 ms (reutilizar la constante/estilo de `useCandidates`). Reset a página 1 al filtrar.
- **Contador**: «X candidatos agregados» con `tabular-nums` y región `role="status" aria-live="polite"` (único anuncio del paso; no anunciar cada alta/baja individual).
- **Lista**: `<ul>` de `<li>` con tarjeta/fila responsiva (`grid`/`sm:flex`): nombre completo, código de estudiante, y acción:
  - No asociado → `Button` «Agregar» → abre `ConfirmDialog` (`title` «Agregar candidato», descripción con el nombre, `confirmLabel` «Agregar») → `addCandidacy` → al confirmar: cierre, `notify.success` y refresco del contador.
  - Asociado → `Badge variant="success"` «Agregado» + `Button` variant `secondary`/destructivo «Quitar» → `ConfirmDialog destructive` (`confirmLabel` «Quitar`) → `removeCandidacy`.
  - `disabled` global de las acciones cuando `disabled` (elección no `PENDING`) o durante la mutación (`isLoading` del diálogo activo).
- **Estados**:
  - Carga inicial: 4–6 filas de `Skeleton` dentro de `role="status" aria-live="polite"` + `sr-only` «Cargando candidatos…».
  - Error de listado: `Alert variant="error"` + `Button` «Reintentar».
  - **Sin candidatos activos en el sistema** (total 0 y sin filtros): `EmptyState` con título «No hay candidatos activos», descripción e `action` = `Link` a `ROUTES.protected.management.candidates` con `Button` «Ir a candidatos».
  - **Sin resultados con filtros**: `EmptyState` «Sin resultados» + botón «Limpiar filtros».
- **Errores de alta/baja**: `Alert variant="error" role="alert"` fijo en el paso con mensaje mapeado desde `ApiError` (§4); el diálogo se cierra solo si la operación tuvo éxito.
- Responsive: lista a una columna en móvil; filtros `grid-cols-1 sm:flex`; targets ≥ 44 px (los `Button`/`Input` del design system ya lo cumplen).

### `src/modules/elections/hooks/useElectionCandidacies.ts`
Estado de las candidaturas de la elección.

- `useElectionCandidacies(electionId: string | undefined, initialCandidacies?: ElectionCandidacy[])`
  - Al montar (y con `electionId`): si `initialCandidacies` viene del `GET` ya hecho en modo resume, úsalo sin petición extra; en modo create hace `getElection(electionId)` y toma `candidacies`.
  - Expone: `candidacies`, `isLoading`, `error`, `reload`, `addCandidacy(candidateId): Promise<boolean>`, `removeCandidacy(candidacyId): Promise<boolean>` (usan `useAsyncAction`/`try-catch` + `normalizeError`; devuelven `false` y exponen `lastError` para el `Alert` del paso).
  - Tras alta/baja exitosa actualiza la lista local (alta con el `201` devuelto; baja eliminando el item).

### `src/modules/elections/hooks/useWizardCandidates.ts`
Listado paginado de candidatos activos para el paso (no reutilizar `useCandidates`: escribe `page`/`limit` en la URL vía `useSearchParams`, lo que contaminaría la ruta del wizard).

- Estado local: `filters { name, studentCode }`, `debouncedFilters` (300 ms), `page` (default 1), `limit` (const `10`), `candidates`, `total`, `totalPages`, `isLoading`, `error`, `reload`.
- Efecto de fetch con flag de cancelación: `getCandidates({ studentCode, programCode: '', status: 'ACTIVE' }, page, limit)` (importado desde `@/modules/candidates`); reset a `page=1` al cambiar filtros; si `page > totalPages` corregir a la última.
- Aplicación del filtro `name` en cliente sobre `candidates` de la página actual (`includes` sobre `firstName`/`lastName` insensible a mayúsculas) — el total/paginación reflejan el backend, no el filtro de nombre (documentado en §6).

## 3. Archivos a modificar

| Archivo | Cambio |
|---|---|
| `src/modules/elections/components/ElectionWizard.tsx` | 1) Restaurar `createdId` inicial desde el borrador (`draft?.electionId ?? null`; requiere declarar el hook del borrador antes del `useState` de `createdId`) para que el Paso 2 tenga `electionId` tras un F5 en `/elections/new`. 2) Renderizar `<ElectionCandidaciesStep electionId={targetId} disabled={!isEditable} />` cuando `currentStep === CANDIDACIES_STEP_INDEX`, manteniendo `ElectionWizardPlaceholder` solo para el Paso 3. 3) Habilitar botones en el Paso 2: «Siguiente» → si `currentStep === CANDIDACIES_STEP_INDEX` llama a `goToStep(currentStep + 1)` (sin pasar por el `handleSubmit` del Paso 1; rama el callback con guard por paso) y se deshabilita solo en el Paso 3; «Guardar y salir» visible en el Paso 2 reutilizando el `run(values, 'exit')` actual. 4) Durante la mutación del Paso 2 no bloquear «Atrás». |
| `src/modules/elections/election.constants.ts` | `export const CANDIDACIES_STEP_INDEX = 1` (junto a `BASIC_INFO_STEP_INDEX`). |
| `src/modules/elections/types/election.dto.ts` | Tipar en `ElectionDetailDTO` el campo `candidacies: CandidacyDTO[]` (quitar el comentario de «no tipados») y añadir `CandidacyDTO { id, positionNumber, imageUrl: string \| null, createdAt, candidate: { id, firstName, lastName } }`. |
| `src/modules/elections/types/election.types.ts` | `ElectionCandidacy { id: string; candidateId: string; positionNumber: number; imageUrl: string \| null; createdAt: Date }` y `ElectionDraft.candidacies: ElectionCandidacy[]`. Exportar desde `types/index.ts`. |
| `src/modules/elections/mappers/election.mapper.ts` | En `toDraft` mapear `dto.candidacies` → `ElectionCandidacy[]` (defensivo: `dto.candidacies ?? []`; exponer también `toCandidacies(dto)` si el hook de create solo necesita ese campo). |
| `src/modules/elections/services/election.service.ts` (o `candidacy.service.ts` nuevo en `services/`) | `createCandidacy(electionId, candidateId): Promise<CandidacyDTO>` → `POST ${API_ENDPOINTS.candidacies.root}`; `deleteCandidacy(electionId, candidacyId): Promise<void>` → `DELETE ${API_ENDPOINTS.elections.root}/{electionId}/candidacies/{candidacyId}`. Exportar desde `services/index.ts`. |
| `src/shared/config/constants.ts` | 1) `API_ENDPOINTS.candidacies = { root: '/api/v1/candidacies' }`. 2) Nuevas claves en `ERROR_MESSAGES`: `candidacyInvalidData`, `candidacyRequiresAdmin`, `candidacyNotFound`, `candidacyConflict` (409: duplicada o elección no pendiente) y `candidacyDeleteConflict` (409 al quitar) o reutilizar una sola clave 409 si el mensaje del backend es genérico. |
| `src/modules/elections/components/index.ts`, `hooks/index.ts` | Exportar los nuevos componentes/hooks. |
| `src/modules/elections/components/ElectionWizardPlaceholder.tsx` | Sin cambios funcionales; queda exclusivamente para el Paso 3 (verificar que la copia «Este paso se habilitará en una tarea posterior» siga siendo correcta). |

No se elimina ningún archivo.

## 4. Manejo de errores (mapeo `ApiError → ERROR_MESSAGES`)

| Status | Alta (`POST /candidacies`) | Baja (`DELETE …/candidacies/{id}`) |
|---|---|---|
| 400 | `candidacyInvalidData` | `candidacyInvalidData` |
| 403 | `candidacyRequiresAdmin` | `candidacyRequiresAdmin` |
| 404 | `candidacyNotFound` | `candidacyNotFound` |
| 409 | `candidacyConflict` | `candidacyDeleteConflict` |
| otro | `error.message` | `error.message` |

Los errores se muestran en el `Alert role="alert"` del paso (patrón del `Alert` de error del wizard); el `ConfirmDialog` permanece abierto solo si falla, para reintentar o cancelar. No se replica validación de negocio en frontend.

## 5. Accesibilidad y responsive

- Filas en `<ul>`/`<li>` semánticos; cada acción es un `Button` nativo con texto visible (navegable con Tab, foco `ring-primary-500` del design system).
- Contador en región `role="status" aria-live="polite"` (un solo anuncio vivo en el paso; DS §20.9).
- `ConfirmDialog` existente ya gestiona `useFocusTrap`, Escape y restauración de foco (DS §20.11).
- `EmptyState`/`Note`/`Alert` ya llevan `role="status"`/`role="alert"` apropiados.
- Iconos `aria-hidden="true"`; estado comunicado por texto + icono, nunca solo color (DS §4.5).
- Móvil: filtros apilados, tarjetas a una columna, targets ≥ 44 px (DS §19.3); escritorio: fila con nombre/código/acción alineados (`sm:flex sm:justify-between`).

## 6. Supuestos y riesgos abiertos

1. **Filtro por nombre**: el backend no acepta parámetro de nombre → se filtra en cliente sobre la página cargada. Si producto espera resultados globales por nombre, hay que confirmar un query param con backend.
2. **Doble `GET /elections/{id}`** en modo resume: se evita pasando `initialCandidacies` desde `useElection` al hook del paso; verificar que `useElection` ya tenga el dato en el primer render del paso.
3. **F5 en el Paso 2 en modo create**: corregido con el reintento de `createdId` desde el borrador (§3.1); sin ese fix `targetId` sería `undefined` y el `POST /candidacies` no tendría `electionId`.
4. La selección múltiple con checkboxes del enunciado original queda **sustituida** por alta/baja inmediata con confirmación (decisión del usuario); el contador pasa a ser de «agregados», no de «seleccionados».

## 7. Verificación

1. `npm run lint` (incluye `jsx-a11y`).
2. `npm run build` (`tsc -b`) — tipos estrictos.
3. Manual en `/management/elections/new`: Paso 1 → «Siguiente» → Paso 2 lista solo `status=ACTIVE`; agregar con confirmación; refrescar (F5) y comprobar precarga desde `candidacies`; quitar con confirmación; errores 409/404 visibles; empty state sin candidatos activos con enlace a `/management/candidates`; navegación por teclado y anuncio del contador con lector de pantalla; vista móvil/tablet/escritorio.
4. Modo resume (`/management/elections/:id/edit`): estado no `PENDING` → acciones deshabilitadas con la alerta existente del wizard.
