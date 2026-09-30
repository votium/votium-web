# Tarea 130 — Gestión de auditores

> Activación del enlace «Auditores» en el desplegable «Configuración» y módulo de
> gestión sobre la misma capa de datos que `users` (Tarea 126), reutilizando
> `/api/v1/users` con `role=AUDITOR`.
> Réplica de `UsersTable` / `UserFormModal` / `UserStatusConfirmDialog` ampliada
> con el alta con confirmación de contraseña.

---

## 1. Decisiones confirmadas

| Tema                  | Decisión                                                                                                                                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `roleId` de AUDITOR   | `TEMPORARY_AUDITOR_ROLE_ID = '8cc38cf4-b3e5-448c-9cd8-22988d10f695'` en `constants.ts`, junto al provisional de ADMINISTRATOR, con el mismo `TODO` de sustitución por `GET /api/v1/roles`. No se expone en el formulario. |
| Filtro de rol         | `GET /api/v1/users` se llama con `role=AUDITOR` (`USER_ROLES.AUDITOR`) en toda la vista de auditores.                                                                                                                     |
| Módulo                | Se **extiende `src/modules/users`**. No se crea `src/modules/auditors`: auditores y administradores comparten endpoint, DTO, mapper, tipos y hook. Un solo módulo para el recurso `/api/v1/users`.                        |
| `status`              | El backend usa `ACTIVE` \| `DISABLED`. Se corrige `UserStatus` en `user.types.ts` (hoy declara `INACTIVE`, que el backend nunca devuelve). El filtro `status=DISABLED` de la Tarea 126 queda confirmado.                  |
| `SettingsNav` interno | **No se construye.** El cambio de sección se hace solo desde el desplegable del sidebar. `SettingsLayout` sigue siendo `<Outlet />`.                                                                                      |
| Regla mínimo 1 activo | **Sin bloqueo en frontend.** No se hace peticiones de conteo: la UI no deshabilita la acción. La barrera es el backend; el `409` se traduce a un mensaje propio en el diálogo.                                            |
| `confirmPassword`     | Se añade al schema compartido, por lo que **ambos** formularios de alta (administradores y auditores) lo incluyen. Es validación solo de frontend: no viaja en el payload.                                                |
| Autodesactivación     | No se replica en auditores: un `ADMINISTRATOR` nunca aparece en la lista de auditores, así que `user.id === useAuth().user.id` no aplica.                                                                                 |
| Contraseña            | Se reutiliza `createUserSchema` tal cual (mín. 8, mayúscula, número, especial). Sin cambios de política.                                                                                                                  |
| Gestión de estado     | Hooks propios con `useState`/`useEffect` (patrón `useUsers`), **sin TanStack Query**. Sin patching optimista: todo éxito dispara `reload()`.                                                                              |
| Idioma de la UI       | Español en etiquetas, botones, toasts y estados vacíos (excepción: `aria-label` de cierre de `Modal`/`PasswordInput`, ya en inglés en el código base).                                                                    |

### Fuera de alcance (sin contrato de API disponible)

Se documentan explícitamente para que no se interpreten como omisiones:

| Funcionalidad          | Motivo                                                                                                                  |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Ver detalle de auditor | Sin endpoint `GET /api/v1/users/{id}` definido. No se crea ruta `/auditors/:id`.                                        |
| Editar auditor         | Sin endpoint de actualización definido.                                                                                 |
| Reactivar auditor      | Solo existe `PATCH /api/v1/users/{id}/disable`; no hay contraparte `/activate` ni `/enable`. No se renderiza la acción. |
| Restablecer contraseña | No existe endpoint. No se renderiza la acción.                                                                          |
| Eliminar auditor       | No se menciona en los requisitos y no hay endpoint. No se implementa.                                                   |

**Consecuencia:** la tabla de auditores expone una única acción de fila (desactivar). El diálogo de confirmación no tiene caso "activar" (`UserStatusConfirmDialog` no se toca).

---

## 2. Archivos

### Nuevos — `src/modules/users/components/`

