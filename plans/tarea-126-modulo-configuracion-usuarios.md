# Tarea 126 — Módulo de configuración con navegación lateral interna

> Sidebar: "Configuración" pasa de enlace a desplegable (Usuarios / Auditores).
> Nuevo módulo `settings` (shell + nav interna + guard ADMINISTRATOR) y módulo
> `users` (listado, modal de creación, desactivación) sobre `DataTable`, `Modal`,
> `ConfirmDialog`, RHF + Zod, `useAsyncAction` y `notify`.
> Réplica de los patrones ya implementados en candidatos (Tareas 131/132) y
> votantes (Tareas 133/143).

---

## 1. Decisiones confirmadas

| Tema                | Decisión                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Bloqueo de rol      | `Configuración` **se sigue ocultando** en el sidebar a `AUDITOR` (sin cambios en `getManagementNav`). Si un auditor entra por URL directa, la ruta renderiza la vista **"Acceso denegado"** en el sitio (no redirige). Esto **revierte** la redirección actual de `SettingsPage.tsx:9` y queda por encima de `plans/frontend-routing-navigation-architecture.md:238,259`. |
| Rutas               | Anidadas en inglés: `/management/settings` (índice → `replace` a `/users`), `/management/settings/users`, `/management/settings/auditors`. Sin recarga de página (React Router).                                                                                                                                                                                          |
| Ítem padre          | "Configuración" deja de ser enlace: es `<button>` con `aria-expanded`/`aria-controls`; sus hijos son enlaces. Se autoexpande si una sección hija está activa.                                                                                                                                                                                                             |
| Nav interna móvil   | Un único `<nav>` que en `≥ lg` es vertical y en `< lg` se convierte en fila de pestañas con scroll horizontal. Mismo DOM, mismo `aria-current`, sin botón adicional.                                                                                                                                                                                                      |
| `roleId`            | **UUID fijo en string**: `242755e7-d9f9-4ec4-a9a5-a3bc8d61ab63`, constante temporal hasta que exista `GET /api/v1/roles`. No se expone en el formulario.                                                                                                                                                                                                                  |
| Filtro de rol       | `GET /api/v1/users` se llama siempre con `role=ADMINISTRATOR` (reutilizando `USER_ROLES.ADMINISTRATOR`).                                                                                                                                                                                                                                                                  |
| Contrato de listado | Confirmado: `{ data: UserDTO[], meta: { page, limit, total, totalPages } }`; `UserDTO = { id, firstName, lastName, email, role: { id, name }, status, createdAt, updatedAt }`.                                                                                                                                                                                            |
| `Auditores`         | Visible pero **no navegable** (`aria-disabled="true"` + texto "Próximamente") en el desplegable del sidebar y en la nav interna. La ruta `/management/settings/auditors` sí se registra y muestra un placeholder si se accede por URL.                                                                                                                                    |
| Contraseña          | Solo mínimo 8 caracteres (el proyecto no define política). El resto de la validación vive en el backend (400).                                                                                                                                                                                                                                                            |
| Desactivar          | Solo `PATCH /api/v1/users/{id}/disable`. **Editar, eliminar y activar no se exponen** en la UI (ni botones ni servicios).                                                                                                                                                                                                                                                 |
| `status` del alta   | Fijo `ACTIVE`, inyectado en el payload. No es campo de formulario.                                                                                                                                                                                                                                                                                                        |
| Gestión de estado   | Hooks propios con `useState`/`useEffect` (patrón `useCandidates.ts`), **sin TanStack Query** (no está instalado pese a lo que dice `docs/ARCHITECTURE.md:339-344`).                                                                                                                                                                                                       |
| Idioma de la UI     | Español en etiquetas, botones, toasts y estados vacíos (excepción: los `aria-label` de cierre de `Modal`/`PasswordInput`, que ya están en inglés en el código base).                                                                                                                                                                                                      |

**Pendiente conocido:** el UUID de `roleId` es provisional. Al integrarse `GET /api/v1/roles`, la constante pasa a ser el `id` del rol `ADMINISTRATOR` retornado por el endpoint y el payload se arma con el valor fetched.

---

## 2. Archivos

### Nuevos — guard

