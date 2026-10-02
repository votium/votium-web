# Tarea 125 — Dashboard del portal de administradores y auditores

> Sustituye el `PagePlaceholder` de `src/pages/management/DashboardPage.tsx` por la vista
> real del panel de gestión: acciones rápidas según rol, 3 métricas generales, desglose
> de elecciones por estado, próximas elecciones con filtro de días y actividad reciente.
> Nuevo módulo autónomo `src/modules/dashboard` con 4 endpoints independientes.

---

## 1. Decisiones confirmadas

| Tema                   | Decisión                                                                                                                                                                                                                                                                                |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Módulo                 | **Nuevo** `src/modules/dashboard` (`components/`, `hooks/`, `mappers/`, `services/`, `types/`). Sin `schemas/`: la vista no tiene formularios.                                                                                                                                          |
| Página                 | `DashboardPage` queda como composición pura: `usePage('Panel')`, `<h1>Panel</h1>` y un componente por sección.                                                                                                                                                                          |
| Gestión de estado      | Hooks propios con `useState`/`useEffect`, `normalizeError`, guarda `causedByCancel` y `reload()` por clave incremental (patrón `useCandidate.ts`). **Sin TanStack Query**: no está instalado (decisión vigente del plan 130).                                                           |
| Carga de datos         | Las 4 peticiones se disparan en paralelo de forma natural: cada sección monta su propio hook. No se usa `deduplicateRequest` (cada endpoint tiene un único consumidor).                                                                                                                 |
| Refresco               | **Sin auto-refresh ni polling.** Solo reintento manual desde el estado de error de cada sección.                                                                                                                                                                                        |
| `days` por defecto     | **30**. Opciones del selector: 30 / 60 / 90. El valor vive en el estado local de `useUpcomingElections` (no en la URL: es un único control de la vista, no paginación).                                                                                                                 |
| `timeUntilStart`       | Se renderiza **literal del backend**. `startDate` se formatea con `formatDate` (`shared/utils/formatters.ts`).                                                                                                                                                                          |
| `pending`              | `pending?: number` opcional en el DTO; la ficha «Pendiente» del desglose **solo se renderiza** si la respuesta lo incluye.                                                                                                                                                              |
| Etiquetas de estado    | Se replica el vocabulario de `ELECTION_STATUS_META` (`CandidateElections.tsx:10-19`) en un mapa local del módulo, indexado por las claves en **minúsculas** que devuelve `/dashboard/elections/status`. Deuda documentada: la centralización en `shared/` no forma parte de esta tarea. |
| «Crear candidato»      | `Link` a `/management/candidates?create=1`; `CandidatesTable` consume el parámetro y abre el `CandidateFormModal` existente. Evita que `modules/dashboard` importe de `modules/candidates` (`ARCHITECTURE.md`: los módulos no se importan entre sí).                                    |
| Tarjeta y barra        | Nuevos componentes base `shared/components/ui/card.tsx` y `progress.tsx` (no existían). Se exportan desde `ui/index.ts`.                                                                                                                                                                |
| Métricas sin enlaces   | Las 3 tarjetas de total **no** son navegables: la navegación vive en «Acciones rápidas». No se duplican destinos.                                                                                                                                                                       |
| Actividad reciente     | Lista semántica con etiquetas traducidas y _fallback_ al valor crudo, más enlace «Ver todos los registros» a `/management/logs`.                                                                                                                                                        |
| Envoltura de respuesta | Los servicios aceptan el objeto plano **o** envuelto en `{ data }`, con un helper local `unwrap` (mismo criterio defensivo que `candidate.service.ts:61-73`).                                                                                                                           |
| Idioma de la UI        | Español en etiquetas, botones, estados vacíos y toasts (única excepción: `aria-label` de cierre de `Modal`, ya en inglés en el código base).                                                                                                                                            |

### Fuera de alcance