| Archivo                          | Responsabilidad                                                                                                                                                                                                     |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AuditorsTable.tsx`              | `DataTable` de auditores: columnas, filtros `search`/`status`, estado vacío con/sin filtros, acción única de desactivación, montaje condicional de modal y diálogo. Réplica de `UsersTable.tsx` sin columna de rol. |
| `AuditorFormModal.tsx`           | `Modal` de alta con RHF + `zodResolver(createUserSchema)`. Inyecta `roleId: TEMPORARY_AUDITOR_ROLE_ID` y `status: 'ACTIVE'` en el payload. Mapeo de errores de servidor. Réplica de `UserFormModal.tsx`.            |
| `AuditorStatusConfirmDialog.tsx` | `ConfirmDialog` de desactivación (`PATCH /api/v1/users/{id}/disable`) + helper local `auditorStatusErrorMessage` con el `409` de la regla de mínimo un auditor activo. Réplica de `UserStatusConfirmDialog.tsx`.    |

### Modificados

| Archivo                                                  | Cambio                                                                                                                                                                                                                                                    |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`                         | Añadir `TEMPORARY_AUDITOR_ROLE_ID = '8cc38cf4-b3e5-448c-9cd8-22988d10f695'`. Añadir a `ERROR_MESSAGES`: `auditorLastActive: 'Debe existir al menos un auditor activo en el sistema.'`.                                                                    |
| `src/shared/components/layouts/management-nav.ts`        | El hijo «Auditores» de `settingsNavItem` deja de ser `disabled: true` y pierde `hint: 'Próximamente'`. Conserva `to: ROUTES.protected.management.settingsAuditors` e icono `ShieldCheck`.                                                                 |
| `src/modules/users/types/user.types.ts`                  | `UserStatus` pasa de `'ACTIVE' \| 'INACTIVE'` a `'ACTIVE' \| 'DISABLED'`. `UserStatusFilter` ya vale `'ACTIVE' \| 'DISABLED'` y queda como está (deuda preexistente: ambos tipos coinciden; no se colapsan para no romper la API pública del módulo).     |
| `src/modules/users/services/user.service.ts`             | `getUsers` deja de fijar el rol: pasa a `getUsers(filters, page, limit, role: UserRole)` y `toQueryParams` recibe el rol. `createUser` y `disableUser` **sin cambios** (el payload ya lleva `roleId`).                                                    |
| `src/modules/users/hooks/useUsers.ts`                    | `useUsers` pasa a `useUsers(role: UserRole)` y propaga el rol a `getUsers`. Resto de la lógica (búsqueda en `useSearchParams`, debounce 300 ms, corrección de página, `reload`, `clearFilters`, `hasActiveFilters`, `PAGE_SIZE_OPTIONS`) **sin cambios**. |
| `src/modules/users/schemas/user-form.schema.ts`          | Añadir `confirmPassword` a `createUserSchema` y la comprobación de coincidencia con `password` (`superRefine`), con mensajes en español. `NAME_MAX_LENGTH`, `PASSWORD_MIN_LENGTH` y `PASSWORD_RULES` se mantienen.                                        |
| `src/modules/users/components/UserFormModal.tsx`         | Añadir el campo `confirmPassword` (`PasswordInput`) y su entrada en `FORM_FIELDS` para `applyServerErrors` y el enfoque del primer campo con error. El payload **no** incluye `confirmPassword`.                                                          |
| `src/modules/users/components/UsersTable.tsx`            | `useUsers(USER_ROLES.ADMINISTRATOR)`. Sin cambios de comportamiento.                                                                                                                                                                                      |
| `src/modules/users/components/index.ts`                  | Exportar `AuditorsTable`, `AuditorFormModal` (+ tipo de props) y `AuditorStatusConfirmDialog` (+ tipo de props).                                                                                                                                          |
| `src/modules/users/index.ts`                             | Reexportar los tres componentes nuevos y `AuditorFormModalProps` / `AuditorStatusConfirmDialogProps`.                                                                                                                                                     |
| `src/modules/users/schemas/index.ts`                     | Sin cambios: `createUserSchema` ya cubre ambos formularios.                                                                                                                                                                                               |
| `src/pages/management/settings/SettingsAuditorsPage.tsx` | Sustituir el `PagePlaceholder` por la página real: `usePage('Auditores')`, `<section aria-labelledby>` + `<h1>Auditores</h1>` + `<AuditorsTable />`. Patrón de `SettingsUsersPage.tsx`.                                                                   |

### Sin cambios (verificado)

- `src/routes/index.tsx`: la ruta `settings/auditors` con su `lazyImport` de `SettingsAuditorsPage` ya está registrada (`routes/index.tsx:288-291`).
- `src/modules/settings/components/SettingsLayout.tsx`: sigue siendo `<Outlet />`.
- `src/shared/components/layouts/SidebarNav.tsx` y `nav.types.ts`: la infraestructura de grupos y de ítems deshabilitados se conserva; `NavDisabledEntry` queda sin uso en el nav de gestión pero es capacidad genérica del componente. **No eliminar.**
- `src/shared/components/ui/*`: `DataTable`, `Modal`, `ConfirmDialog`, `Input`, `PasswordInput`, `Badge`, `Tooltip`, `Alert`, `notify` ya aportan la accesibilidad, el trap de foco y los atributos ARIA requeridos.

