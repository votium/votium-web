# Tarea 132 — Desactivación/reactivación de candidatos

> Botón de fila `Power` (hoy deshabilitado en `CandidatesTable.tsx:63-70`) y
> diálogo de confirmación para desactivar (`DELETE /api/v1/candidates/{id}`)
> y reactivar (`PATCH /api/v1/candidates/{id}/reactivate`). Solo admin.

---

## 1. Decisiones confirmadas

| Tema                      | Decisión                                                                                                                                                                                                                                                                                              |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alcance                   | Se implementan **ambos** flujos: desactivar (candidato `ACTIVE`) y reactivar (candidato `INACTIVE`), como contraparte del mismo botón `Power`.                                                                                                                                                        |
| Confirmación              | Ambos flujos usan `ConfirmDialog`. En desactivar se aclara explícitamente que **no** es eliminación y que es reversible. En reactivar se informa que volverá a estar disponible para asignación.                                                                                                      |
| Estilo visual             | `ConfirmDialog` con `destructive={false}` en ambos flujos (sin rojo ni ícono de advertencia; la consecuencia se explica con texto).                                                                                                                                                                   |
| Estado/visibilidad        | El botón de fila cambia de rol según estado: `ACTIVE` → "Desactivar", `INACTIVE` → "Activar" (la acción inaplicable no queda disponible). Se mantiene el gate por role: solo `ADMINISTRATOR` (`canManage`).                                                                                           |
| Refresco                  | Sin actualización optimista (patrón del proyecto): tras éxito → cerrar diálogo + `notify.success` + `reload()` (refetch de `useCandidates`). El badge de estado y la lista reflejan el cambio.                                                                                                        |
| Errores (contrato difuso) | Reactivación `409` → mensaje "ya activo" (contrato fijo). Restricción por **elección activa** en desactivación: contrato backend sin confirmar → mapeo defensivo por `status`/`code` con fallback a `error.message`. No se toca `normalize.ts`; el 409 genérico se sobrescribe a nivel de componente. |
| Carga/doble envío         | `useAsyncAction` (anti doble submit) + `ConfirmDialog isLoading` + `loadingText` en español.                                                                                                                                                                                                          |

## 2. Archivos

### Nuevos

| Archivo                                                              | Responsabilidad                                                                                                                                                                                                                      |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/modules/candidates/components/CandidateStatusConfirmDialog.tsx` | Encapsula el flujo de estado: props `candidate`, `open`, `onOpenChange`, `onSuccess`. Decide textos e intención por `candidate.status`, ejecuta el servicio con `useAsyncAction` y renderiza `ConfirmDialog`. Toasts de éxito/error. |

### Modificados

| Archivo                                                 | Cambio                                                                                                                                                                                                                                                                   |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/modules/candidates/services/candidate.service.ts`  | `deactivateCandidate(id: string): Promise<void>` → `apiClient.delete(`${root}/${id}`)`. `reactivateCandidate(id: string): Promise<void>` → `apiClient.patch(`${root}/${id}/reactivate`)`. Retornan `void` (éxito = resolución, 204).                                     |
| `src/modules/candidates/services/index.ts`              | Exportar `deactivateCandidate` y `reactivateCandidate`.                                                                                                                                                                                                                  |
| `src/modules/candidates/components/CandidatesTable.tsx` | Habilitar el botón `Power` (`:63-70`): quitar `disabled` y textos "(pendiente de integración)"; añadir estado `statusTarget: Candidate \| null` y renderizar `<CandidateStatusConfirmDialog />` cuando esté definido. Tooltip/label ya varían por `isActive` (`:56-68`). |
| `src/modules/candidates/components/index.ts`            | Exportar `CandidateStatusConfirmDialog`.                                                                                                                                                                                                                                 |
| `src/modules/candidates/index.ts`                       | Exportar `CandidateStatusConfirmDialog`, `deactivateCandidate`, `reactivateCandidate`.                                                                                                                                                                                   |
| `src/shared/components/ui/confirm-dialog.tsx`           | Prop aditiva `loadingText?: string` (default `'Working...'`), pasada al `Button` (línea ~64). No cambia el comportamiento existente.                                                                                                                                     |
| `src/shared/config/constants.ts`                        | Añadir a `ERROR_MESSAGES`: `candidateAlreadyActive` ("El candidato ya se encuentra activo.") y `candidateInActiveElection` ("No se puede desactivar el candidato porque está asociado a una elección activa.").                                                          |

Nada se elimina.

## 3. Flujo de datos

```
CandidatesTable
  |-- onClick Power (solo canManage) -> setStatusTarget(candidate)
  `-- CandidateStatusConfirmDialog (candidate, open, onOpenChange, onSuccess=reload)
         |-- ACTIVE  -> candidate.service.deactivateCandidate(id)  -> DELETE /api/v1/candidates/{id}
         |             éxito -> close + notify.success("Candidato desactivado") + reload()
         |             error -> close + notify.error(mapeo 4.3)
         `-- INACTIVE -> candidate.service.reactivateCandidate(id) -> PATCH /api/v1/candidates/{id}/reactivate
                        éxito -> close + notify.success("Candidato activado") + reload()
                        error -> close + notify.error(mapeo 4.3)
```

