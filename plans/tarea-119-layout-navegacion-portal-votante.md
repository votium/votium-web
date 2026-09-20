# Tarea 119 — Layout y navegación del portal votante

> Objetivo: convertir el `ElectorLayout` existente en el contenedor base del
> portal del votante (vistas de las Tareas 17–22, rutas `/portal/*`) con
> identidad visual, navegación (4 ítems), menú móvil colapsable, información de
> sesión con logout, y adaptar el fondo del login del elector al color primary.
> No implementa las vistas 17–22 (siguen siendo placeholders); solo su estructura.

---

## 1. Decisiones confirmadas

| Tema                       | Decisión                                                                                                                                                                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ítems de navegación        | **4 ítems** en español: Inicio, Historial de votaciones, Guía de usuario, Resultados. Se **elimina** "Proceso" (`/portal/process`) del menú; la vista se alcanza desde Inicio/vista de elección.                                                                    |
| Resultados (gating)        | Siempre visible en esta tarea. Se añade un campo `available` en la config de nav (valor `true`) para habilitar luego el gating por estado `PUBLISHED` cuando las Tareas 17–22 aporten la fuente de estado. Se documenta en código y en este plan.                   |
| Usuario y logout           | Reutilizar `UserMenu` (dropdown con nombre, rol "Elector", correo y "Cerrar sesión"), consistente con el portal de gestión (§22 reutilizar antes de crear). Visible en todas las resoluciones.                                                                      |
| Menú móvil                 | Hamburguesa (`lg:hidden`) + drawer `<dialog>` nativo siguiente el patrón de `ManagementDrawer` (Tarea 163): Escape/backdrop/cierre, focus trap/restauración, scroll lock. El drawer solo contiene navegación (usuario/logout viven en el `UserMenu` del header).    |
| Login de elector           | Tarjeta de `AuthShell` en `variant="primary"`: fondo `primary-500`, textos/indicadores blancos o `primary-100`, inputs blancos (contraste AA), botón submit con superficie blanca reutilizando `variant="secondary"`. Los enlaces tipo texto pasan a `primary-100`. |
| Login de gestión           | Inalterado (`variant="light"` por defecto: tarjeta blanca actual). `ManagementLoginPage`/`ManagementRecoverPage` no se tocan.                                                                                                                                       |
| Recuperación de contraseña | **Fuera de alcance**: `ElectorRecoverPage` y `ManagementRecoverPage` usan `CenteredPage` directo, no `AuthShell`; no son formulario de login. Se dejan sin cambios (observación documentada, no bloqueante).                                                        |
| Footer del portal          | No se crea: la tarea no lo exige ni existe infraestructura previa. El contenedor es header + `<main>` (patrón actual).                                                                                                                                              |
| Idioma                     | Todos los textos del layout/nav en español (convención es-ES del proyecto, ver Tarea 163). Sin librería i18n.                                                                                                                                                       |
| Reuso / alcance            | Se generaliza `SidebarNav` (ariaLabel, ícono opcional, `exact` por ítem, filtro `available`) para que el drawer del elector lo reutilice. El **output visual del portal de gestión no cambia**.                                                                     |

---

## 2. Archivos

### 2.1 Nuevos