---

## 3. Sidebar y RBAC

`management-nav.ts` — el desplegable «Configuración» pasa a:

```
Configuración            (botón, aria-expanded / aria-controls)
  └─ Usuarios            → /management/settings/users
  └─ Auditores           → /management/settings/auditors   ← pasa de <span aria-disabled> a <Link>
```

- Sin cambios en `SidebarNav.tsx`: al no ser `disabled`, el hijo se renderiza con `NavLinkEntry`, recibe `aria-current="page"` vía `isRouteActive(pathname, child.to, { exact: true })` y hereda `onClick={onNavigate}` para cerrar el drawer móvil.
- El auto-despliegue del grupo no requiere cambios: `isRouteActive('/management/settings/auditors', '/management/settings')` ya es `true`.
- `getManagementNav` sigue devolviendo el grupo solo a `ADMINISTRATOR`; un `AUDITOR` no lo ve en sidebar ni en drawer.
- `RoleGuard` en `routes/index.tsx:266-273` ya envuelve todo el subárbol de `settings` con `allowedRoles={[ADMINISTRATOR]}` y `deniedFallback=SettingsAccessDenied`. Al estar en el elemento padre, un `AUDITOR` que entre por URL directa ve «Acceso denegado» **sin montar** la página ni disparar peticiones a `/api/v1/users`.
- La tabla no necesita gate por rol adicional: el módulo completo ya está restringido.

---

## 4. Capa de datos

```
GET  /api/v1/users?search=&status=&role=AUDITOR&page=&limit=   → AuditorsTable
POST /api/v1/users  { firstName, lastName, email, password, roleId, status }  → AuditorFormModal
PATCH /api/v1/users/{id}/disable                               → AuditorStatusConfirmDialog
```

- `toQueryParams` sigue omitting los filtros vacíos (`undefined`), como en `user.service.ts:10-17`.
- El payload de alta es idéntico al de administradores; lo único que cambia es `roleId` y la UI. `status` se inyecta fijo `ACTIVE` y no es campo de formulario.
- El `409` de correo duplicado en el alta se resuelve igual que en `UserFormModal`: si no trae `fields`, error raíz con `ERROR_MESSAGES.userEmailAlreadyRegistered`; si las trae, `applyServerErrors` las asigna al campo `email`.

---

## 5. Interfaz

### 5.1 `AuditorsTable`

- Columnas: `fullName` («Nombre completo»), `email` («Correo»), `status` («Estado», `Badge` `success`/`neutral` con «Activo»/«Inactivo»), `createdAt` («Fecha de creación», `formatDate`), `actions` («Acciones», `align: 'end'`). **Sin columna de rol**: en esta vista es constante.
- Filtros: `search` (`type: 'search'`, placeholder «Buscar por nombre o correo…») y `status` (`type: 'select'`, opciones Todos/Activo/Inactivo, valor `DISABLED` para «Inactivo»).
- `toolbarActions`: `Button` con `icon={<Plus />}` y texto «Crear auditor» que abre el modal. Sin `Tooltip` (el botón ya tiene nombre visible).
- `itemLabel="auditores"`, `rowKey={(auditor) => auditor.id}`, `onRetry={reload}`.
- Estados vacíos: con filtros («No se encontraron auditores» + botón «Limpiar filtros») y sin filtros («No hay auditores registrados» con descripción que remite al botón «Crear auditor»).
- Acción de fila única: `Button size="sm" variant="ghost" iconOnly` con `Power`, envuelto en `Tooltip` («Desactivar»), `aria-label={\`Desactivar ${nombre}\`}`, renderizado **solo** si `auditor.status === 'ACTIVE'`. Sin condición de autodesactivación (ver §1).
- Montaje condicional: `{modalOpen && <AuditorFormModal key="create" … onSuccess={reload} />}` y `{statusTarget && <AuditorStatusConfirmDialog key={statusTarget.id} … onSuccess={reload} />}` (patrón `UsersTable.tsx:185-203`).
- Actualización sin patching optimista: todo éxito → `reload()` de `useUsers`.

### 5.2 `AuditorFormModal`