| Funcionalidad                      | Motivo                                                                                                                                                                  |
| ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formulario de creación de elección | «Crear elección» navega a `/management/elections/new`, que hoy es un `PagePlaceholder` (`ElectionCreatePage.tsx`). El dashboard solo enlaza.                            |
| Detalle de elección, lista y logs  | Rutas ya registradas y fuera de alcance (`ElectionShowPage`, `ElectionsPage`, `LogsPage`).                                                                              |
| Mapas de auditoría exhaustivos     | No existe módulo de auditoría en el repo: el catálogo de `action`/`resource.type` se confirma con el backend. Se entrega una lista inicial con _fallback_ crudo (§5.5). |
| Elecciones “pendientes” detalladas | Requisito explícito: solo vista resumida con porcentaje de preparación.                                                                                                 |
| Pruebas automatizadas              | El proyecto no tiene runner (`ARCHITECTURE.md`: no hay Jest/Vitest). Verificación con `format`/`lint`/`build` + matriz manual.                                          |

---

## 2. Archivos

### Nuevos — `src/shared/components/ui/`

| Archivo        | Responsabilidad                                                                                                                                                                                                                                                                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `card.tsx`     | Superficie base: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`. `Card` = `rounded-lg border border-neutral-200 bg-white` **sin sombra** (`DESIGN_SYSTEM.md` §8). Cada pieza acepta `className`; exporta sus tipos.                                                                                                                                                              |
| `progress.tsx` | `Progress` con props `value` (0-100), `label`, `variant` (`primary \| success \| warning \| accent`), `size` (`sm \| md`), `showValue` (por defecto `true`), `className`. Renderiza barra + texto `NN %` en `tabular-nums`, `role="progressbar"`, `aria-valuenow/min/max` y `aria-labelledby` al label visible. Clamp 0-100. El color nunca es el único indicador: el valor numérico siempre visible. |

### Nuevos — `src/modules/dashboard/`

| Archivo                                  | Responsabilidad                                                                                                                                                                                                                                                                                                    |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `dashboard.constants.ts`                 | `DEFAULT_UPCOMING_DAYS = 30`, `UPCOMING_DAYS_OPTIONS` (30/60/90), `ELECTION_STATUS_META` (clave minúscula → `{ variant: BadgeVariant; label: string }`), `ACTIVITY_ACTION_LABELS`, `ACTIVITY_RESOURCE_LABELS`.                                                                                                     |
| `types/dashboard.types.ts`               | `DashboardSummary`; `ElectionStatusKey = 'created' \| 'published' \| 'active' \| 'closed' \| 'pending'`; `ElectionStatusCounts`; `UpcomingDays = 30 \| 60 \| 90`; `UpcomingElection`; `RecentActivityEntry`.                                                                                                       |
| `types/dashboard.dto.ts`                 | `DashboardSummaryResponse`; `ElectionStatusCountsResponse` (`pending?`); `UpcomingElectionDTO` (fechas `string`) y `UpcomingElectionsResponse`; `RecentActivityDTO` (`resource: { type, name? }`, `user: { name: string \| null }`, `id?`) y `RecentActivityResponse`; `DashboardEnvelope<T> = T \| { data?: T }`. |
| `types/index.ts`                         | Barrel de tipos.                                                                                                                                                                                                                                                                                                   |
| `mappers/dashboard.mapper.ts`            | `dashboardMapper` con `toSummary` (normaliza contadores ausentes a `0`), `toStatusCounts`, `toUpcomingElection` (`startDate: new Date(...)`, `configurationPercentage` clamp 0-100), `toUpcomingElectionList`, `toActivityEntry` (`occurredAt: Date`, `id` opcional).                                              |
| `mappers/index.ts`                       | Barrel de mappers.                                                                                                                                                                                                                                                                                                 |
| `services/dashboard.service.ts`          | `getDashboardSummary()`, `getElectionStatusCounts()`, `getUpcomingElections(days)` (`params: { days }`), `getRecentActivity()`; cada una envuelve `data` con `unwrap` y aplica el mapper.                                                                                                                          |
| `services/index.ts`                      | Barrel de servicios.                                                                                                                                                                                                                                                                                               |
| `hooks/useDashboardQuery.ts`             | Helper **interno** que encapsula el esqueleto común (`data`/`isLoading`/`error`/`reload`) reutilizado por los 4 hooks. Evita 4 copias de `useCandidate.ts`. No se exporta desde el barrel raíz del módulo.                                                                                                         |
| `hooks/useDashboardSummary.ts`           | `useDashboardSummary()` → `{ summary, isLoading, error, reload }`.                                                                                                                                                                                                                                                 |
| `hooks/useElectionStatusCounts.ts`       | `useElectionStatusCounts()` → `{ counts, isLoading, error, reload }`.                                                                                                                                                                                                                                              |
| `hooks/useUpcomingElections.ts`          | `useUpcomingElections()` → `{ elections, days, setDays, isLoading, error, reload }`; `setDays` solo acepta valores de `UPCOMING_DAYS_OPTIONS` (evita el `400`). El cambio de `days` reactiva la carga.                                                                                                             |
| `hooks/useRecentActivity.ts`             | `useRecentActivity()` → `{ entries, isLoading, error, reload }`.                                                                                                                                                                                                                                                   |
| `hooks/index.ts`                         | Barrel de los 4 hooks públicos.                                                                                                                                                                                                                                                                                    |
| `components/DashboardQuickActions.tsx`   | Lista de acciones por rol (§3).                                                                                                                                                                                                                                                                                    |
| `components/DashboardSummary.tsx`        | 3 tarjetas de métrica + skeleton + estado de error.                                                                                                                                                                                                                                                                |
| `components/ElectionStatusBreakdown.tsx` | Fichas de conteo por estado (`created`, `published`, `active`, `closed` y `pending` si existe) + skeleton + error.                                                                                                                                                                                                 |
| `components/UpcomingElections.tsx`       | Selector de `days` + grid de tarjetas de elección próxima + `EmptyState` + skeleton + error.                                                                                                                                                                                                                       |
| `components/RecentActivity.tsx`          | Lista de los 5 registros con etiquetas traducidas + enlace a `/management/logs` + skeleton + `EmptyState` + error.                                                                                                                                                                                                 |
| `components/index.ts`                    | Barrel de componentes.                                                                                                                                                                                                                                                                                             |
| `index.ts`                               | Barrel del módulo (componentes, hooks, mappers, servicios, tipos).                                                                                                                                                                                                                                                 |

Subcomponentes de presentación (`StatCard`, `StatusTile`, `UpcomingElectionCard`, `ActivityItem`) van como **funciones locales** dentro de su archivo, igual que `RowActions` en `CandidatesTable.tsx:31`. No se crean archivos propios.

### Modificados

| Archivo                                                 | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/index.ts`                     | Exportar `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `Progress` y sus tipos.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/shared/config/constants.ts`                        | Añadir `API_ENDPOINTS.dashboard`: `summary: '/api/v1/dashboard/summary'`, `electionsStatus: '/api/v1/dashboard/elections/status'`, `upcoming: '/api/v1/dashboard/elections/upcoming'`, `recentActivity: '/api/v1/dashboard/activity/recent'`. Añadir `ERROR_MESSAGES.dashboardInvalidDays` («El período debe ser de 30, 60 o 90 días.»).                                                                                                                                                              |
| `src/pages/management/DashboardPage.tsx`                | Reemplazar el `PagePlaceholder` por la composición real: `usePage('Panel')`, `<section aria-labelledby={titleId}>` + `<h1 id={titleId}>Panel</h1>` y los 5 componentes del módulo, en orden: acciones rápidas → métricas generales → desglose por estado → próximas elecciones → actividad reciente. Patrón de `CandidatesPage.tsx`.                                                                                                                                                                  |
| `src/modules/candidates/components/CandidatesTable.tsx` | Consumir `?create=1`: `const [searchParams, setSearchParams] = useSearchParams()`; en un `useEffect` de montaje, si `canManage && searchParams.get('create') === '1'` → `setModalMode('create')`, `setEditingCandidate(null)`, `setModalOpen(true)` y limpiar el parámetro con `setSearchParams(..., { replace: true })` (evita reabrir al recargar). `useCandidates.setPage` clona los parámetros existentes, por lo que `page`/`limit` no se ven afectados. Sin cambios en el resto del componente. |