| Archivo                                           | Responsabilidad                                                                                                                     |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/layouts/nav.types.ts`      | Tipo compartido `NavItem { label: string; to: string; icon?: LucideIcon; exact?: boolean; available?: boolean }`.                   |
| `src/shared/components/layouts/elector-nav.ts`    | Config de navegación del elector: `ELECTOR_NAV: NavItem[]` con las 4 rutas desde `ROUTES.protected.elector.*`.                      |
| `src/shared/components/layouts/ElectorDrawer.tsx` | Drawer móvil del elector (mismo patrón que `ManagementDrawer`, id `elector-drawer`, `aria-label="Menú de navegación del elector"`). |

### 2.2 Modificados

| Archivo                                       | Cambio                                                                                                                                                                                                                                                                             |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SidebarNav.tsx`                              | Generalizar: props `{ nav: NavItem[]; ariaLabel: string; onNavigate? }`. Filtra `available !== false`; estado activo con `isRouteActive(path, to, { exact: item.exact ?? false })`; ícono opcional (solo si `item.icon`). Sin cambio de comportamiento en gestión.                 |
| `management-nav.ts`                           | `ManagementNavItem` → importa `NavItem` de `nav.types.ts`. Añade `exact: true` al ítem "Panel" (equivalente al hardcode actual de `SidebarNav`). Íconos y `getManagementNav` intactos.                                                                                             |
| `ManagementSidebar.tsx`                       | Pasa `ariaLabel="Navegación de gestión"` a `SidebarNav`. Sin otros cambios.                                                                                                                                                                                                        |
| `ManagementDrawer.tsx`                        | Pasa `ariaLabel="Navegación de gestión"` a `SidebarNav`. Sin otros cambios.                                                                                                                                                                                                        |
| `ElectorLayout.tsx`                           | Refactor: estado `mobileNavOpen`; hamburguesa en `leading` del `PageHeader` (`lg:hidden`, `aria-expanded`/`aria-controls`/`aria-label` dinámico); nav desktop `hidden lg:flex` con los 4 ítems; `UserMenu onLogout` sustituye al botón Logout; usa `ElectorDrawer`.                |
| `layouts/index.ts`                            | Re-exporta `ElectorDrawer` (y, si se requiere fuera, `ELECTOR_NAV`/tipos).                                                                                                                                                                                                         |
| `AuthShell.tsx`                               | Nueva prop `variant?: 'light' \| 'primary'` (default `'light'`). En `'primary'`: tarjeta `bg-primary-500 border-primary-600`, textos/enlaces claros (`primary-100`/blanco), superficie de sonido del logo translúcida.                                                             |
| `shared/components/ui/field.tsx`              | Nueva prop opcional `requiredClassName` (default `text-error-600`) aplicada al `*` del label.                                                                                                                                                                                      |
| `shared/components/ui/input.tsx`              | Forward de `labelClassName` y `requiredClassName` a `Field` (additivo, sin cambio de API para consumidores existentes).                                                                                                                                                            |
| `shared/components/ui/password-input.tsx`     | Ídem que `Input` (forward de `labelClassName` y `requiredClassName`).                                                                                                                                                                                                              |
| `modules/auth/components/LoginForm.tsx`       | Nueva prop `tone?: 'default' \| 'primary'`. En `'primary'`: labels `text-primary-50` + asterisco blanco (vía los forwards de `Field`), submit con `variant="secondary"` (superficie blanca).                                                                                       |
| `modules/auth/components/MfaVerification.tsx` | Nueva prop `tone?: 'default' \| 'primary'`. En `'primary'`: indicador "Paso 2 de 2" `text-primary-100`, `h1` `text-white`, botón "Verificar" con `variant="secondary"`, enlace "Volver…" `text-primary-100 hover:bg-white/10`. Alerts/Note/Input sin cambios (superficies claras). |
| `pages/auth/ElectorLoginPage.tsx`             | `AuthShell variant="primary"`; `h1` y subtítulo en blanco; `tone="primary"` en `LoginForm` y `MfaVerification`.                                                                                                                                                                    |

### 2.3 Sin cambios

- `routes/index.tsx`, `shared/config/constants.ts` (`ROUTES` ya cubre `/portal/*`), `utils/routes.ts` (`isRouteActive`/`roleLogin` se reutilizan).
- `CenteredPage`, `SkipLink` (ya en español), `PageHeader` (sin cambios de API).
- `ManagementLoginPage`, `ManagementRecoverPage`, `ElectorRecoverPage`.
- Guardas (`AuthGuard`/`PublicOnlyGuard`), `useAuthStore`, `SessionRestorer`, `auth401`.

---

## 3. Detalles de implementación

### 3.1 `nav.types.ts` + `elector-nav.ts`

- `NavItem` con campos descritos en §2.1.
- `ELECTOR_NAV` (etiquetas/íconos según token actual: **sin íconos** para preservar la baja densidad del §17):

| Etiqueta                | Ruta                             | `exact` | `available` |
| ----------------------- | -------------------------------- | ------- | ----------- |
| Inicio                  | `ROUTES.protected.elector.index` | `true`  | —           |
| Historial de votaciones | `…elector.history`               | —       | —           |
| Guía de usuario         | `…elector.guide`                 | —       | —           |
| Resultados              | `…elector.results`               | —       | `true`      |

- Comentario breve en `Resultados`: gating pendiente hasta que las Tareas 17–22
  expongan el estado `PUBLISHED` del proceso.

### 3.2 `SidebarNav` generalizado (sin regresión de gestión)

- `aria-label` pasa a prop (el `<nav>` de gestión usa "Navegación de gestión").
- `exact` del ítem activo: sustituir la comparación hardcodeada con `management.dashboard` por `item.exact ?? false` (Panel tiene `exact: true` → comportamiento idéntico).
- Íconos: render condicional `{item.icon && <item.icon …/>}`.
- Filtro `available`: solo renderiza ítems con `available !== false`.

