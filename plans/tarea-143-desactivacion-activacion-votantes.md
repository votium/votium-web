# Tarea 143 — Activación y desactivación de votantes

> Habilitar el botón de fila `Power` (hoy deshabilitado en
> `ElectorsTable.tsx:51-67`) y diálogo de confirmación para desactivar
> (`PATCH /api/v1/electors/{id}/deactivate`) y activar
> (`PATCH /api/v1/electors/{id}/activate`). Solo `ADMINISTRATOR`.
> Réplica del patrón de candidatos (Tareas 132/165, ya implementado:
> `CandidateStatusConfirmDialog.tsx`).

---

## 1. Decisiones confirmadas

| Tema                   | Decisión                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alcance                | Se implementan **ambos** flujos: desactivar (`ACTIVE`) y activar (`INACTIVE`), como contraparte del mismo botón `Power`. El votante nunca se elimina físicamente; es un cambio de estado lógico vía `PATCH`.                                                                                                                                                           |
| Endpoints              | `deactivateElector(id)` → `PATCH /api/v1/electors/{id}/deactivate`; `activateElector(id)` → `PATCH /api/v1/electors/{id}/activate`. Ambos responden **200 con `{ "message": ... }`** (sin objeto de votante), por lo que ambas funciones retornan `Promise<void>` y no requieren mappers. Path construido sobre `API_ENDPOINTS.electors.root` (sin constantes nuevas). |
| Confirmación           | Ambos flujos usan `ConfirmDialog` con `destructive={false}` (mismo criterio que candidatos: sin rojo, la consecuencia se explica con texto).                                                                                                                                                                                                                           |
| Estado/visibilidad     | El botón de fila cambia de rol según estado: `ACTIVE` → "Desactivar", `INACTIVE` → "Activar" (la acción inaplicable no queda disponible). Se reemplaza la etiqueta "Reactivar" por "Activar" (alineada con el endpoint `/activate`, precedente Tarea 165). Se mantiene el gate por rol (`canManage`).                                                                  |
| Refresco               | Sin actualización optimista (patrón proyecto): tras éxito → cerrar diálogo + `notify.success` + `reload()` (`useElectors`). El badge y la lista reflejan el cambio; con filtro `status` la fila desaparece/reaparece sin recarga manual.                                                                                                                               |
| Vista de detalle       | **No existe** vista de detalle de votantes (`Eye` deshabilitado, "tarea futura" en `ElectorsTable.tsx:29-38`). El refresco reactivo aplica hoy solo a la lista vía `reload()`; cuando exista el detalle consumirá el mismo `reload()`. Mismo tratamiento documental que en candidatos (Tareas 132/165).                                                                |
| Restricción por padrón | Si el backend bloquea la desactivación porque el votante está incluido en el padrón de una elección pendiente/en curso, el contrato (status/code) está **sin confirmar** → mapeo defensivo por `status`/`code` con fallback a `error.message` (precedente Tarea 132 §4.3). No se toca `normalize.ts`.                                                                  |
| Carga/doble envío      | `useAsyncAction` (anti doble submit) + `ConfirmDialog isLoading` + `loadingText` en español. El diálogo ya bloquea Esc/backdrop/cierre mientras `isLoading` (`confirm-dialog.tsx:36-48`).                                                                                                                                                                              |
| Errores                | 400 → formato de ID inválido; 403 → requiere rol administrador; 404 → votante no encontrado; 409 → mapa específico. El 401 lo resuelve el interceptor (`axios.ts` `handleUnauthorized` → redirect), no genera segundo toast.                                                                                                                                           |

## 2. Archivos

### Nuevos