| Archivo                                    | Responsabilidad                                                                                                                                                                                                                                                                                                    |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/shared/components/auth/RoleGuard.tsx` | Espejo de `AuthGuard` con salida distinta: si el rol no está permitido **renderiza `deniedFallback`** en lugar de navegar. `status === 'unknown'` → mismo `LoadingFallback`; no autenticado → `<Navigate to={redirectTo} replace>`. Props: `children`, `allowedRoles`, `redirectTo`, `deniedFallback`, `fallback`. |

### Nuevos — módulo `settings`

| Archivo                                                    | Responsabilidad                                                                                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/settings/settings-nav.ts`                     | `SETTINGS_NAV: SettingsNavItem[]` con `Usuarios` (`/management/settings/users`, icono `UserCog`) y `Auditores` (deshabilitado, `disabled: true`, `hint: 'Próximamente'`, icono `ShieldCheck`).                                                                                                                                      |
| `src/modules/settings/components/SettingsLayout.tsx`       | Shell del módulo: `<div className="flex flex-col gap-6 lg:flex-row lg:items-start">` con `<SettingsNav />` + `<div className="min-w-0 flex-1"><Outlet /></div>`. **No** renderiza `h1` ni llama `usePage` (los owns cada página).                                                                                                   |
| `src/modules/settings/components/SettingsNav.tsx`          | `<nav aria-label="Secciones de configuración">` + `<ul>` responsive (vertical `≥ lg`, fila con `overflow-x-auto` en `< lg`). Enlace activo: `aria-current="page"` vía `isRouteActive(pathname, to, { exact: true })` y estilos de `SidebarNav.tsx:32-35`. Ítem deshabilitado: `<span aria-disabled="true">` + texto "Próximamente". |
| `src/modules/settings/components/SettingsAccessDenied.tsx` | Vista de acceso denegado: `usePage('Acceso denegado')`, `h1` "Acceso denegado" y `EmptyState` (icono `ShieldX`) con título "No tienes permisos para acceder a Configuración" y acción `Button` que navega con `useNavigate()` a `ROUTES.protected.management.dashboard`.                                                            |
| `src/modules/settings/components/index.ts`                 | Barrel de los tres componentes.                                                                                                                                                                                                                                                                                                     |
| `src/modules/settings/index.ts`                            | Barrel del módulo (`SettingsLayout`, `SettingsNav`, `SettingsAccessDenied`, `SETTINGS_NAV`).                                                                                                                                                                                                                                        |

### Nuevos — módulo `users`

| Archivo                                                    | Responsabilidad                                                                                                                                                                                                                                                                                          |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/users/types/user.types.ts`                    | `UserStatus = 'ACTIVE' \| 'INACTIVE'`; `User { id, firstName, lastName, email, role: { id, name: UserRole }, status, createdAt: Date, updatedAt: Date }`; `UserFilters { search: string; status: UserStatus \| '' }`; `UserQueryParams { search?, status?, role, page, limit }`.                         |
| `src/modules/users/types/user.dto.ts`                      | `UserRoleDTO { id, name }`; `UserDTO` (fechas `string`, `role: UserRoleDTO`); `UsersMeta`; `UsersListResponse`; `CreateUserPayload { firstName, lastName, email, password, roleId, status }`.                                                                                                            |
| `src/modules/users/types/index.ts`                         | Barrel.                                                                                                                                                                                                                                                                                                  |
| `src/modules/users/mappers/user.mapper.ts`                 | `toDomain` (fechas → `Date`; `status as UserStatus`; `role.name as UserRole`), `toDomainList`, `toListResult` → `{ users, total, totalPages }` desde `response.meta`. Réplica de `candidate.mapper.ts`.                                                                                                  |
| `src/modules/users/mappers/index.ts`                       | Barrel (exporta además el tipo `UserListResult`).                                                                                                                                                                                                                                                        |
| `src/modules/users/services/user.service.ts`               | `getUsers(filters, page, limit)` → `apiClient.get<UsersListResponse>(API_ENDPOINTS.users.root, { params: { search, status, role: USER_ROLES.ADMINISTRATOR, page, limit } })`; `createUser(payload)` → `POST` (`Promise<void>`); `disableUser(id)` → `PATCH \`${root}/${id}/disable\`` (`Promise<void>`). |
| `src/modules/users/services/index.ts`                      | Barrel.                                                                                                                                                                                                                                                                                                  |
| `src/modules/users/hooks/useUsers.ts`                      | Réplica de `useCandidates.ts`: `page`/`limit` en `useSearchParams`, debounce 300 ms, `reload()` por `reloadKey`, corrección cuando `page > totalPages`, `clearFilters`, `hasActiveFilters`. Exporta `PAGE_SIZE_OPTIONS`. Filtros: `search`, `status`.                                                    |
| `src/modules/users/hooks/index.ts`                         | Barrel.                                                                                                                                                                                                                                                                                                  |
| `src/modules/users/schemas/user-form.schema.ts`            | `createUserSchema` (`firstName`, `lastName` trim 1–100; `email` con `z.string().email(...)`; `password` `min(8)`) + `PASSWORD_MIN_LENGTH`. `roleId`/`status` **fuera** del schema. Mensajes en español.                                                                                                  |
| `src/modules/users/schemas/index.ts`                       | Barrel.                                                                                                                                                                                                                                                                                                  |
| `src/modules/users/components/UsersTable.tsx`              | `DataTable` + `toolbarActions` ("Crear usuario") + filtros `search`/`status` + estado vacío con/sin filtros + acción de fila única. Ver §5.4.                                                                                                                                                            |
| `src/modules/users/components/UserFormModal.tsx`           | Modal de alta (solo create). Ver §5.5.                                                                                                                                                                                                                                                                   |
| `src/modules/users/components/UserStatusConfirmDialog.tsx` | `ConfirmDialog` de desactivación + mapeo de errores. Ver §5.6.                                                                                                                                                                                                                                           |
| `src/modules/users/components/index.ts`                    | Barrel.                                                                                                                                                                                                                                                                                                  |
| `src/modules/users/index.ts`                               | Barrel del módulo (componentes, hooks, servicios, schemas, tipos).                                                                                                                                                                                                                                       |