### 3.3 `ElectorLayout` (contenedor del portal)

- Header (izquierda→derecha): hamburguesa (`Menu`/`X` de Lucide, `lg:hidden`, botón `h-11 w-11`, `aria-expanded={mobileNavOpen}`, `aria-controls="elector-drawer"`, `aria-label` "Abrir/Cerrar menú de navegación") + `AppLogo` (via `PageHeader`) + derecha: nav desktop `hidden lg:flex` + `UserMenu onLogout={handleLogout}`.
- Nav desktop: `<nav aria-label="Navegación del elector">`, `map` sobre `ELECTOR_NAV` filtrado por `available`; por enlace: `aria-current={isRouteActive(path, to, { exact: item.exact }) ? 'page' : undefined}`, clases base `inline-flex h-11 items-center rounded-md px-2 text-sm font-medium text-neutral-600 hover:text-primary-500`, activo `text-primary-600 font-semibold`, `focus-visible:ring-2 ring-primary-500 outline-none`.
- `handleLogout` sin cambios de lógica (rol `ELECTOR` → `roleLogin` → `/login`).
- Cuerpo: `<main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">` con `<Outlet />`. Resto (skip link, envoltura `bg-neutral-50`, `AuthGuard allowedRoles=[ELECTOR]`) se conserva.
- `<ElectorDrawer open={mobileNavOpen} onOpenChange={setMobileNavOpen} />` al final del contenedor.

### 3.4 `ElectorDrawer`

- Copia el patrón de `ManagementDrawer` (`ui/modal.tsx`): `<dialog>` con `showModal()`/`close()` montado por efecto, `cancel` (Escape) cierra, mousedown fuera cierra, `body` scroll-lock, limpieza en unmount, focus trap con Tab, restaura foco al trigger (hamburguesa) salvo cuando se navega por enlace (`skipFocusRestore` → foco a `main-content`, gestionado por `usePage`).
- Clases de posición idénticas a gestión (`fixed inset-y-0 left-0 m-0 h-full max-w-[85%] w-80 rounded-l-none rounded-r-lg`, backdrop `bg-neutral-950/50`, `hidden open:flex open:flex-col`).
- Contenido: header con título "Navegación" (o `AppLogo` pequeño) + botón cerrar (`X`, 44px, `aria-label="Cerrar menú"`); cuerpo con `SidebarNav nav={ELECTOR_NAV filtrado} ariaLabel="Navegación del elector" onNavigate={cierra + skipFocusRestore}`.
- `aria-label="Menú de navegación del elector"`, `aria-modal="true"`.

### 3.5 `AuthShell` — variante primary

- Prop `variant?: 'light' | 'primary'`.
- Tarjeta: `light` → `bg-white border-neutral-200` (actual); `primary` → `bg-primary-500 border-primary-600`.
- Sobre `primary`: textos auxiliares y descripciones `text-primary-100` (en vez de `text-neutral-600`); enlace tipo `text` `text-primary-100 hover:underline` (en vez de `text-primary-500`); enlace tipo `outline` se mantiene (botón blanco, ya contrasta). Círculo del logo: `bg-primary-50 ring-neutral-200` → `bg-white/15 ring-white/30`.
- Badge "Portal electoral" se mantiene `variant="primary"` (chip `primary-50`/`primary-700`, contraste verificado ≥4.8:1). Los `focus-visible` `ring-primary-500` no cambian (ring sobre superficies claras del header/fondo).

### 3.6 Adaptación de contraste del formulario (login elector)

- `Field`: `requiredClassName` sobreescribe `text-error-600` del asterisco (en primary → `text-white`, evita fallo de contraste sobre `primary-500`).
- `Input`/`PasswordInput`: exponen `labelClassName`/`requiredClassName` (additivo).
- `LoginForm` `tone="primary"`: labels `text-primary-50` (con asterisco blanco), submit `variant="secondary"` (superficie blanca → texto `neutral-800` contrasta sobre `primary-500`); inputs permanecen blancos (contraste AA con texto `neutral-900`).
- `MfaVerification` `tone="primary"`: indicador de paso `text-primary-100`, `h1` `text-white`, "Verificar" `variant="secondary"`, separador sin cambios, enlace "Volver…" `text-primary-100 hover:bg-white/10`. `Alert`/`Note` y `Input` (superficies claras) sin cambios.
- `ElectorLoginPage`: `h1`/subtítulo en blanco; `AuthShell variant="primary"`.