### Sin cambios (verificado)

- `src/routes/index.tsx`: la ruta índice del portal de gestión ya monta `DashboardPage` (`routes/index.tsx:61-65`, `:221`). No hay rutas nuevas.
- `src/shared/components/layouts/management-nav.ts`: el ítem «Panel» (`exact: true`) ya apunta a `/management`.
- `src/shared/hooks/useAuth.ts` + `src/shared/stores/useAuthStore.ts`: `user.role` es `ADMINISTRATOR | AUDITOR | ELECTOR`; suficiente para el gate de permisos.
- `src/shared/utils/formatters.ts` (`formatDate`), `ui/{badge,select,skeleton,alert,empty-state,button,note}.tsx`: cubren etiquetas, selector, skeletons, errores y estado vacío. **No se crea un formateador de fechas nuevo.**
- `src/shared/lib/api/axios.ts`: el interceptor de `401` ya limpia la sesión y redirige; `normalize.ts` ya traduce `403`.
- `src/modules/candidates/components/CandidateFormModal.tsx`: se reutiliza sin modificaciones.

**No se elimina ningún archivo.**

---

## 3. Acciones rápidas y RBAC

`DashboardQuickActions` lee `useAuth().user?.role` y filtra un arreglo local de descriptores (`label`, `to`, `icon`, `description`) declarado en el propio archivo. Solo se renderizan los descriptores del rol; un rol sin descriptores no pinta la sección.

