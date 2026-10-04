# Tarea 176 — Activación, desactivación y eliminación en Usuarios administradores

> Réplica de la arquitectura de la Tarea 130 (Auditores) en la tabla de
> administradores: completar el flujo de **activar**, **desactivar** y
> **eliminar** sobre el mismo recurso `/api/v1/users`, reutilizando
> `ConfirmDialog`, `notify`, `useAsyncAction` y `reload()`.

---

## 1. Punto de partida (verificado en el código)

Los tres endpoints **ya están implementados** en
`src/modules/users/services/user.service.ts:39-49`, añadidos en el commit
`15f51a0` para la Tarea 130:

| Servicio actual      | Método             | Endpoint                              |
| -------------------- | ------------------ | ------------------------------------- |
| `activateUser(id)`   | `apiClient.patch`  | `PATCH /api/v1/users/{id}/activate`   |
| `deactivateUser(id)` | `apiClient.patch`  | `PATCH /api/v1/users/{id}/deactivate` |
| `deleteUser(id)`     | `apiClient.delete` | `DELETE /api/v1/users/{id}`           |

**La capa de servicio no requiere cambios.** El reemplazo de la antigua
inhabilitación `PATCH /{id}/disable` por `PATCH /{id}/deactivate` ya está
hecho. Lo que falta es exclusivamente la capa de presentación para
administradores, que hoy solo expone la desactivación:

- `UsersTable.tsx:30-57` — `RowActions` con **una sola** acción, que ni
  siquiera se renderiza si la fila no está `ACTIVE`.
- `UserStatusConfirmDialog.tsx` — diálogo de un único caso (desactivar); su
  descripción afirma «Podrás reactivarla cuando exista esa funcionalidad»,
  frase que queda obsoleta.

---

## 2. Decisiones confirmadas

| Tema                | Decisión                                                                                                                                                                                                                      |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Autoprotección      | El usuario en sesión (`useAuth().user.id`) mantiene **desactivar** y **eliminar** deshabilitados, con `Tooltip` explicativo (§10.2 de `DESIGN_SYSTEM.md`). Se conserva `isCurrentUser` ya presente en `UsersTable.tsx:30-57`. |
| Copy de errores 409 | **No se añaden claves a `ERROR_MESSAGES`.** El 409 se mantiene en `userSelfDisable` (desactivar) y cae a `error.message` (activar, eliminar). Ver la deuda conocida de §8.                                                    |
| Sincronización      | `reload()` de `useUsers`. **Sin patching optimista**, igual que en auditores (Tarea 130).                                                                                                                                     |
| Alcance             | **Solo administradores.** `AuditorsTable` y sus diálogos quedan intactos como referencia.                                                                                                                                     |
| Reutilización       | Se reutilizan `ConfirmDialog`, `notify`, `useAsyncAction`, `Button`, `Tooltip`, `Power`/`PowerOff`/`Trash2`. Sin componentes nuevos en `shared/`.                                                                             |
| Idioma              | Español en títulos, botones, toasts y estados (mismo criterio que la Tarea 130).                                                                                                                                              |

---

## 3. Archivos

### Nuevos — `src/modules/users/components/`

| Archivo                       | Responsabilidad                                                                                                                                                          |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `UserDeleteConfirmDialog.tsx` | `ConfirmDialog` de borrado definitivo (`deleteUser`) + helper local `deleteErrorMessage`. Réplica exacta de `AuditorDeleteConfirmDialog.tsx`, con copy de administrador. |

### Modificados