| Archivo                                                          | Responsabilidad                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/electors/components/ElectorStatusConfirmDialog.tsx` | Encapsula el flujo de estado: props `elector`, `open`, `onOpenChange`, `onSuccess`. Decide textos e intención por `elector.status`, ejecuta el servicio con `useAsyncAction` y renderiza `ConfirmDialog`. Toasts de éxito/error. Réplica del `CandidateStatusConfirmDialog`. |

### Modificados

| Archivo                                             | Cambio                                                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/electors/services/elector.service.ts`  | Añadir `deactivateElector(id: string): Promise<void>` → `apiClient.patch(\`${API_ENDPOINTS.electors.root}/${id}/deactivate\`)`y`activateElector(id: string): Promise<void>`→`apiClient.patch(\`${API_ENDPOINTS.electors.root}/${id}/activate\`)`. Éxito = resolución del `apiClient`(200 con`{ message }`, cuerpo ignorado). |
| `src/modules/electors/services/index.ts`            | Exportar `deactivateElector` y `activateElector`.                                                                                                                                                                                                                                                                            |
| `src/modules/electors/components/ElectorsTable.tsx` | Habilitar el botón `Power` (`:51-67`): quitar `disabled`, etiquetas "(tarea futura)" y renombrar "Reactivar" → "Activar" (`:53-55`, `:64`). Añadir `statusTarget: Elector \| null` y renderizar `<ElectorStatusConfirmDialog />` cuando esté definido (patrón `CandidatesTable.tsx:115, 252-262`).                           |
| `src/modules/electors/components/index.ts`          | Exportar `ElectorStatusConfirmDialog`.                                                                                                                                                                                                                                                                                       |
| `src/modules/electors/index.ts`                     | Exportar `ElectorStatusConfirmDialog`, `deactivateElector`, `activateElector`.                                                                                                                                                                                                                                               |
| `src/shared/config/constants.ts`                    | Añadir a `ERROR_MESSAGES`: `electorAlreadyActive`, `electorInActiveElection`, `electorInvalidIdFormat`, `electorNotFound`, `electorRequiresAdmin` (textos en §5).                                                                                                                                                            |

Nada se elimina. No se modifican `normalize.ts`, `useElectors`, `confirm-dialog.tsx`, `modal.tsx` ni `api.types`.

## 3. Flujo de datos

```
ElectorsTable (canManage, statusTarget)
  |-- onClick Power (solo canManage) -> setStatusTarget(elector)
  `-- ElectorStatusConfirmDialog (elector, open, onOpenChange, onSuccess=reload)
         |-- ACTIVE  -> elector.service.deactivateElector(id)  -> PATCH /api/v1/electors/{id}/deactivate
         |             éxito -> onOpenChange(false) + notify.success("Votante desactivado") + reload()
         |             error -> onOpenChange(false) + notify.error(mapeo §4)
         `-- INACTIVE -> elector.service.activateElector(id)   -> PATCH /api/v1/electors/{id}/activate
                        éxito -> onOpenChange(false) + notify.success("Votante activado") + reload()
                        error -> onOpenChange(false) + notify.error(mapeo §4)
```

`useElectors` no cambia: `reload()` ya fuerza refetch (incrementa `reloadKey`, `useElectors.ts:115-117`).

## 4. Componente `ElectorStatusConfirmDialog`

- `type StatusAction = 'deactivate' | 'activate'`; `action = elector.status === 'ACTIVE' ? 'deactivate' : 'activate'`; `isDeactivating = action === 'deactivate'`.
- `useAsyncAction` con action que llama a `deactivateElector`/`activateElector` según `action` (deps `[action, elector.id]`).
- `onSuccess`: `onOpenChange(false)` + `notify.success` + `onSuccess()` (padre → `reload()`).
- `onError`: `onOpenChange(false)` + `notify.error(statusActionErrorMessage(action, error))`.
- Textos por flujo:
  - **Desactivar:** title "Desactivar votante"; description: el votante no será eliminado: quedará desactivado y no podrá ejercer su voto en elecciones activas o futuras; podrás activarlo en cualquier momento. confirmLabel "Desactivar votante"; cancelLabel "Cancelar"; loadingText "Desactivando…"; success "Votante desactivado".
  - **Activar:** title "Activar votante"; description: el votante volverá a estar habilitado para ejercer su voto en elecciones activas o futuras. confirmLabel "Activar votante"; cancelLabel "Cancelar"; loadingText "Activando…"; success "Votante activado".
- Render: `<ConfirmDialog open onOpenChange … destructive={false} isLoading={isLoading} loadingText onConfirm={() => void run()} />`.
- Constante local `ELECTOR_STATUS_ERROR_MESSAGES: Record<string, string> = {}` (vía por `code`, inicialmente vacía; permite ajustar sin tocar la UI cuando se confirme el contrato backend).

