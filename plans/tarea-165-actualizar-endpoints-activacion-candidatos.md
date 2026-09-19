# Tarea 165 — Actualizar la integración de los endpoints de activación y desactivación de candidatos

> Sustituye el contrato previo de la Tarea 132 (`DELETE /api/v1/candidates/{id}`
> y `PATCH /api/v1/candidates/{id}/reactivate`) por los nuevos endpoints
> `PATCH /api/v1/candidates/{id}/desactive` (204) y
> `PATCH /api/v1/candidates/{id}/active` (200 con el candidato actualizado).

---

## 1. Decisiones confirmadas

| Tema                 | Decisión                                                                                                                                                                                                                                                                              |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Desactivar           | `PATCH /api/v1/candidates/{id}/desactive`, respuesta **204 No Content** (sin cuerpo). `deactivateCandidate(id): Promise<void>` (éxito = resolución del `apiClient`; axios ya resuelve 204 sin cuerpo).                                                                                |
| Activar              | `PATCH /api/v1/candidates/{id}/active`, respuesta **200 OK** con el objeto `Candidate` actualizado. `activateCandidate(id): Promise<Candidate>` (mapea el DTO a dominio). Se elimina el endpoint previo `/reactivate`.                                                                |
| Naming               | Se renombra `reactivateCandidate` → `activateCandidate` (alineado con el endpoint `/active` y la etiqueta de UI "Activar"). El tipo `StatusAction` del diálogo pasa de `'reactivate'` a `'activate'`.                                                                                 |
| Parseo de respuestas | El 204 se consume como `void`; el 200 se parsea en el servicio con un extractor defensivo del DTO (bare object o envoltura `{ data: ... }`), igual que `toDtoList` en el GET. No se modifica `axios.ts` ni `normalize.ts`.                                                            |
| 409 en activación    | "El candidato ya se encuentra en estado ACTIVE." → `ERROR_MESSAGES.candidateAlreadyActive` (ya existente).                                                                                                                                                                            |
| 409 en desactivación | Se mantiene el mapeo defensivo de la Tarea 132: restricción por elección activa → `ERROR_MESSAGES.candidateInActiveElection`. ⚠️ Contrato a confirmar con el backend; el mapeo por `code` (`CANDIDATE_STATUS_ERROR_MESSAGES`) sigue siendo la vía definitiva.                         |
| 400 / 403 / 404      | Nuevos mensajes específicos en `ERROR_MESSAGES` (español): `candidateInvalidIdFormat`, `candidateRequiresAdmin`, `candidateNotFound`. El 401 queda fuera del helper: lo resuelve el interceptor (clear + redirect).                                                                   |
| Refresco             | **Sin actualización optimista** (patrón Tarea 132): éxito → cerrar diálogo + `notify.success` + `onSuccess()` → `reload()` de `useCandidates`. El `Candidate` devuelto por `activateCandidate` queda disponible vía `useAsyncAction.data` para la futura vista de detalle (Tarea 34). |
| Vista de detalle     | No existe aún ("Ver detalle" deshabilitado, `CandidatesTable.tsx:40-48`). La actualización reactiva aplica hoy a la lista mediante `reload()`; cuando llegue la Tarea 34 consumirá el mismo `reload()` o el candidato devuelto.                                                       |
| Carga / doble envío  | Sin cambios: `useAsyncAction` (anti doble submit) + `ConfirmDialog isLoading` + `loadingText` ("Desactivando…" / "Activando…") ya implementados.                                                                                                                                      |

## 2. Archivos

### Modificados

