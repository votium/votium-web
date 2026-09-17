# Tarea 163 — Refactor del layout principal: sidebar responsive y header adaptativo

> Branch: `feat/ts-163-refactor-layout-sidebar-header`
> Scope: refactorizar el `ManagementLayout` (portal de gestión, roles `ADMINISTRATOR` y `AUDITOR`): sidebar con cajón responsive (drawer) en móvil, resaltado de ruta activa, textos al español, header adaptativo y menú de perfil desplegable con cierre de sesión. **No** alcanza al `ElectorLayout` (decisión confirmada).

---

## 1. Decisiones confirmadas

| Tema             | Decisión                                                                                                                                                                                                                           |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alcance          | Solo `ManagementLayout`. El `ElectorLayout` (nav horizontal en header) queda intacto. Único impacto compartido: el texto de `SkipLink` (compone ambos layouts).                                                                    |
| Breakpoint       | `lg` = 1024px (el ya usado por el layout en `ManagementLayout.tsx:43` y `ManagementSidebar.tsx:44`). `< lg` → hamburguesa + drawer; `>= lg` → sidebar fijo visible.                                                                |
| Drawer           | Reutilizar el patrón `<dialog>` nativo + `showModal()` de `ui/modal.tsx` (Escape, focus trap/restauración, scroll lock, `::backdrop`) en lugar de crear un overlay manual.                                                         |
| Menú de perfil   | Dropdown por clic (se elimina el `onMouseEnter`). Contenido: nombre, rol, correo e ítem **Cerrar sesión**. Se elimina el botón `Logout` separado del header (la lógica de logout queda en `ManagementLayout` y se pasa como prop). |
| Idioma           | Sin librería i18n nueva: no existe infraestructura de i18n en el proyecto y las páginas/módulos ya son es-ES hardcodeado. Se traducen los textos del layout/nav/tooltips a español.                                                |
| Etiquetas de nav | Panel, Elecciones, Candidatos, Votantes, Registros, Configuración. Coinciden con los `usePage` ya existentes (`Candidatos`, `Votantes`, `Cargar votantes`). Roles visibles: "Administrador", "Auditor".                            |
| Iconos           | Lucide por ítem de nav (ya es la librería única del proyecto, DESIGN_SYSTEM §9). Refuerzan el estado activo sin depender solo del color.                                                                                           |
| `ADMIN_ONLY_...` | Se mantiene `ADMIN_ONLY_MANAGEMENT_PAGES` en `constants.ts`; el filtrado por rol se centraliza en la config de nav nueva.                                                                                                          |
| Estado de drawer | Estado local `useState` en `ManagementLayout` (UI transitoria). No se crea `useAppStore` (documentado en ARCHITECTURE.md pero inexistente y no necesario aquí).                                                                    |

---

## 2. Archivos

### Nuevos — `src/shared/components/layouts/`

| Archivo                | Responsabilidad                                                                                                                                                                                                                                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `management-nav.ts`    | Config central de navegación de gestión: array de í­tems `{ label, to, icon }` (Panel/Elecciones/Candidatos/Votantes/Registros) + `{ label, to, icon }` para Configuración (admin-only). Helper `getManagementNav(role)` que devuelve los ítems visibles según rol (usuarios no-`ADMINISTRATOR` sin Configuración).                            |
| `SidebarNav.tsx`       | Render compartido de los enlaces: `Link` por ítem con estado activo (`isRouteActive`, `exact` para Panel), `aria-current="page"`, clases hover/active/focus-visible. Props: `{ nav, onNavigate? }` (`onNavigate` para cerrar el drawer al pulsar).                                                                                             |
| `ManagementDrawer.tsx` | Cajón móvil: `<dialog>` nativo posicionado a la izquierda (fuera de pantalla al cerrar), texto `aria-label="Menú de navegación"`, `aria-modal="true"`, botón de cierre (`aria-label="Cerrar menú"`), `SidebarNav` dentro, backdrop (mousedown fuera cierra), `cancel` (Escape) cierra, scroll lock de `body`. Props: `{ open, onOpenChange }`. |

### Modificados