### Nuevos — páginas

| Archivo                                                  | Responsabilidad                                                                                                                                             |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/pages/management/settings/SettingsUsersPage.tsx`    | Patrón `CandidatesPage.tsx`: `usePage('Usuarios administradores')`, `section aria-labelledby` + `h1` "Usuarios administradores" + `<UsersTable />`.         |
| `src/pages/management/settings/SettingsAuditorsPage.tsx` | `PagePlaceholder` (`src/shared/components/PagePlaceholder.tsx`) con `title="Auditores"` y descripción de sección en desarrollo. Ya aporta `h1` + `usePage`. |

### Modificados

| Archivo                                           | Cambio                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`                  | Añadir `ROUTES.protected.management.settingsUsers` (`/management/settings/users`) y `settingsAuditors` (`/management/settings/auditors`); `API_ENDPOINTS.users = { root: '/api/v1/users' }`; `TEMPORARY_ADMINISTRATOR_ROLE_ID = '242755e7-d9f9-4ec4-a9a5-a3bc8d61ab63'`; en `ERROR_MESSAGES`: `userEmailAlreadyRegistered`, `userSelfDisable`, `userNotFound`, `userRequiresAdmin`. |
| `src/shared/components/auth/index.ts`             | Exportar `RoleGuard`.                                                                                                                                                                                                                                                                                                                                                               |
| `src/shared/components/layouts/nav.types.ts`      | Ampliar `NavItem` con `children?: NavItem[]`, `disabled?: boolean` y `hint?: string`. El filtro `available !== false` se mantiene igual.                                                                                                                                                                                                                                            |
| `src/shared/components/layouts/management-nav.ts` | `settingsNavItem` pasa a grupo: conserva `to: ROUTES.protected.management.settings` (solo para calcular el estado activo del grupo) y añade `children` con Usuarios (activo) y Auditores (`disabled: true`, `hint: 'Próximamente'`). Sigue únicamente para `ADMINISTRATOR`.                                                                                                         |
| `src/shared/components/layouts/SidebarNav.tsx`    | Render de grupos y de ítems deshabilitados. Ver §5.2.                                                                                                                                                                                                                                                                                                                               |
| `src/routes/index.tsx`                            | Eliminar el `lazyImport` de `SettingsPage`; añadir los de `SettingsLayout`, `SettingsUsersPage`, `SettingsAuditorsPage`; reemplazar la entrada `{ path: 'settings' }` por la ruta anidada envuelta en `RoleGuard` (§5.3).                                                                                                                                                           |