| Archivo                                                              | Cambio                                                                                                                                                                                                                                                                                                                                    |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/services/candidate.service.ts`               | `deactivateCandidate(id)` → `apiClient.patch(\`${root}/${id}/desactive\`)`(sigue`Promise<void>`). Renombrar `reactivateCandidate`→`activateCandidate(id): Promise<Candidate>`→`apiClient.patch`variante de un solo candidato (extraer DTO con envoltura defensiva`CandidateDTO \| { data?: CandidateDTO }`) y `candidateMapper.toDomain`. |
| `src/modules/candidates/services/index.ts`                           | Re-exportar `activateCandidate` en lugar de `reactivateCandidate`.                                                                                                                                                                                                                                                                        |
| `src/modules/candidates/index.ts`                                    | Idem en el barrel del módulo.                                                                                                                                                                                                                                                                                                             |
| `src/modules/candidates/components/CandidateStatusConfirmDialog.tsx` | `StatusAction = 'deactivate' \| 'activate'`; importar y llamar `activateCandidate`; `action = candidate.status === 'ACTIVE' ? 'deactivate' : 'activate'`. Extender `statusActionErrorMessage` con los mapeos 400/403/404/409 (ver §3). El texto de éxito "Candidato activado" se conserva.                                                |
| `src/shared/config/constants.ts`                                     | Añadir a `ERROR_MESSAGES`: `candidateInvalidIdFormat` ("Formato de identificador inválido."), `candidateNotFound` ("El candidato no fue encontrado."), `candidateRequiresAdmin` ("Debes tener rol de administrador para realizar esta acción."). Conservar `candidateAlreadyActive` y `candidateInActiveElection`.                        |

Nada se crea ni se elimina.

## 3. Mapeo de errores en `CandidateStatusConfirmDialog`

`statusActionErrorMessage(action, error): string` — orden de precedencia:

1. Si `error.code` está presente y existe en `CANDIDATE_STATUS_ERROR_MESSAGES` (map local, se mantiene como vía por `code`), usarlo.
2. `status === 409`:
   - `activate` → `ERROR_MESSAGES.candidateAlreadyActive`.
   - `deactivate` → `ERROR_MESSAGES.candidateInActiveElection`.
3. `status === 400` → `ERROR_MESSAGES.candidateInvalidIdFormat`.
4. `status === 403` → `ERROR_MESSAGES.candidateRequiresAdmin`.
5. `status === 404` → `ERROR_MESSAGES.candidateNotFound`.
6. Resto (incl. red/timeout/401) → `error.message` (resuelto por `normalize`).

El 401 no produce `notify.error`: el interceptor (`axios.ts:44-52`) hace `handleUnauthorized()` y redirige; el helper nunca debería recibirlo.

## 4. Flujo de datos

```
CandidatesTable (canManage, statusTarget)
  └── CandidateStatusConfirmDialog (candidate, open, onOpenChange, onSuccess=reload)
        ├-- ACTIVE  -> deactivateCandidate(id) -> PATCH /api/v1/candidates/{id}/desactive  (204, void)
        ├-- INACTIVE-> activateCandidate(id)   -> PATCH /api/v1/candidates/{id}/active     (200, Candidate)
        |             éxito -> onOpenChange(false) + notify.success + onSuccess() -> reload() [useCandidates]
        |             error -> onOpenChange(false) + notify.error(statusActionErrorMessage)
```

Sin cambios en `useCandidates` (refetch en `reload()`) ni en `CandidatesTable` (ya renderiza el diálogo).

## 5. Verificación

- `npm run format` → `npm run lint` → `npm run build`.
- Matriz manual (solo `ADMINISTRATOR` ve el botón `Power`):
  - `ACTIVE` → confirmar "Desactivar candidato" → `PATCH .../desactive`; toast "Candidato desactivado"; badge a "Inactivo"; con filtro "Activo" la fila desaparece.
  - `INACTIVE` → confirmar "Activar candidato" → `PATCH .../active`; toast "Candidato activado"; badge a "Activo" y la fila reaparece sin recarga manual.
  - Respuesta 400 (id mal formado) → toast "Formato de identificador inválido.".
  - 403 → toast "Debes tener rol de administrador para realizar esta acción." (caso teórico: botón ya está gateado).
  - 404 (candidato eliminado entre re-fetch y acción) → toast "El candidato no fue encontrado.".
  - 409 en activar (ya ACTIVE por estado stale) → toast "El candidato ya se encuentra activo.".
  - 409 en desactivar (restricción elección activa) → toast "No se puede desactivar el candidato porque está asociado a una elección activa."; confirmar contrato con backend.
  - 401 → redirect a login (sin segundo toast).
  - Cancelar / Esc / backdrop: sin llamada HTTP.
  - Double-submit: botón deshabilitado y diálogo no cerrable durante la llamada.
  - A11y: foco inicial, cierre por Esc, foco restaurado al botón de fila (sin regresiones).