| Rol             | Acción               | Destino                                                    | Icono (`lucide-react`) |
| --------------- | -------------------- | ---------------------------------------------------------- | ---------------------- |
| `ADMINISTRATOR` | Crear elección       | `ROUTES.protected.management.electionCreate`               | `Vote`                 |
| `ADMINISTRATOR` | Cargar votantes      | `ROUTES.protected.management.electorsImport`               | `Upload`               |
| `ADMINISTRATOR` | Crear candidato      | `` `${ROUTES.protected.management.candidates}?create=1` `` | `UserPlus`             |
| `AUDITOR`       | Consultar elecciones | `ROUTES.protected.management.elections`                    | `Vote`                 |
| `AUDITOR`       | Consultar votantes   | `ROUTES.protected.management.electors`                     | `UserCheck`            |
| `AUDITOR`       | Consultar candidatos | `ROUTES.protected.management.candidates`                   | `Users`                |

- El destino se construye con literales de `ROUTES` (o plantilla con `?create=1`); `routeTo` solo sustituye parámetros de ruta y **no** se modifica.
- Cada acción es un `Link` de `react-router-dom` (navegación = elemento `a`, `DESIGN_SYSTEM.md` §20.4), nunca un `Button` con `onClick`.
- Presentación: `Card` cuyo interior es un `Link` a bloque completo (`flex h-full min-h-11 items-center gap-3 p-4`) con icono `aria-hidden`, etiqueta y descripción; `focus-visible:ring-2` sobre `primary-500`. El área clicable es toda la tarjeta (objetivo táctil ≥ 44 px, §20.12).
- Grid: `grid gap-3 sm:grid-cols-2 xl:grid-cols-3`.
- No se renderizan acciones deshabilitadas ni marcadores de posición: si el rol no tiene permiso, la acción no existe (§5 de `DESIGN_SYSTEM.md`).
- El `ManagementLayout` ya envuelve el árbol en `AuthGuard` con `[ADMINISTRATOR, AUDITOR]`, así que el gate de rol se evalúa una sola vez en el dashboard.

---

## 4. Capa de datos