### Eliminados

| Archivo                                              | Motivo                                                                                                             |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `src/pages/management/SettingsPage.tsx`              | Sustituido por el módulo `settings`; su `AuthGuard` con `redirectTo` es justo el comportamiento que se revierte.   |
| `ADMIN_ONLY_MANAGEMENT_PAGES` (`constants.ts:71-73`) | Constante **muerta** (sin ninguna referencia en `src/`); mantenerla dejaría obsoleta la nueva estructura de rutas. |

---

## 3. Sidebar principal

`NavItem` gana `children`, `disabled` y `hint`. `SidebarNav` mantiene su API (`nav`, `ariaLabel`, `onNavigate`) y su filtrado `available !== false`.

Reglas de render dentro de `<nav>`:

1. **Ítem simple** (sin `children`): se mantiene el `<Link>` actual tal cual (`SidebarNav.tsx:27-41`), incluido `aria-current`.
2. **Ítem deshabilitado** (`disabled: true`): no es enlace. Se renderiza un `<span>` con `aria-disabled="true"`, mismas clases visuales que un enlace pero con `text-neutral-400 cursor-not-allowed`, y un `<span className="text-xs">` con `hint` ("Próximamente"). Nunca recibe foco ni `aria-current` (no comunicar estado solo por color, `DESIGN_SYSTEM.md` §20.5).
3. **Grupo** (con `children`): se extrae un componente local `SidebarNavGroup` (no exportado) en el mismo archivo que encapsula su estado `open`:
   - `<button type="button" aria-expanded={open} aria-controls={panelId}>` con icono, etiqueta y `ChevronRight` que rota con `transition-transform` al abrir. No es enlace.
   - `<ul id={panelId}>` con los hijos a `pl-6` (indentación visual de submenú).
   - Estado inicial: `isRouteActive(location.pathname, item.to)`; `useEffect` que abre el grupo cuando esa condición pasa a ser verdadera (navegar a una sección desde otra parte del portal expande el desplegable).
   - Resaltado visual del padre cuando `isRouteActive(location.pathname, item.to)` es verdadero; el `aria-current="page"` lo lleva **solo** el hijo activo.
   - Teclado: `Enter`/`Space` alternan (botón nativo); `Escape` cierra y devuelve el foco al disparador; `ArrowDown` en el disparador lleva el foco al primer hijo habilitado. El resto se recorre con `Tab` natural.
   - Los hijos heredan `onClick={onNavigate}`, necesario para que `ManagementDrawer` cierre al navegar.

Esto cubre `ManagementSidebar` y `ManagementDrawer` sin cambios en esos dos archivos (ambos ya renderizan `SidebarNav`).

---

## 4. Rutas y guard

Ruta nueva en `src/routes/index.tsx` (dentro de los `children` de `ManagementLayout`, sustituyendo `{ path: 'settings' }`):

```ts
{
  path: ROUTES.protected.management.settings,
  element: (
    <RoleGuard
      allowedRoles={[USER_ROLES.ADMINISTRATOR]}
      redirectTo={ROUTES.public.managementLogin}
      deniedFallback={<LazilyLoaded component={SettingsAccessDenied} />}
    >
      <LazilyLoaded component={SettingsLayout} />
    </RoleGuard>
  ),
  children: [
    { index: true, element: <Navigate to={ROUTES.protected.management.settingsUsers} replace /> },
    { path: 'users', element: <LazilyLoaded component={SettingsUsersPage} /> },
    { path: 'auditors', element: <LazilyLoaded component={SettingsAuditorsPage} /> },
  ],
}
```

- Requiere `Navigate` de `react-router-dom` en `routes/index.tsx`.
- El guard va en el elemento padre: el `AUDITOR` **no** monta `SettingsLayout` ni las páginas hijas, por lo que no se dispara ninguna petición HTTP y no se ve la nav interna.
- `ManagementLayout` ya exige `[ADMINISTRATOR, AUDITOR]`, así que `redirectTo` solo aplica a sesión no autenticada.
- `SettingsAccessDenied` se registra con `lazyImport` (el `deniedFallback` va dentro de `Suspense` vía `LazilyLoaded`).

---

## 5. Módulo `settings` y módulo `users`