| Archivo                                       | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ManagementSidebar.tsx`                       | Consume `management-nav.ts` + `SidebarNav`. Se oculta en móvil (`hidden lg:flex`) y en desktop se convierte en columna fija con superficie (`bg-white border rounded-lg p-3`, `lg:sticky lg:top-0`, `w-60`). Elimina `NavItem`, `managementNav`, `adminOnlyNav`, `navLinkClasses` y el mapeo manual de `Link`.                                                                                                                                      |
| `ManagementLayout.tsx`                        | Añade estado `sidebarOpen`; hamburguesa en el header (`lg:hidden`, target >= 44px, `aria-expanded`, `aria-controls`, `aria-label` dinámico "Abrir/Cerrar menú de navegación"); renderiza `<ManagementDrawer>`; elimina el botón `Logout`; `handleLogout` se pasa a `<UserMenu onLogout={handleLogout}>`.                                                                                                                                            |
| `UserMenu.tsx`                                | Dropdown activado por clic (sin hover): trigger con `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`, ≥44px; panel `role="menu"` con `aria-label="Menú de usuario"`, cierre con Escape (restaura foco al trigger), `useClickOutside`, bloque de info (nombre/rol/correo) como contenido no-interactivo (`role="presentation"`), ítem "Cerrar sesión" (`role="menuitem"`, botón nativo). Props: `{ onLogout }`. Etiquetas de rol en español. |
| `layouts/index.ts`                            | Re-exporta `ManagementDrawer` (y `SidebarNav` si se reutiliza fuera).                                                                                                                                                                                                                                                                                                                                                                               |
| `SkipLink.tsx`                                | Texto → "Saltar al contenido principal".                                                                                                                                                                                                                                                                                                                                                                                                            |
| `PageHeader.tsx`                              | Ajuste mínimo para admitir la hamburguesa sin overflow: contenedor interno con `gap`, `min-w-0`, logo `shrink-0`. Sin cambios de API.                                                                                                                                                                                                                                                                                                               |
| `components/auth/SessionRestorer.tsx` (menor) | Texto de carga → "Cargando…" (texto de layout aún en inglés).                                                                                                                                                                                                                                                                                                                                                                                       |

No se modifica: `routes/index.tsx`, `constants.ts`, `utils/routes.ts` (`isRouteActive` se reutiliza tal cual), `ElectorLayout.tsx`, ni el resto de `ui/`.

---

## 3. Detalles de implementación

### 3.1 `management-nav.ts`

- Ítems (etiquetas en español + íconos Lucide):

| Etiqueta      | Ruta                                    | Ícono             |
| ------------- | --------------------------------------- | ----------------- |
| Panel         | `ROUTES.protected.management.dashboard` | `LayoutDashboard` |
| Elecciones    | `…management.elections`                 | `Vote`            |
| Candidatos    | `…management.candidates`                | `Users`           |
| Votantes      | `…management.electors`                  | `UserCheck`       |
| Registros     | `…management.logs`                      | `ScrollText`      |
| Configuración | `…management.settings` (solo admin)     | `Settings`        |

- Tipado local `ManagementNavItem { label: string; to: string; icon: LucideIcon }`.
- `getManagementNav(role: UserRole)` → `[...base] + (role === ADMINISTRATOR ? [config] : [])`. Referencia `USER_ROLES` y `ROUTES` desde `constants.ts` (no rutas literal).

### 3.2 `SidebarNav.tsx`

- `<nav aria-label="Navegación de gestión">` (mismo `aria-label` que el sidebar actual, traducido).
- Por ítem: `Link` con ícono (`aria-hidden`), label, `aria-current={isRouteActive(path, to, { exact: to === dashboard }) ? 'page' : undefined}`.
- Clases: configuración activa `bg-primary-50 text-primary-700 font-semibold` (cumple contraste ≥ 4.8:1 según tabla de DESIGN_SYSTEM §20.1); base `hover:bg-neutral-100 hover:text-primary-700`; `focus-visible:ring-2 ring-primary-500 outline-none`; alto de fila ≥ 44px (touch) con `rounded-md px-3 py-2.5`.
- `onNavigate?` se invoca en `onClick` (para cerrar el drawer).

### 3.3 `ManagementDrawer.tsx` (móvil, `< lg`)

- Copia el patrón de `ui/modal.tsx`: `<dialog>` con `showModal()`/`close()`, `cancel` → cierra (Escape nativo), mousedown fuera del rectángulo → cierra, `document.body.style.overflow` lock mientras abierto, limpieza en unmount.
- Posicionamiento del drawer: reemplazar el centrado del modal por `fixed inset-y-0 left-0 h-full w-80 max-w-[85%] m-0 max-h-none rounded-r-lg rounded-l-none`, contenido `flex flex-col`, overlay `backdrop:bg-neutral-950/50`.
- Header del drawer: título "Navegación" (o el `AppLogo` pequeño) + botón de cierre `X` (44px, `aria-label="Cerrar menú"`).
- Contenido: `SidebarNav` con `onNavigate={() => onOpenChange(false)}`. Cuando se navega por enlace, **no** restaurar foco a la hamburguesa (lo gestiona `usePage` al enfocar `main`); sí restaurar en cierre por Escape/backdrop/cierre.
- `aria-label="Menú de navegación"`, `aria-modal="true"`; visible solo cuando `open` (`hidden open:flex`), para no duplicar el landmark del sidebar desktop cuando drawer está cerrado.

### 3.4 `ManagementLayout.tsx`

- Header (izquierda → derecha): hamburguesa (`Menu`/`X` de Lucide según estado, `lg:hidden`, `h-11 w-11`, `variant="ghost"` o botón equivalente con `focus-visible`) + `AppLogo` + (derecha) `UserMenu onLogout={handleLogout}`.
- Hamburguesa: `aria-expanded={sidebarOpen}`, `aria-controls="management-drawer"` (id del `<dialog>`), `aria-label={sidebarOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}`.
- Cuerpo: `ManagementSidebar` (desktop) + `<main id="main-content">` sin cambios de estructura; gap/superficie por defecto ya separan nav y contenido (`gap-6 lg:gap-8`).
- `handleLogout` sin cambios de lógica (solo se mueve la invocación al dropdown).

### 3.5 `UserMenu.tsx`

- Trigger (clic): nombre (`user.name ?? user.email ?? 'Usuario'`) + badge de rol con etiqueta es ("Administrador"/"Auditor"/"Elector"). `aria-haspopup="menu"`, `aria-expanded`, `aria-controls={menuId}`, ≥44px, `focus-visible` ring.
- Panel `role="menu"` id `menuId`, `aria-label="Menú de usuario"`, superficie blanca `border rounded-md shadow-lg`, `right-0`.
  - Bloque informativo (nombre, rol etiquetado, correo) con `role="presentation"` (no es ítem de menú).
  - Acción "Cerrar sesión" (`role="menuitem"`, botón nativo) con ícono `LogOut` y `hover`/`focus-visible`. Dispara `onLogout`.
- Cierre: Escape (restaura foco al trigger vía ref), click/touch fuera (`useClickOutside`), selección de "Cerrar sesión". Se elimina el `onMouseEnter/onMouseLeave` y el overlay `fixed inset-0` actual.
- Referencia al trigger en `useRef` para restaurar foco.

### 3.6 Textos a traducir (resumen)

| Actual (en)                                                     | Nuevo (es)                                                             |
| --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Management navigation                                           | Navegación de gestión                                                  |
| Dashboard / Elections / Candidates / Electors / Logs / Settings | Panel / Elecciones / Candidatos / Votantes / Registros / Configuración |
| Logout                                                          | Cerrar sesión                                                          |
| Skip to main content                                            | Saltar al contenido principal                                          |
| User (fallback)                                                 | Usuario                                                                |
| ADMINISTRATOR / AUDITOR (badge)                                 | Administrador / Auditor                                                |
| Loading… (`SessionRestorer`)                                    | Cargando…                                                              |
| (hamburguesa)                                                   | Abrir/Cerrar menú de navegación                                        |

---

## 4. Accesibilidad (DESIGN_SYSTEM §20)

1. **Teclado**: hamburguesa = Enter/Space; drawer = Escape cierra y restaura foco; enlaces navegables con Tab; dropdown = Tab con navegación natural, Escape cierra y restaura foco al trigger; sin trampa de foco.
2. **ARIA**: `aria-expanded` + `aria-controls` en hamburguesa y trigger del UserMenu; `aria-current="page"` en el enlace activo; `aria-modal="true"` + label en el drawer; `role="menu"`/`role="menuitem"` en el dropdown; íconos `aria-hidden`.
3. **Estados**: hover, `focus-visible` (ring primary, ≥ 2px, contraste ≥ 3:1) y activo (`bg-primary-50 text-primary-700` + `aria-current`) visibles en todas las resoluciones.
4. **Contenido í­ntegro**: un solo `<main>` por página (se conserva); un solo landmark `nav` activo en cada resolución (drawer cerrado oculto con `hidden`).
5. **Touch targets** ≥ 44×44px en hamburguesa, cierre y menú de perfil (DESIGN_SYSTEM §20.12).
6. **Reduced motion**: respetado por el override global de `index.css`; las transiciones del drawer usan `transition-*` estándar.
7. Lint con `eslint-plugin-jsx-a11y` (ya activo) y checklist §20.15 antes de cerrar.

---

## 5. Verificación

- `npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