| Endpoint                                           | Servicio                     | Componente                | Clave de caché / estado     |
| -------------------------------------------------- | ---------------------------- | ------------------------- | --------------------------- |
| `GET /api/v1/dashboard/summary`                    | `getDashboardSummary()`      | `DashboardSummary`        | `useDashboardSummary()`     |
| `GET /api/v1/dashboard/elections/status`           | `getElectionStatusCounts()`  | `ElectionStatusBreakdown` | `useElectionStatusCounts()` |
| `GET /api/v1/dashboard/elections/upcoming?days=30` | `getUpcomingElections(days)` | `UpcomingElections`       | `useUpcomingElections()`    |
| `GET /api/v1/dashboard/activity/recent`            | `getRecentActivity()`        | `RecentActivity`          | `useRecentActivity()`       |

- Campos de `summary`: `electionsCount`, `electorsCount`, `candidatesCount` (números; ausentes → `0`).
- Campos de `elections/status`: `created`, `published`, `active`, `closed` y `pending` (este último opcional).
- Campos de `elections/upcoming[]`: `name`, `description` (opcional), `startDate` (ISO → `Date` en dominio), `timeUntilStart` (texto literal), `configurationPercentage` (0-100, clamp en el mapper).
- Campos de `activity/recent[]`: `action`, `resource.type`, `resource.name` (opcional), `user.name` (`null` → «Acción del sistema»), `occurredAt` (ISO → `Date`), `id` opcional (clave de React con fallback `activity-{index}`).
- El servicio devuelve **dominio**, nunca DTO: los componentes no reciben el JSON de la API.
- No hay `QUERY_KEYS`: sin TanStack Query, no aplica caché compartida ni invalidación cruzada.

---

## 5. Interfaz

Estructura común de página y secciones:

- `DashboardPage`: `<section aria-labelledby={titleId} className="space-y-6">` con un único `<h1>` «Panel» (`usePage('Panel')` fija `document.title` a «Panel — Votium»).
- Cada sección de `modules/dashboard`: `<section aria-labelledby={id} className="space-y-4">` + `<h2 id={id} className="text-lg font-semibold text-neutral-900">`. Sin niveles de encabezado saltados (`h1 → h2`, `h3` solo dentro de la tarjeta de elección próxima).
- Estados por sección, independientes entre sí (patrón `CandidateDetailView.tsx:22-63`):
  - **Carga:** contenedor `role="status" aria-live="polite"` + `<p className="sr-only">Cargando …</p>` + `Skeleton` con la geometría de la sección.
  - **Error:** `Alert variant="error"` con título por sección («No se pudieron cargar las métricas», etc.) y `Button variant="secondary"` «Reintentar» → `reload()`. Mensaje por código:
    - `401` → no se pinta estado: el interceptor (`shared/lib/api/auth401.ts`) limpia la sesión y redirige al login de gestión.
    - `403` → `ERROR_MESSAGES.forbidden`.
    - `400` (solo posible en `upcoming`) → `ERROR_MESSAGES.dashboardInvalidDays`.
    - resto → `error.message` (normalizado por `normalizeError`).
  - **Vacío:** `EmptyState` con título, descripción y, cuando aplica, acción.

### 5.1 `DashboardQuickActions`

- `h2` «Acciones rápidas»; grid `grid gap-3 sm:grid-cols-2 xl:grid-cols-3`.
- Solo acciones (sin estado de carga ni error): es un conjunto de enlaces estáticos condicionado por rol.
- Icono `aria-hidden="true"`, etiqueta como texto visible y descripción en `text-sm text-neutral-600`.

### 5.2 `DashboardSummary` (métricas generales)

- `h2` «Métricas generales»; grid `grid gap-4 sm:grid-cols-2 xl:grid-cols-3`.
- Cada tarjeta (`Card`): fila de etiqueta (`flex items-center gap-2 text-sm text-neutral-600`) con icono `aria-hidden` + total (`text-3xl font-semibold tabular-nums`).
  - Elecciones → `Vote`, «Total de elecciones» → `summary.electionsCount`.
  - Votantes → `UserCheck`, «Total de votantes» → `summary.electorsCount`.
  - Candidatos → `Users`, «Total de candidatos» → `summary.candidatesCount`.