### 5.1 Layout y navegación interna

`SettingsLayout` no tiene `h1`: cada página de sección lo aporta, de forma que se mantiene "un solo `h1` por página" (`DESIGN_SYSTEM.md` §20.6) y `usePage` se llama en un único sitio por página. El cambio de sección entre `/users` y `/auditors` cambia el `pathname`, por lo que `usePage` (`usePage.ts:12-21`) ya mueve el foco a `#main-content` y actualiza `document.title` sin trabajo adicional.

`SettingsNav`: un solo `<nav aria-label="Secciones de configuración">` con `<ul className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">`. Cada `<li>` es un `Link` con `min-h-11 shrink-0 whitespace-nowrap px-3 py-2 rounded-md` y los mismos tokens de estado activo que `SidebarNav.tsx:32-35`. En `< lg` la fila de pestañas hace scroll horizontal; no se añade `tabIndex` al contenedor (ya contiene elementos enfocables, y el navegador hace scroll al enfocar un enlace).

### 5.2 Contrato del endpoint de listado

`getUsers` envía siempre `role=ADMINISTRATOR`; el resto se omite cuando está vacío (`search`/`status` → `undefined`), igual que `toQueryParams` en `candidate.service.ts:24-32`. `page`/`limit` viajan como números.

### 5.3 `UsersTable`

- Columnas: `fullName` ("Nombre completo", `firstName` + `lastName`), `email` ("Correo"), `role` ("Rol", `roleLabel(user.role.name)`), `status` ("Estado", `Badge` `success`/`neutral` con "Activo"/"Inactivo"), `createdAt` ("Fecha de creación", `formatDate`), `actions` ("Acciones", `align: 'end'`).
- Filtros: `search` (`type: 'search'`, placeholder "Buscar por nombre o correo…") y `status` (`type: 'select'`, opciones Todos/Activo/Inactivo).
- `toolbarActions`: `Button` con `icon={<Plus />}` y texto "Crear usuario" → abre el modal. Sin `Tooltip` (el botón ya tiene nombre visible; el `Tooltip` queda solo en la acción de fila, como en `CandidatesTable.tsx:43-58`).
- Estados vacío: con filtros ("No se encontraron usuarios" + botón "Limpiar filtros") y sin filtros ("No hay usuarios administradores registrados").
- **Acciones de fila — solo desactivar:** `Button size="sm" variant="ghost" iconOnly` con `Power` y `aria-label={\`Desactivar ${nombre}\`}`, envuelto en `Tooltip`. Se renderiza **solo** si `user.status === 'ACTIVE'`, y va `disabled`cuando`user.id === user.id`(autodeshabilitación, dato de`useAuth().user.id`) con `Tooltip` explicativo "No puedes desactivar tu propia cuenta" (`DESIGN_SYSTEM.md` §10.2). No se implementan editar, eliminar ni activar: no hay botones, handlers ni servicios para ellos.
- Montaje condicional: `{modalOpen && <UserFormModal key="create" … onSuccess={reload} />}` y `{statusTarget && <UserStatusConfirmDialog key={statusTarget.id} … onSuccess={reload} />}` (patrón `CandidatesTable.tsx:242-262`).
- No hace falta gate por rol en la tabla: el módulo completo ya está restringido a `ADMINISTRATOR` por `RoleGuard`.

### 5.4 `UserFormModal` (réplica de `CandidateFormModal`)

- Props: `open`, `onOpenChange`, `onSuccess`. Solo modo create (sin `mode` ni `candidate`).
- `Modal` con `title="Crear usuario"`, `description="Registra un nuevo usuario administrador en el sistema."`, `size="md"`; footer con `Cancelar` (`secondary`, `disabled={isLoading}`) y "Crear usuario" (`type="submit"`, `form="user-form"`, `isLoading`, `loadingText="Creando…"`).
- Formulario RHF + `zodResolver(createUserSchema)`, `noValidate`, `space-y-4`, grid `sm:grid-cols-2`:
  - `firstName` — `Input`, label "Nombres", `autoComplete="given-name"`, `required`.
  - `lastName` — `Input`, label "Apellidos", `autoComplete="family-name"`, `required`.
  - `email` — `Input type="email"`, label "Correo electrónico", `autoComplete="email"`, `required`.
  - `password` — `PasswordInput`, label "Contraseña", `autoComplete="new-password"`, `required`, `helper` indicando el mínimo de 8 caracteres.