| Archivo                                                    | Cambio                                                                                                                                                                                                                                              |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/users/components/UsersTable.tsx`              | `RowActions` pasa de 1 a 2 acciones (toggle activar/desactivar + eliminar), replica de `AuditorsTable.tsx:29-63`, conservando la guarda `isCurrentUser`. Nuevo estado `deleteTarget` y montaje condicional del diálogo de borraje.                  |
| `src/modules/users/components/UserStatusConfirmDialog.tsx` | Se convierte en diálogo de dos casos (activar/desactivar) con el mismo criterio de `AuditorStatusConfirmDialog.tsx:31-87`. Se elimina el mapper `USER_STATUS_ERROR_MESSAGES` vacío y el texto «Podrás reactivarla cuando exista esa funcionalidad». |
| `src/modules/users/components/index.ts`                    | Exportar `UserDeleteConfirmDialog` y `UserDeleteConfirmDialogProps` (orden alfabético, antes de `UserFormModal`).                                                                                                                                   |
| `src/modules/users/index.ts`                               | Reexportar `UserDeleteConfirmDialog` y su tipo de props desde `./components`.                                                                                                                                                                       |

### Sin cambios (verificado)

- `src/modules/users/services/user.service.ts` — los tres servicios ya existen con los endpoints exactos.
- `src/modules/users/hooks/useUsers.ts` — `reload()` ya expuesto y usado por los diálogos; la corrección de página fuera de rango (`useUsers.ts:130-132`) cubre el borrado del último elemento de una página.
- `src/shared/config/constants.ts` — sin claves nuevas (decisión §2).
- `src/shared/components/ui/confirm-dialog.tsx` y `modal.tsx` — aportan `aria-modal`, `aria-labelledby`, foco inicial, trap de foco, cierre con `Escape`/backdrop y restauración del foco.
- `src/pages/management/settings/SettingsUsersPage.tsx` — la página ya monta `<UsersTable />` con un único `h1` y `usePage`.
- `src/modules/users/components/Auditor*.tsx`, `AuditorsTable.tsx` — sin cambios.

---

## 4. Comportamiento por componente

### 4.1 `UsersTable` — `RowActions`

- Se elimina el `return null` para filas no `ACTIVE`: el botón de estado
  alterna entre desactivar (`Power`) y activar (`PowerOff`).
- **Botón de estado:** `Button size="sm" variant="ghost" iconOnly` envuelto en
  `Tooltip` («Desactivar» / «Activar»), `aria-label={`Desactivar|Activar ${nombre}`}`.
  Se marca `disabled={isCurrentUser}` con `Tooltip` «No puedes desactivar tu
  propia cuenta» (comportamiento vigente en `UsersTable.tsx:41-49`, se
  conserva).
- **Botón de eliminar:** `Trash2`, `Tooltip` «Eliminar»,
  `aria-label={`Eliminar ${nombre}`}`, `disabled={isCurrentUser}` con `Tooltip`
  «No puedes eliminar tu propia cuenta».
- Orden y layout idénticos a `AuditorsTable.tsx:34-62`
  (`flex items-center justify-end gap-1`).
- La columna «Acciones» ya está declarada con `align: 'end'`; sin cambios en
  `columns`.

### 4.2 `UsersTable` — estado y montaje

- Nuevo `const [deleteTarget, setDeleteTarget] = useState<User | null>(null)`.
- `RowActions` recibe `onStatusChange={setStatusTarget}` y
  `onDelete={setDeleteTarget}`.
- Montaje condicional al final del fragmento, junto a los ya existentes
  (`UsersTable.tsx:186-204`), siguiendo `AuditorsTable.tsx:208-218`:
  `{deleteTarget && <UserDeleteConfirmDialog key={deleteTarget.id} user={deleteTarget} open onOpenChange={(open) => { if (!open) setDeleteTarget(null) }} onSuccess={reload} />}`
- `onSuccess={reload}` en los tres diálogos (modal de alta, estado, borrado).

### 4.3 `UserStatusConfirmDialog` (dos casos)

Props actuales sin cambios: `user`, `open`, `onOpenChange`, `onSuccess`.

- `const isActive = user.status === 'ACTIVE'`; la acción ejecutada es
  `deactivateUser(user.id)` si `isActive`, `activateUser(user.id)` si no.
- `useAsyncAction` con `onSuccess`: `onOpenChange(false)` +
  `notify.success(isActive ? 'Usuario desactivado' : 'Usuario activado')` +
  `onSuccess()`.
- `onError`: `onOpenChange(false)` + `notify.error(statusErrorMessage(error))`.
- Helper local `statusErrorMessage(error: ApiError): string`, sin el mapa por
  `error.code` (se elimina `USER_STATUS_ERROR_MESSAGES`, hoy vacío), con la
  precedencia:
  1. `400` → `ERROR_MESSAGES.userInvalidIdFormat`
  2. `403` → `ERROR_MESSAGES.userRequiresAdmin`
  3. `404` → `ERROR_MESSAGES.userNotFound`
  4. `409` → `ERROR_MESSAGES.userSelfDisable`
  5. resto → `error.message` (el 401 ya lo resuelve `shared/lib/api/auth401.ts`).
- `ConfirmDialog` con `destructive={false}`, `confirmLabel` y `title`
  intercambiados por caso, `loadingText` «Desactivando…» / «Activando…»,
  `description` como `ReactNode` que interpola el nombre completo del usuario,
  replicando la redacción de `AuditorStatusConfirmDialog.tsx:67-79`.

### 4.4 `UserDeleteConfirmDialog` (nuevo)

- Mismas props que `UserStatusConfirmDialog` con `user` en lugar de `auditor`.
- `useAsyncAction` → `deleteUser(user.id)`.
- `onSuccess`: `onOpenChange(false)` + `notify.success('Usuario eliminado')` +
  `onSuccess()`.
- `onError`: `onOpenChange(false)` + `notify.error(deleteErrorMessage(error))`.
- Helper local `deleteErrorMessage(error: ApiError): string`:
  1. `400` → `ERROR_MESSAGES.userInvalidIdFormat`
  2. `403` → `ERROR_MESSAGES.userRequiresAdmin`
  3. `404` → `ERROR_MESSAGES.userNotFound`
  4. resto, incluido `409` → `error.message`
- `ConfirmDialog` con `destructive`, `title="Eliminar usuario"`,
  `confirmLabel="Eliminar usuario"`, `cancelLabel="Cancelar"`,
  `loadingText="Eliminando…"`, y `description` que advierte de que la acción
  es permanente e irreversible, nombra al usuario y sugiere desactivar en
  lugar de eliminar (misma estructura que
  `AuditorDeleteConfirmDialog.tsx:54-60`).
- Exporta también `export type { UserDeleteConfirmDialogProps }` al final del
  archivo, como los diálogos hermanos.

---

## 5. Flujo de datos

```
SettingsUsersPage
  └── RoleGuard allowedRoles=[ADMINISTRATOR]   (routes/index.tsx)
        └── UsersTable → useUsers(USER_ROLES.ADMINISTRATOR)
              ├── UserFormModal          → POST   /api/v1/users
              ├── UserStatusConfirmDialog → PATCH  /api/v1/users/{id}/activate   (fila DISABLED)
              │                          → PATCH  /api/v1/users/{id}/deactivate (fila ACTIVE)
              └── UserDeleteConfirmDialog → DELETE /api/v1/users/{id}