- **No hay estado vacío**: los tres totales siempre existen; `0` se muestra como `0`.
- Skeleton: 3 `Skeleton variant="rect" className="h-24 w-full"` con el texto «Cargando métricas generales…».

### 5.3 `ElectionStatusBreakdown`

- `h2` «Elecciones por estado»; grid `grid gap-4 sm:grid-cols-2 lg:grid-cols-4` (la quinta ficha `pending`, cuando exista, simplemente completa la rejilla).
- Cada ficha (`Card`): `Badge` con el `variant`/`label` del mapa local y el conteo en `text-2xl font-semibold tabular-nums` debajo. El estado nunca se comunica solo con color (DS §4.5 y §15).
- Orden fijo: `created`, `published`, `active`, `closed`, `pending` (si viene). Etiquetas: `Borrador`, `Publicada`, `Activa`, `Finalizada`, `Pendiente` — idénticas a `CandidateElections.tsx:10-19`.
- **No hay estado vacío**: un estado con `0` se muestra con `Badge` y `0`.
- Skeleton: 4-5 `Skeleton variant="rect" className="h-20 w-full"`.

### 5.4 `UpcomingElections`

- Cabecera de sección: `flex flex-wrap items-end justify-between gap-3` con el `h2` «Próximas elecciones» a la izquierda y el `Select` a la derecha.
- `Select` con `label` visible «Período», `id` generado con `useId`, `options` de `UPCOMING_DAYS_OPTIONS` («30 días», «60 días», «90 días»), `value={days}` y `onChange` → `setDays` (descarta valores fuera de la lista). Objetivo táctil `h-11` del propio `Select` (≥ 44 px).
- Grid de tarjetas: `grid gap-4 sm:grid-cols-2 xl:grid-cols-3`.
- Tarjeta de elección próxima (`Card`, con `h3`):
  1. `h3` con el `name` como `Link` a `routeTo(ROUTES.protected.management.electionShow, { id })` + `ArrowUpRight` `aria-hidden` (mismo patrón que `CandidateElections.tsx:40-48`).
  2. `description` cuando no venga vacía (`text-sm text-neutral-600 line-clamp-2`); si no la API la provee, se omite la línea (no se sustituye por el nombre, que ya es el título).
  3. Fecha de inicio: `formatDate(startDate)` precedida del texto visible «Inicio».
  4. Tiempo restante: `timeUntilStart` literal, en `text-sm text-neutral-700`, con icono `Clock` `aria-hidden`.
  5. Porcentaje de configuración: `Progress label="Configuración" value={configurationPercentage}` (texto `NN %` siempre visible).
- Vacío: `EmptyState` «No hay elecciones próximas» con descripción derivada de `days` («No hay elecciones programadas para comenzar dentro de los próximos 30 días.»).
- Skeleton: 3 tarjetas fantasma (`Skeleton variant="rect" className="h-44 w-full"`).

### 5.5 `RecentActivity`

- Cabecera de sección: `flex flex-wrap items-center justify-between gap-3` con `h2` «Actividad reciente» y `Link` secundario «Ver todos los registros» → `ROUTES.protected.management.logs` (mismo estilo del link «Volver a la lista de votantes» de `ElectorsImportPage.tsx:13-19`).
- Lista semántica `<ul className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">` con un `<li>` por registro (máx. 5, los que devuelva la API):
  - Línea 1: `Badge variant="info"` con la acción traducida + `resource.type` traducido + `resource.name` en `font-medium text-neutral-900` («Candidato · Juan Pérez»). Si falta `resource.name`, se muestra solo el tipo.
  - Línea 2: `user.name` (o «Acción del sistema» si es `null`) + `formatDate(occurredAt)`, en `text-sm text-neutral-600 tabular-nums`.
  - En móvil las dos líneas se apilan (`flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between`).