### 4.1 Conexión en `ElectorsTable`

- `const [statusTarget, setStatusTarget] = useState<Elector | null>(null)`.
- `onClick` del botón `Power` → `setStatusTarget(elector)`.
- Render condicional: `{statusTarget && <ElectorStatusConfirmDialog key={statusTarget.id} elector={statusTarget} open onOpenChange={(open) => { if (!open) setStatusTarget(null) }} onSuccess={reload} />}`.

### 4.2 Mapeo de errores (helper local `statusActionErrorMessage(action, error): string`)

1. Si `error.code` está presente y existe en `ELECTOR_STATUS_ERROR_MESSAGES`, usarlo.
2. `status === 409`: `activate` → `ERROR_MESSAGES.electorAlreadyActive`; `deactivate` → `ERROR_MESSAGES.electorInActiveElection`. ⚠️ Contrato de restricción por padrón a confirmar con backend; el mapeo por `code` (§4 punto 1) es la vía definitiva.
3. `status === 400` → `ERROR_MESSAGES.electorInvalidIdFormat`.
4. `status === 403` → `ERROR_MESSAGES.electorRequiresAdmin`. (Caso teórico: botón ya gateado.)
5. `status === 404` → `ERROR_MESSAGES.electorNotFound`.
6. Resto (red/timeout/401) → `error.message` (resuelto por `normalize`).

## 5. Constantes nuevas en `ERROR_MESSAGES`

| Clave                     | Texto                                                                                                       |
| ------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `electorAlreadyActive`    | "El votante ya se encuentra activo."                                                                        |
| `electorInActiveElection` | "No se puede desactivar el votante porque está incluido en el padrón de una elección pendiente o en curso." |
| `electorInvalidIdFormat`  | "Formato de identificador inválido."                                                                        |
| `electorNotFound`         | "El votante no fue encontrado."                                                                             |
| `electorRequiresAdmin`    | "Debes tener rol de administrador para realizar esta acción."                                               |

## 6. Accesibilidad / Responsive

- No se introducen cambios: `ConfirmDialog` delega en `Modal` (`aria-modal`, `aria-labelledby`, `aria-describedby`, `useFocusTrap`, cierre por Esc/backdrop y restauración de foco ya implementados, `modal.tsx`).
- Footer del diálogo ya apila los botones en móvil (`modal.tsx:135`).
- El botón de fila conserva su `aria-label` accesible ("Desactivar {nombre}" / "Activar {nombre}"); se actualiza "Reactivar" → "Activar" sin romper la variación por `isActive`.
- Checklist §20.15 de `docs/DESIGN_SYSTEM.md` antes de cerrar; `npm run lint` incluye `eslint-plugin-jsx-a11y`.

## 7. Verificación

- `npm run format` → `npm run lint` → `npm run build`.
- Matriz manual (solo `ADMINISTRATOR` ve el botón `Power`; `AUDITOR` no):
  - `ACTIVE`: abrir diálogo "Desactivar votante", confirmar → toast "Votante desactivado" + badge a "Inactivo"; con filtro "Activo" la fila desaparece (sin recarga manual).
  - `INACTIVE`: abrir diálogo "Activar votante", confirmar → toast "Votante activado" + badge a "Activo" y la fila reaparece.
  - Cancelar / Esc / backdrop: sin llamada HTTP, lista intacta.
  - Double-submit: botón "Desactivando…"/"Activando…" deshabilitado y diálogo no cerrable durante la llamada.
  - 400 (id mal formado) → toast "Formato de identificador inválido."; 403 → toast "…rol de administrador…"; 404 (votante eliminado entre fetch y acción) → toast "El votante no fue encontrado.".
  - 409 al activar (ya `ACTIVE` por estado stale) → toast "El votante ya se encuentra activo.".
  - 409 al desactivar (restricción padrón): validar con backend el status/code real y ajustar `ELECTOR_STATUS_ERROR_MESSAGES`; comprobar el toast correspondiente.
  - 401 → redirect a login, sin segundo toast.
  - A11y: foco inicial en el diálogo, cierre con Esc, foco restaurado al botón de fila; responsive en 1 columna (`modal.tsx`).