- Props: `open`, `onOpenChange`, `onSuccess`. Solo modo create.
- `Modal` con `title="Crear auditor"`, `description="Registra un nuevo usuario con rol de auditor en el sistema."`, `size="md"`; footer con `Cancelar` (`secondary`, `disabled={isLoading}`) y «Crear auditor» (`type="submit"`, `form="auditor-form"`, `isLoading`, `loadingText="Creando…"`).
- Formulario RHF + `zodResolver(createUserSchema)`, `noValidate`, `space-y-4`:
  - `firstName` / `lastName` — `Input` en grid `sm:grid-cols-2`, `required`, `maxLength={NAME_MAX_LENGTH}`.
  - `email` — `Input type="email"`, `required`, `autoComplete="email"`.
  - `password` — `PasswordInput`, `helper` con la lista `PASSWORD_RULES`, `required`, `autoComplete="new-password"`.
  - `confirmPassword` — `PasswordInput`, «Confirmar contraseña», `required`, `autoComplete="new-password"`.
- `FORM_FIELDS` con las cinco rutas para `applyServerErrors` y para enfocar el primer campo con error en el fallo de validación de cliente (`document.getElementById(id).focus({ preventScroll: true })`, como `UserFormModal.tsx:113-123`).
- `useAsyncAction` construye el payload inyectando `roleId: TEMPORARY_AUDITOR_ROLE_ID` y `status: 'ACTIVE'`; `confirmPassword` **no** se envía.
- `onSuccess`: cerrar + `notify.success('Auditor creado correctamente')` + `onSuccess()`.
- `onError`: 409 sin `fields` → error raíz con `ERROR_MESSAGES.userEmailAlreadyRegistered`; en cualquier otro caso `applyServerErrors`. El error raíz se muestra con `<Alert variant="error">` al final del formulario.

### 5.3 `AuditorStatusConfirmDialog`

- Props: `auditor`, `open`, `onOpenChange`, `onSuccess`. Una sola acción: `disableUser(auditor.id)`.
- `ConfirmDialog` con `destructive={false}`, `title="Desactivar auditor"`, `description` explicando que la cuenta no se elimina, queda desactivada y sin poder iniciar sesión, `confirmLabel="Desactivar auditor"`, `cancelLabel="Cancelar"`, `isLoading`, `loadingText="Desactivando…"`.
- `onSuccess`: cerrar + `notify.success('Auditor desactivado')` + `onSuccess()`.
- `onError`: cerrar + `notify.error(auditorStatusErrorMessage(error))` con helper local y mapa de códigos `AUDITOR_STATUS_ERROR_MESSAGES` inicialmente vacío (vía de ajuste cuando se confirme el contrato), y esta precedencia:
  1. `error.code` presente en el mapa local → ese mensaje;
  2. `409` → `ERROR_MESSAGES.auditorLastActive` («Debe existir al menos un auditor activo en el sistema.»);
  3. `403` → `ERROR_MESSAGES.userRequiresAdmin`;
  4. `404` → `ERROR_MESSAGES.userNotFound`;
  5. resto → `error.message` (401 ya lo resuelve el interceptor de `axios.ts`).

### 5.4 Regla de mínimo un auditor activo

- La UI **no** deshabilita la acción de desactivar: no existe una forma fiable de conocer el total de auditores activos a partir de un listado paginado y filtrable, y no se añade una petición de conteo.
- La acción se ofrece en cualquier fila `ACTIVE`; el diálogo de confirmación es el punto de control explícito.
- El `409` del backend se presenta como toast con el mensaje propio, sin toast genérico de conflicto.
- La regla no altera la navegación: tras el rechazo la lista no se recarga y la fila conserva su estado.

---

## 6. Flujo de datos

```
ManagementLayout (AuthGuard ADMINISTRATOR|AUDITOR)
  └── routes/index.tsx
        └── RoleGuard allowedRoles=[ADMINISTRATOR] deniedFallback=SettingsAccessDenied
              └── SettingsLayout (<Outlet/>)
                    └── Outlet
                          ├── /users    → SettingsUsersPage   → UsersTable   → useUsers(ADMINISTRATOR)
                          └── /auditors → SettingsAuditorsPage → AuditorsTable → useUsers(AUDITOR)
                                                   ├── AuditorFormModal          → POST   /api/v1/users
                                                   └── AuditorStatusConfirmDialog → PATCH  /api/v1/users/{id}/disable
```

---

## 7. Manejo de errores