- Traducción: `ACTIVITY_ACTION_LABELS` y `ACTIVITY_RESOURCE_LABELS` en `dashboard.constants.ts`. Lista inicial derivada de las acciones ya existentes en el portal (`ELECTION_CREATED/UPDATED/PUBLISHED/STARTED/CLOSED`, `CANDIDATE_CREATED/UPDATED/ACTIVATED/DEACTIVATED`, `ELECTOR_CREATED/IMPORTED/UPDATED/ACTIVATED/DEACTIVATED`, `USER_CREATED/ACTIVATED/DISABLED/DELETED`, `LOGIN`, `LOGOUT`, `MFA_VERIFIED`; recursos `ELECTION`, `CANDIDATE`, `ELECTOR`, `USER`, `AUDITOR`, `AUTH`). **Todo código no listado se muestra tal cual** en `Badge variant="neutral"`, sin cortar la fila.
- Vacío: `EmptyState` «Aún no hay actividad registrada» con descripción que indica que las acciones del sistema aparecerán aquí.
- Skeleton: 5 filas fantasma (`SkeletonText lines={2}` dentro de `li` con `aria-hidden`).

---

## 6. Accesibilidad y responsive

- `npm run lint` incluye `eslint-plugin-jsx-a11y`; el checklist de 10 puntos de `DESIGN_SYSTEM.md` §20.15 se verifica antes de cerrar.
- Landmarks: un único `<main>` (ya en `ManagementLayout.tsx:60-66`); el dashboard añade `section` + `aria-labelledby`. Un solo `h1`, sin saltos de nivel.
- Navegación con `Link` (`a`); `Button` reservado a «Reintentar». Iconos siempre `aria-hidden="true"` (ningún icono como único nombre accesible).
- Foco visible en cada acción rápida y enlace de sección: `focus-visible:ring-2 ring-primary-500` con `ring-offset-2` (§20.3); nunca se elimina el `outline` sin alternativa.
- Carga con `role="status"`/`aria-live="polite"` + texto `sr-only`; errores con `Alert` (`role="alert"` por defecto) y acción de recuperación visible.
- Rejillas: 1 columna en móvil, 2 en `sm`/`md`, 3-4 en `xl` para métricas y próximas elecciones; ninguna tabla se comprime (aquí no hay tablas: la actividad es lista).
- `tabular-nums` en todos los números (totales, conteos, porcentajes, fechas) — `DESIGN_SYSTEM.md` §5.2.

---

## 7. Verificación

```
npm run format && npm run lint && npm run build
```

Matriz manual:

1. **Permisos**: como `ADMINISTRATOR` solo aparecen Crear elección / Cargar votantes / Crear candidato; como `AUDITOR` solo las tres de consulta. Ninguna acción deshabilitada ni vacía.
2. **Rutas**: cada acción rápida navega a su destino; «Crear candidato» abre el `CandidateFormModal` en `/management/candidates?create=1`, lo cierra y limpia el parámetro (recargar no lo reabre); con `AUDITOR` el parámetro se ignora.
3. **Datos**: los 3 totales coinciden con la respuesta de `/summary`; los conteos por estado coinciden con `/elections/status` (incluido `pending` si llega) y las etiquetas son las del portal.
4. **Próximas elecciones**: cambio del selector 30 → 60 → 90 dispara una petición con `?days=` correspondiente; `%` y `timeUntilStart` coinciden con la API; `startDate` formateado en `es-ES`.
5. **Actividad**: máximo 5 registros, ordenados como los devuelve la API, con etiquetas traducidas y fallback crudo ante un código desconocido; el enlace lleva a `/management/logs`.
6. **Estados**: skeleton independiente en las 4 secciones; al fallar una, solo esa muestra `Alert` + «Reintentar»; `401` redirige al login, `403` muestra el mensaje de permisos, `400` muestra el mensaje de período inválido.
7. **Vacíos**: próxima elecciones sin resultados y actividad sin registros muestran su `EmptyState` con el período correcto.
8. **Responsive y teclado**: 360 / 768 / 1280 px sin desbordes ni cortes; recorrido completo con Tab/Enter, foco visible en acciones rápidas y enlaces.