### 3.7 Pares de contraste sobre primary (guía, según tokens de §20.1)

| Elemento                        | Par                                     | Cumple                 |
| ------------------------------- | --------------------------------------- | ---------------------- |
| Textos de título/subtítulo      | Blanco sobre `primary-500`              | AA (11.5:1 verificada) |
| Indicador "Paso 2 de 2"/enlaces | `primary-100` sobre `primary-500`       | AA (estimado ≥ 4.5:1)  |
| Labels de campo                 | `primary-50`/blanco sobre `primary-500` | AA                     |
| Inputs                          | Texto `neutral-900` sobre blanco        | AA                     |
| Botón submit                    | Texto `neutral-800` sobre blanco        | AA                     |
| Asterisco requerido             | Blanco sobre `primary-500`              | AA                     |

> Regla §20.1: si los tokens cambian, recomputar esta tabla.

---

## 4. Accesibilidad y responsive

1. **Teclado**: hamburguesa accionable por Enter/Space; drawer cierra con Escape y restaura foco a la hamburguesa; navegar por enlace enfoca `<main>` (vía `usePage`); nav y `UserMenu` con foco visible (`ring-primary-500` ≥ 2px).
2. **ARIA**: `aria-expanded` + `aria-controls="elector-drawer"` en la hamburguesa; `aria-current="page"` en el enlace activo; `aria-modal="true"` + label en el drawer; `aria-haspopup`/`aria-expanded`/`aria-controls` ya aportados por `UserMenu`; íconos `aria-hidden`.
3. **Landmarks**: un solo `<main>` por página; un solo `<nav>` visible por resolución (desktop en header, drawer oculto en móvil; drawer abierto con nav desktop `display:none`).
4. **Contenido**: un `h1` por página (aportado por cada página 17–22), _skip link_ existente, sin niveles de encabezado saltados.
5. **Touch targets**: hamburguesa, cierre del drawer y enlaces ≥ 44px (`h-11`); ítems del drawer `py-2.5` + `min-h-11`.
6. **Responsive**: `< lg` hamburguesa + drawer; `≥ lg` nav horizontal. Header en ~375px sin desbordamiento (`min-w-0`, `shrink-0`, `truncate` del `UserMenu`). Formulario login: inputs y botones `w-full` apilados (ya heredado).
7. **Reduced motion**: respetado por override global de `index.css`.

---

## 5. Orden de implementación

1. `nav.types.ts` + `elector-nav.ts`.
2. Generalizar `SidebarNav` + ajustar `management-nav.ts`, `ManagementSidebar.tsx`, `ManagementDrawer.tsx` (verificar cero regresión de gestión).
3. `ElectorLayout` + `ElectorDrawer` + `layouts/index.ts`.
4. `Field`, `Input`, `PasswordInput` (forward de props).
5. `AuthShell` variante; `LoginForm`, `MfaVerification` tones.
6. `ElectorLoginPage` (variant primary + blancos).
7. `npm run format && npm run lint && npm run build`.

---

## 6. Verificación

- `npm run format` → `npm run lint` → `npm run build`.
- Matriz manual:
  1. Desktop (≥1024px): nav horizontal con 4 ítems, "Inicio" activo exacto en `/portal`, "Historial"/"Guía"/"Resultados" activos en sus rutas (`aria-current="page"`); `UserMenu` muestra nombre/rol "Elector"/correo y "Cerrar sesión" cierra sesión y redirige a `/login`.
  2. Móvil (<1024px): hamburguesa abre drawer; backdrop/Escape/X lo cierran; foco restaurado a la hamburguesa; navegar cierra y enfoca `<main>`; scroll bloqueado.
  3. Portal de gestión sin regresión: sidebar/drawer idénticos a Tarea 163 (Panel/Elecciones/… con íconos).
  4. Login elector: tarjeta `primary-500`, título/inputs/botones legibles; botón submit blanco; login de gestión sigue con tarjeta blanca; ambos con contraste AA y flujo MFA intacto (cred hub → MFA misma ruta → `/portal`).
  5. Header ~375px sin solapamientos (hamburguesa + logo + `UserMenu` en fila).
  6. Teclado: recorrido hamburguesa → drawer → enlaces → `UserMenu`, foco visible en todo.
  7. Español: ningún texto en inglés en header/nav/drawer/login elector.
  8. Con DevTools: `Resultados` presente; `Proceso` ausente del menú (la ruta `/portal/process` sigue accesible por URL).