1. Desktop (≥ lg): sidebar fijo visible sin hamburguesa; ítem activo resaltado (`bg-primary-50` + `aria-current`) según ruta (Panel exacto; Elecciones/Candidatos/Votantes/Registros/Configuración por prefijo, p. ej. `/management/electors/import` mantiene "Votantes" activo).
2. Móvil (< lg): hamburguesa abre drawer desde la izquierda con backdrop; backdrop/Escape/cierre X lo cierran; foco restaurado a la hamburguesa; navegar por enlace cierra y foco va a `<main>`; scroll de `body` bloqueado mientras abierto.
3. Header móvil (~375px): sin desbordamiento ni solapamiento; logo + hamburguesa + `UserMenu` en fila.
4. `UserMenu`: abre por clic (no hover), muestra nombre/rol/correo y "Cerrar sesión"; cierra con Escape y click fuera; "Cerrar sesión" ejecuta el logout y redirige a `roleLogin(role)` (mismo flujo actual).
5. Rol auditor (sin Configuración): ítem ausente en sidebar y drawer; admin lo ve en ambos.
6. Keyboard: recorrido completo hamburguesa → drawer → enlaces → dropdown con foco visible.
7. Español: ningún texto en inglés en header/sidebar/drawer/SkipLink; tooltips existentes ya es-ES.