| Operación                   | Código | Tratamiento                                                                                                             |
| --------------------------- | ------ | ----------------------------------------------------------------------------------------------------------------------- |
| `GET /users?role=AUDITOR`   | 400    | `normalize` → `ERROR_MESSAGES.unexpected`; `Alert` de error de `DataTable` con botón «Reintentar» (`onRetry={reload}`). |
| `GET /users?role=AUDITOR`   | 401    | Interceptor de `axios.ts` → `handleUnauthorized()`; el hook descarta el error por `causedByCancel`. Sin mensaje propio. |
| `GET /users?role=AUDITOR`   | 403    | `ERROR_MESSAGES.forbidden` en el `Alert` de la tabla.                                                                   |
| `POST /users`               | 400    | `applyServerErrors` → errores junto al campo; sin campos reconocidos → `Alert variant="error"` en el modal.             |
| `POST /users`               | 401    | Interceptor. Sin toast adicional.                                                                                       |
| `POST /users`               | 403    | `ERROR_MESSAGES.forbidden` como error raíz del modal.                                                                   |
| `POST /users`               | 409    | Error raíz «El correo electrónico ya está registrado.»; si el backend envía `fields`, se asignan al campo `email`.      |
| `PATCH /users/{id}/disable` | 401    | Interceptor.                                                                                                            |
| `PATCH /users/{id}/disable` | 403    | Toast `ERROR_MESSAGES.userRequiresAdmin`.                                                                               |
| `PATCH /users/{id}/disable` | 404    | Toast `ERROR_MESSAGES.userNotFound`.                                                                                    |
| `PATCH /users/{id}/disable` | 409    | Toast `ERROR_MESSAGES.auditorLastActive`.                                                                               |

No se modifica `src/shared/lib/api/normalize.ts`: el `409` genérico de `ERROR_MESSAGES.conflict` conserva su redacción y el texto específico se resuelve en el componente (mismo precedente que `UserStatusConfirmDialog` y la Tarea 143).

---

## 8. Accesibilidad y responsive

- `DataTable` aporta la región con `aria-label`, `aria-busy`, skeleton de carga, resumen con `role="status"` y el volcado a `<dl>` en `< sm`. Se reutiliza sin cambios.
- `Modal` y `ConfirmDialog` aportan `aria-modal`, foco inicial en el `<h2>`, trap de foco, cierre con `Escape`/backdrop y restauración del foco.
- `Input` y `PasswordInput` ya emiten `aria-invalid`, `aria-describedby` (`{id}-error` / `{id}-helper`) y `aria-required` a partir de `error`, `helper` y `required`; el mensaje de error se renderiza con `role="alert"`.
- Iconos decorativos con `aria-hidden="true"`; los botones solo-icono llevan `aria-label` en español y van envueltos en `Tooltip`.
- Objetivo táctil `min-h-11` en botones; el formulario pasa a una columna en `< sm` vía `sm:grid-cols-2`.
- Un solo `h1` por página y `usePage('Auditores')` actualiza `document.title` y mueve el foco a `#main-content` al cambiar de sección.
- Checklist completo de `docs/DESIGN_SYSTEM.md` §20.15 antes de cerrar.

---

## 9. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

- **Sidebar:** «Auditores» aparece como enlace (no `<span aria-disabled>`), sin el texto «Próximamente»; el desplegable se autoexpande al entrar por URL; el ítem activo lleva `aria-current="page"`; en el drawer móvil navegar a «Auditores» cierra el drawer.
- **RBAC:** `AUDITOR` no ve «Configuración» en sidebar ni drawer; al entrar a `/management/settings/auditors` por URL ve «Acceso denegado» y **no** se realiza ninguna llamada a `/api/v1/users` (verificar en Network). `ELECTOR` sigue bloqueado por `ManagementLayout`.
- **Listado:** la petición lleva `role=AUDITOR`; paginación con `meta`; búsqueda con debounce de 300 ms; filtro de estado; «Limpiar filtros»; estado vacío con y sin filtros; skeleton de carga; error con «Reintentar».
- **Crear:** el payload contiene `firstName`, `lastName`, `email`, `password`, `roleId=8cc38cf4-…` y `status=ACTIVE`, y **no** `confirmPassword`; contraseñas distintas → error en el campo y foco en él; 201 → toast + refresco + modal cerrado; doble envío bloqueado; 400 → errores por campo; 409 → «El correo electrónico ya está registrado.»; 401 → redirección a login sin segundo toast; Esc/backdrop/cierre sin llamada.
- **Alta de administrador (regresión):** el nuevo campo `confirmPassword` valida igual que en auditores y no altera el payload de `POST /api/v1/users`.
- **Desactivar:** la acción solo aparece en filas `ACTIVE`; confirmación → toast + refresco; 404/403/409 con los mensajes de §7; cancelar no llama a la API.
- **No implementado:** no existen acciones de editar, eliminar, activar, restablecer contraseña ni de ver detalle en la tabla, en el diálogo ni en el servicio.
- **A11y:** navegación completa por teclado en tabla, modal y diálogo; foco visible; un solo `h1`; `npm run lint` sin errores de `jsx-a11y`.