- `FORM_FIELDS = ['firstName', 'lastName', 'email', 'password']` para `applyServerErrors`; al fallar la validación de cliente se enfoca el primer campo con error (`document.getElementById(...).focus({ preventScroll: true })`, como `CandidateFormModal.tsx:202-212`).
- `useAsyncAction` construye el payload inyectando los valores fijos: `{ firstName, lastName, email, password, roleId: TEMPORARY_ADMINISTRATOR_ROLE_ID, status: 'ACTIVE' }` (dejar commented el TODO de sustituir el UUID cuando exista `GET /api/v1/roles`).
- `onSuccess`: `onOpenChange(false)` + `notify.success('Usuario creado correctamente')` + `onSuccess()` (la tabla recarga).
- `onError`: si `err.status === 409` y no trae `fields`, `setError('root.serverError', { message: ERROR_MESSAGES.userEmailAlreadyRegistered })`; en cualquier otro caso `applyServerErrors(err, setError, FORM_FIELDS)`. El error raíz se muestra con `<Alert variant="error">` al final del formulario.

### 5.5 `UserStatusConfirmDialog` (réplica de `CandidateStatusConfirmDialog`)

- Props: `user`, `open`, `onOpenChange`, `onSuccess`. Una sola acción: `disableUser(user.id)`.
- `ConfirmDialog` con `destructive={false}`, `title="Desactivar usuario"`, `description` explicando que la cuenta quedará desactivada y sin poder iniciar sesión, `confirmLabel="Desactivar usuario"`, `cancelLabel="Cancelar"`, `isLoading`, `loadingText="Desactivando…"`.
- `onSuccess`: cerrar + `notify.success('Usuario desactivado')` + `onSuccess()`.
- `onError`: cerrar + `notify.error(disableErrorMessage(error))` con helper local:
  1. `error.code` presente en `USER_STATUS_ERROR_MESSAGES` (constante local inicialmente vacía, vía de ajuste cuando se confirme el contrato) → ese mensaje;
  2. `status === 409` → `ERROR_MESSAGES.userSelfDisable`;
  3. `status === 404` → `ERROR_MESSAGES.userNotFound`;
  4. `status === 403` → `ERROR_MESSAGES.userRequiresAdmin`;
  5. resto → `error.message` (401 ya lo resuelve el interceptor de `axios.ts:44-52`).

---

## 6. Flujo de datos

```
ManagementLayout (AuthGuard ADMINISTRATOR|AUDITOR)
  └── routes/index.tsx
        └── RoleGuard allowedRoles=[ADMINISTRATOR] deniedFallback=SettingsAccessDenied
              └── SettingsLayout
                    ├── SettingsNav (Usuarios | Auditores[deshabilitado])
                    └── Outlet
                          ├── /users   → SettingsUsersPage → UsersTable
                          │                 └── useUsers → user.service.getUsers → GET /api/v1/users?search&status&role=ADMINISTRATOR&page&limit
                          │                 ├── UserFormModal (create) → POST /api/v1/users
                          │                 └── UserStatusConfirmDialog → PATCH /api/v1/users/{id}/disable
                          └── /auditors → SettingsAuditorsPage (PagePlaceholder, sin peticiones)
```

Actualización: sin patching optimista; todo éxito → `reload()` de `useUsers`.

---

## 7. Manejo de errores