## 4. Componente `CandidateStatusConfirmDialog`

- `isDeactivating = candidate.status === 'ACTIVE'`.
- Textos por flujo:
  - **Desactivar:** title "Desactivar candidato"; description: el candidato no se eliminará, quedará desactivado y dejará de estar disponible para ser asignado o seleccionado en elecciones activas o futuras; podrá reactivarse después. confirmLabel "Desactivar candidato"; cancelLabel "Cancelar"; loadingText "Desactivando…".
  - **Activar:** title "Activar candidato"; description: el candidato volverá a estar disponible para ser asignado o seleccionado en elecciones activas o futuras. confirmLabel "Activar candidato"; cancelLabel "Cancelar"; loadingText "Activando…".
- `useAsyncAction` con action que llama al servicio según `isDeactivating`.
- `onSuccess`: `onOpenChange(false)` + `notify.success` + `onSuccess()` (padre → `reload()`).
- `onError`: `onOpenChange(false)` + `notify.error` con el mensaje de 4.3.
- Render: `<ConfirmDialog open onOpenChange … destructive={false} isLoading={isLoading} loadingText onConfirm={() => void run()} />`.

### 4.1 Conexión en `CandidatesTable`

- `const [statusTarget, setStatusTarget] = useState<Candidate | null>(null)`.
- `onClick` del botón `Power` → `setStatusTarget(candidate)`.
- Render condicional: `{statusTarget && <CandidateStatusConfirmDialog candidate={statusTarget} open onOpenChange={(open) => { if (!open) setStatusTarget(null) }} onSuccess={reload} />}`.
- `ConfirmDialog` ya bloquea Esc/backdrop/cierre mientras `isLoading` (`confirm-dialog.tsx:35-47, 60-66`).
- `key={statusTarget.id}` opcional para reiniciar estado interno por candidato.

### 4.2 Servicio

- `deactivateCandidate(id)`: `await apiClient.delete(`${API_ENDPOINTS.candidates.root}/${id}`)`.
- `reactivateCandidate(id)`: `await apiClient.patch(`${API_ENDPOINTS.candidates.root}/${id}/reactivate`)`.
- `204` sin body resuelve normal en axios; sin mappers ni cambios en `api.types`.

### 4.3 Mapeo de errores (helper local `statusActionErrorMessage(action, error): string`)

1. Si `error.code` está presente: buscar en un map local `CANDIDATE_STATUS_ERROR_MESSAGES` (constante en el componente, inicialmente vacía) y usarlo si existe. Permite ajustar el mensaje sin tocar la UI cuando se confirme el contrato backend.
2. `reactivate` y `status === 409` → `ERROR_MESSAGES.candidateAlreadyActive`.
3. `deactivate` y `status === 409` (o 400 con mensaje de restricción) → `ERROR_MESSAGES.candidateInActiveElection`. ⚠️ Contrato a confirmar con backend; el mapeo por `code` (punto 1) es la vía definitiva.
4. `status === 403` / `404` / red → `error.message` (ya resuelto en español por `normalize`).
5. Resto → `error.message`.

> Nota: el 409 genérico de `normalize.ts` dice "Ya existe un registro… duplicado" (`ERROR_MESSAGES.conflict`); por eso el mapeo local pasa primero en estos flujos y no se modifica `normalize.ts`.

## 5. Accesibilidad / Responsive

- `ConfirmDialog` delega en `Modal`: `aria-modal`, `aria-labelledby`, focus trap, cierre por Esc/backdrop y restauración de foco ya implementados (`modal.tsx`, `useFocusTrap`).
- Footer del diálogo ya apila los botones en móvil (`modal.tsx:135`).
- Los botones cumplen click targets (`Button` sm es excluible por ser control denso de tabla, `DESIGN_SYSTEM.md` §20.12).
- El botón de fila conserva su `aria-label` accesible ("Desactivar X" / "Activar X").

## 6. Verificación

- `npm run format` → `npm run lint` → `npm run build`.
- Matriz manual:
  - Admin ve botón habilitado; `AUDITOR` no lo ve (`canManage`).
  - `ACTIVE`: abrir diálogo "Desactivar candidato", confirmar → toast éxito + badge a "Inactivo"; con filtro "Activo" la fila desaparece (sin recarga manual).
  - `INACTIVE`: abrir diálogo "Activar candidato", confirmar → toast éxito + badge a "Activo".
  - Cancelar / Esc / backdrop: sin llamada HTTP, lista intacta.
  - Double-submit: botón "Desactivando…" deshabilitado durante la llamada y diálogo no cerrable por Esc/backdrop.
  - Error 409 reactivar (candidato ya activo por stale state) → toast "El candidato ya se encuentra activo.".
  - Error 403/404/red → toast con mensaje de `normalize`.
  - Restricción por elección activa: confirmar con backend el status/code real y ajustar `CANDIDATE_STATUS_ERROR_MESSAGES`; validar el toast correspondiente.
  - A11y: foco inicial en el diálogo, cierre con Esc, foco restaurado al botón de fila; responsive en 1 columna.