```

---

## 6. Matriz de errores

| Operación                       | Código | Tratamiento                                                                                   |
| ------------------------------- | ------ | --------------------------------------------------------------------------------------------- |
| `GET /users?role=ADMINISTRATOR` | 401    | Interceptor `auth401.ts`; el hook descarta el error por `causedByCancel`. Sin mensaje propio. |
| `GET /users?role=ADMINISTRATOR` | 403    | `Alert` de error de `DataTable` con «Reintentar» (`onRetry={reload}`).                        |
| `POST /users`                   | 409    | Sin cambios: `userEmailAlreadyRegistered` + `applyServerErrors`.                              |
| `PATCH /users/{id}/activate`    | 400    | Toast `ERROR_MESSAGES.userInvalidIdFormat`.                                                   |
| `PATCH /users/{id}/activate`    | 403    | Toast `ERROR_MESSAGES.userRequiresAdmin`.                                                     |
| `PATCH /users/{id}/activate`    | 404    | Toast `ERROR_MESSAGES.userNotFound`.                                                          |
| `PATCH /users/{id}/activate`    | 409    | Toast con `error.message` del backend.                                                        |
| `PATCH /users/{id}/deactivate`  | 400    | Toast `ERROR_MESSAGES.userInvalidIdFormat`.                                                   |
| `PATCH /users/{id}/deactivate`  | 403    | Toast `ERROR_MESSAGES.userRequiresAdmin`.                                                     |
| `PATCH /users/{id}/deactivate`  | 404    | Toast `ERROR_MESSAGES.userNotFound`.                                                          |
| `PATCH /users/{id}/deactivate`  | 409    | Toast `ERROR_MESSAGES.userSelfDisable`.                                                       |
| `DELETE /users/{id}`            | 400    | Toast `ERROR_MESSAGES.userInvalidIdFormat`.                                                   |
| `DELETE /users/{id}`            | 403    | Toast `ERROR_MESSAGES.userRequiresAdmin`.                                                     |
| `DELETE /users/{id}`            | 404    | Toast `ERROR_MESSAGES.userNotFound`.                                                          |
| `DELETE /users/{id}`            | 409    | Toast con `error.message` del backend.                                                        |

No se modifica `src/shared/lib/api/normalize.ts`.

---

## 7. Accesibilidad y responsive

- Sin trabajo de accesibilidad nuevo: `ConfirmDialog` sobre `Modal` ya aporta
  `aria-modal`, `aria-labelledby` al `<h2>`, foco inicial, trap de foco, cierre
  con `Escape` y por backdrop, y restauración del foco al disparador
  (`shared/components/ui/modal.tsx:44-52,99-100`).
- `ConfirmDialog` bloquea `Escape`, backdrop y cancelación mientras
  `isLoading` es `true`, evitando doble envío (`confirm-dialog.tsx:36-50`).
- Iconos `aria-hidden="true"`; botones solo-icono con `aria-label` descriptivo
  en español y envueltos en `Tooltip` (regla §20.15.6 y §20.15.8).
- Botón deshabilitado de la fila propia accompanied de `Tooltip` que explica
  el motivo (§10.2 y §16.5): nunca un `disabled` sin contexto.
- Iconografía `lucide-react` únicamente (§9.2).
- Los diálogos heredan el comportamiento responsive de `Modal` (una columna en
  `< sm`, `sm` por defecto).
- Un único `h1` por página y niveles de encabezado sin saltos (§20.6).
- Checklist de `docs/DESIGN_SYSTEM.md` §20.15 antes de cerrar.

---

## 8. Deuda conocida (aceptada en §2)

- Con el 409 mapeado a `userSelfDisable`, si el backend rechaza la
  desactivación de un administrador **distinto** del usuario en sesión (p. ej.
  «debe existir al menos un administrador activo»), el toast mostrará un texto
  engañoso. Se acepta tal cual: el texto específico del backend se muestra
  únicamente cuando llega por `error.message` (activar y eliminar).
- Revisar este mapeo en cuanto se confirme el contrato de errores del backend
  para administradores; el punto único de cambio son los helpers locales de
  §4.3 y §4.4.

---

## 9. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

- **Petición:** ninguna llamada nueva en `GET /users`; confirmar en Network que
  las tres acciones emiten `PATCH /activate`, `PATCH /deactivate` y
  `DELETE /{id}` respectivamente.
- **Activación:** la acción aparece en filas `DISABLED` con icono `PowerOff`;
  confirmación → toast «Usuario activado» + refresco y la fila pasa a «Activo».
- **Desactivación:** la acción aparece en filas `ACTIVE` con icono `Power`; el
  diálogo ya no menciona «cuando exista esa funcionalidad»; éxito → toast
  «Usuario desactivado» + refresco.
- **Eliminación:** diálogo `destructive` con icono de advertencia y texto de
  irreversibilidad; éxito → toast «Usuario eliminado» + refresco; si se borra
  el último elemento de una página no principal, la paginación corrige a la
  última página válida sin errores en consola.
- **Autoprotección:** sobre la fila del usuario en sesión, desactivar y
  eliminar están deshabilitados y el `Tooltip` explica el motivo.
- **Cancelación:** cerrar con «Cancelar», `Escape` o backdrop no emite ninguna
  petición.
- **Errores:** 400/403/404/409 con los mensajes de §6; 401 redirige a login
  sin toast duplicado.
- **Regresión de auditores:** `/management/settings/auditors` mantiene
  activate/deactivate/delete sin cambios de comportamiento.
- **A11y:** recorrido completo por teclado en tabla y ambos diálogos, foco
  visible, un solo `h1`, `npm run lint` sin errores de `jsx-a11y`.