| Operación                   | Código | Tratamiento                                                                                                                              |
| --------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /users`                | 400    | `normalize` → `ERROR_MESSAGES.unexpected`; se muestra en el `Alert` de error de `DataTable` con botón "Reintentar" (`onRetry={reload}`). |
| `GET /users`                | 401    | Interceptor `axios.ts` → `handleUnauthorized()`; el hook descarta el error por `causedByCancel`. Sin mensaje propio.                     |
| `GET /users`                | 403    | `ERROR_MESSAGES.forbidden` en el `Alert` de la tabla.                                                                                    |
| `POST /users`               | 400    | `applyServerErrors` → errores junto al campo; sin campos reconocidos → `Alert variant="error"` en el modal.                              |
| `POST /users`               | 401    | Interceptor. Sin toast adicional.                                                                                                        |
| `POST /users`               | 403    | `ERROR_MESSAGES.forbidden` como error raíz del modal.                                                                                    |
| `POST /users`               | 409    | Error raíz "El correo electrónico ya está registrado."; si el backend envía `fields`, se asigna al campo `email`.                        |
| `PATCH /users/{id}/disable` | 401    | Interceptor.                                                                                                                             |
| `PATCH /users/{id}/disable` | 403    | Toast `ERROR_MESSAGES.userRequiresAdmin`.                                                                                                |
| `PATCH /users/{id}/disable` | 404    | Toast `ERROR_MESSAGES.userNotFound`.                                                                                                     |
| `PATCH /users/{id}/disable` | 409    | Toast `ERROR_MESSAGES.userSelfDisable`.                                                                                                  |

No se modifica `src/shared/lib/api/normalize.ts` (el `409` genérico de `ERROR_MESSAGES.conflict` sigue con su redacción actual; el texto específico se resuelve en el componente, precedente Tarea 143).

---

## 8. Accesibilidad y responsive

- Desplegable del sidebar: `aria-expanded` + `aria-controls`, `Enter`/`Space`/`Escape`/`ArrowDown`, foco visible con `focus-visible:ring-primary-500` (mismos tokens que `SidebarNav.tsx:33`).
- Nav interna: un solo `<nav>` con `aria-label`, `aria-current="page"` en la sección activa, `min-h-11` en los destinos táctiles y sin `tabIndex` en el contenedor con scroll.
- Ítems deshabilitados: `aria-disabled="true"` + texto "Próximamente" visible (nunca solo color).
- Roles: `aria-hidden="true"` en todos los iconos decorativos; cada botón de icono tiene `aria-label` en español.
- "Acceso denegado": `h1` único, texto explicativo del motivo y del motivo del bloqueo, y acción de retorno al panel.
- `DataTable` y `Modal` conservan sus comportamientos ya accesibles (región con scroll etiquetada, `aria-busy`, skeleton, foco inicial en el `<h2>` del diálogo, trap de foco, cierre con Esc/backdrop y restauración de foco).
- Checklist de `docs/DESIGN_SYSTEM.md` §20.15 antes de cerrar.

---

## 9. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

- **Navegación:** desplegable "Configuración" abre/cierra con ratón, `Enter`, `Space`, `ArrowDown` y `Escape`; se autoexpande al navegar a una de sus secciones; el ítem activo lleva `aria-current="page"`; en el drawer móvil navegar a "Usuarios" cierra el drawer.
- **Layout:** `< lg` la nav interna es una fila con scroll horizontal; `≥ lg` vertical; el `h1` de la sección y el título del documento cambian entre "Usuarios administradores" y "Auditores"; el foco salta a `#main-content` al cambiar de sección.
- **RBAC:** `AUDITOR` no ve "Configuración" en sidebar ni drawer; al entrar a `/management/settings`, `/users` o `/auditors` por URL ve "Acceso denegado" con retorno al panel, y no se realiza ninguna llamada a `/api/v1/users` (verificar en Network). `ELECTOR` sigue bloqueado por `ManagementLayout`.
- **Listado:** paginación con `meta`; búsqueda por nombre/correo con debounce de 300 ms; filtro de estado; botón "Limpiar filtros"; estado vacío con y sin filtros; skeleton de carga; error con "Reintentar"; `role=ADMINISTRATOR` presente en la URL de la petición.
- **Crear:** el payload contiene `firstName`, `lastName`, `email`, `password`, `roleId=242755e7-…` y `status=ACTIVE`; 201 → toast + refresco + modal cerrado; doble envío bloqueado; 400 → errores por campo; 409 → "El correo electrónico ya está registrado."; 401 → redirección a login sin segundo toast; Esc/backdrop/cierre sin llamada.
- **Desactivar:** solo aparece en filas `ACTIVE`; deshabilitado y con explicación en la fila propia; confirmación → toast + refresco; 404/409/403 con los mensajes de §7; cancelar no llama a la API.
- **No implementado:** no existen acciones de editar, eliminar ni activar en la tabla ni servicios asociados.
- **A11y:** navegación completa por teclado en ambas barras laterales, foco visible, un solo `h1` por página, `npm run lint` sin errores de `jsx-a11y`.
