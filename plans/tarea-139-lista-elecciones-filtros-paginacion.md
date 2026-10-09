# Tarea 139 — Lista de elecciones con filtros y paginación

> Branch: `feat/ts-139-implementar-listar-elecciones`
> Scope: listado de elecciones en el portal de gestión (`/management/elections`) con `DataTable` (Tarea 8), filtros por URL, acciones por fila según estado/rol y referencia deshabilitada para los cambios de ciclo de vida (endpoints aún inexistentes).

---

## 1. Decisiones confirmadas

| Tema                      | Decisión                                                                                                                                                                                                                                                                                                                  |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Filtro de fecha           | `DataTableFilter` solo admite `search`/`select`: se **extiende `data-table.tsx` con `type: 'date'`** (input nativo `<input type="date">` vía `Input`), reutilizable por futuras listas.                                                                                                                                   |
| Semántica de `startDate`  | **Fecha "desde"** (`startDate >= parámetro`), formato **`YYYY-MM-DD`**. Query param exactamente `startDate`.                                                                                                                                                                                                              |
| Vocabulario de estados    | Se replica el vocabulario del **dashboard** (`dashboard.constants.ts`): `PENDING` Pendiente, `CREATED` Creada, `ACTIVE` Activa, `CLOSED` Cerrada, `PUBLISHED` Publicada, más `CANCELED` **Cancelada** (nuevo). No se importa desde `modules/dashboard` (autonomía de módulos, precedente `CandidateElections.tsx:10-19`). |
| "Ver resultados"          | Visible en **ACTIVE, CLOSED y PUBLISHED** (amplía el enunciado original, que indicaba CLOSED/PUBLISHED), para ambos roles; **botón deshabilitado** con `Tooltip` de versión futura (sin ruta de resultados en gestión).                                                                                                   |
| "Editar"                  | **Funcional**: navega a `electionEdit`. Se amplía `isEditableStatus` en `ElectionWizard.tsx` a `PENDING \| CREATED`.                                                                                                                                                                                                      |
| "Ver detalle"             | **Funcional**: navega a `electionShow` (`/management/elections/:id`, hoy placeholder), réplica de candidatos/votantes.                                                                                                                                                                                                    |
| Acciones de ciclo de vida | Visibles **solo para `ADMINISTRATOR`**, posicionadas según estado y **deshabilitadas** con `Tooltip` "Funcionalidad de cambio de estado disponible en una versión futura".                                                                                                                                                |
| Toolbar                   | Botón **"Crear elección"** (solo `ADMINISTRATOR`) → `electionCreate` (ruta ya registrada y gateada).                                                                                                                                                                                                                      |
| Borrado                   | No existe eliminación de elecciones: no se implementa ningún botón destructivo.                                                                                                                                                                                                                                           |

---

## 2. Contrato backend

`GET {VITE_API_URL}/api/v1/elections`

Query params (los vacíos se **omite**n del request, patrón `candidate.service.ts:14-21`):

| Param       | Valor                                                             |
| ----------- | ----------------------------------------------------------------- |
| `page`      | ≥ 1 (default 1)                                                   |
| `limit`     | `10 \| 25 \| 50 \| 100` (default 10)                              |
| `name`      | texto libre                                                       |
| `status`    | `PENDING \| CREATED \| ACTIVE \| CLOSED \| PUBLISHED \| CANCELED` |
| `startDate` | `YYYY-MM-DD` (desde)                                              |

Respuesta 200:

```jsonc
{
  "data": [
    {
      "id": "uuid",
      "name": "…",
      "description": "…",
      "currentStatus": "ACTIVE", // clave del estado: currentStatus
      "startDate": "2026-08-29", // YYYY-MM-DD
      "startTime": "15:00:00", // HH:mm:ss
      "endDate": "2026-08-30",
      "endTime": "15:00:00",
      "createdAt": "2026-08-01T15:00:00.000Z",
    },
  ],
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 },
}
```

Errores: `400` params inválidos, `401` (interceptor → redirect), `403` (lista gateada a admin|auditor por `ManagementLayout`; se muestra en el estado de error del `DataTable`). Todos vía `normalizeError`; **sin claves nuevas en `ERROR_MESSAGES`** (mismo criterio que listas de candidatos/votantes).

> **Supuesto**: `meta` con `{ page, limit, total, totalPages }`, idéntico a `CandidatesMeta`/`ElectorsMeta`. Si el backend difiere, solo se ajusta el DTO.

---

## 3. Archivos

### Modificados — módulo `src/modules/elections/`

| Archivo                                                        | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types/election.types.ts`                                      | Añadir `'CANCELED'` a `ElectionStatusKey`. Nuevo `ElectionFilters { name: string; status: ElectionStatusKey \| ''; startDate: string }` y `ElectionListItem { id; name; description; currentStatus: ElectionStatusKey; startDate; startTime; endDate; endTime: string; createdAt: Date }`.                                                                                                                                                                                                                    |
| `types/election.dto.ts`                                        | Nuevo `ElectionListItemDTO` (fechas string, `currentStatus: string`), `ElectionsMeta { page; limit; total; totalPages }`, `ElectionsListResponse { data: ElectionListItemDTO[]; meta: ElectionsMeta }`, `ElectionListQueryParams`.                                                                                                                                                                                                                                                                            |
| `mappers/election.mapper.ts`                                   | **Crítico**: añadir `'CANCELED'` a `ELECTION_STATUS_KEYS` (si no, `toStatusKey` normaliza `CANCELED → PENDING`). Nuevo `toListResult(response): { elections: ElectionListItem[]; total; totalPages }` con `toListItem(dto)` (`createdAt: new Date(...)`; fechas de período se conservan como string, ver §5).                                                                                                                                                                                                 |
| `services/election.service.ts`                                 | Nuevo `getElections(filters: ElectionFilters, page: number, limit: number)` → `apiClient.get<ElectionsListResponse>(API_ENDPOINTS.elections.root, { params })` con params no vacíos + `page`/`limit`, y `electionMapper.toListResult(data)`.                                                                                                                                                                                                                                                                  |
| `election.constants.ts`                                        | `ELECTION_STATUS_LABELS` += `CANCELED: 'Cancelada'` (es `Record<ElectionStatusKey, string>`, obligatorio). Nuevo `ELECTION_STATUS_BADGE_META: Record<ElectionStatusKey, { variant: BadgeVariant; label: string; dot?: boolean }>` (vocabulario dashboard; `dot` solo en `ACTIVE`), `ELECTION_STATUS_FILTER_OPTIONS` (incluye `{ value: '', label: 'Todos los estados' }`) y `STATUS_ACTION_FUTURE_TOOLTIP = 'Funcionalidad de cambio de estado disponible en una versión futura'` + `RESULTS_FUTURE_TOOLTIP`. |
| `hooks/index.ts` / `components/index.ts` / `services/index.ts` | Re-exportar `useElections`, `PAGE_SIZE_OPTIONS`, `ElectionsTable`, `getElections`.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `src/modules/elections/index.ts`                               | Re-exportar `ElectionsTable`, `useElections`, `getElections` y los tipos nuevos (`ElectionFilters`, `ElectionListItem`).                                                                                                                                                                                                                                                                                                                                                                                      |
| `components/ElectionWizard.tsx`                                | `isEditableStatus` (línea 60): `status === 'PENDING' \|\| status === 'CREATED'`; ajustar el texto de la alerta (líneas 252-262) a "Solo las elecciones pendientes o creadas pueden editarse desde el wizard".                                                                                                                                                                                                                                                                                                 |

### Nuevos — módulo `src/modules/elections/`

| Archivo                         | Responsabilidad                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hooks/useElections.ts`         | Réplica de `useCandidates`: filtros en estado local con debounce 300 ms, `page`/`limit` en URL (`useSearchParams`), fetch con guardia `active`, `normalizeError` descartando `causedByCancel`, `reload`, `clearFilters`, `hasActiveFilters`, `resetPage` al cambiar filtros, `setPageSize` con `page=1`, clamp de `page > totalPages`. Exporta `PAGE_SIZE_OPTIONS = [10, 25, 50, 100]`. |
| `components/ElectionsTable.tsx` | Composición del `DataTable`: columnas, filtros, `RowActions`, toolbar, estados empty/error/loading.                                                                                                                                                                                                                                                                                     |

### Modificados — compartidos y páginas

| Archivo                                   | Cambio                                                                                                                                                                                                                                |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/data-table.tsx` | `DataTableFilter.type` += `'date'`; en `renderFilter` (común a desktop y móvil) rama con `Input type="date"` (`label`, `hideLabel`, `value`, `onChange`, mismos `containerClassName` que `search`). Sin más cambios en el componente. |
| `src/shared/utils/formatters.ts`          | Nuevo `formatDateTime(date: Date): string` (`Intl.DateTimeFormat('es-ES')` fecha + hora `HH:mm`), reutilizable.                                                                                                                       |
| `src/pages/management/ElectionsPage.tsx`  | Reemplazar `PagePlaceholder` por `usePage('Elecciones')`, un único `h1` y `<ElectionsTable />` (patrón `CandidatesPage.tsx`).                                                                                                         |

**No se modifica**: `constants.ts` (`API_ENDPOINTS.elections.root` y las tres rutas ya existen), `src/routes/index.tsx`, resto de `ui/`, `modules/dashboard`, `ElectionShowPage` (sigue siendo el destino del detalle).

---

## 4. Flujo de datos

```
ElectionsPage
  └── ElectionsTable (módulo)
        └── useElections
              ├── local: filters { name, status, startDate }  (debounce 300 ms)
              ├── URL:   page, limit                          (useSearchParams)
              └── electionService.getElections(filters, page, limit)
                    → GET /api/v1/elections?name&status&startDate&page&limit
                    → { data, meta } → electionMapper.toListResult
                    → DataTable (rows/total/page/pageSize/columns/loading/error/empty)
```

- Cambio de cualquier filtro → resetea `page=1` (tras debounce).
- Cambio de `limit` → `page=1`; fetch inmediato para `page`/`limit`/`reloadKey`.
- Clamp: si `page > meta.totalPages` (con `totalPages >= 1`) → sincronizar URL a `totalPages`.

---

## 5. Columnas

| Columna     | Fuente                                       | Render                                                                                                                                                                                                                                                     |
| ----------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Nombre      | `name`                                       | `<span className="font-medium text-neutral-900">`.                                                                                                                                                                                                         |
| Descripción | `description`                                | Texto; vacío → "—" (sin desbordes: `line-clamp-2`).                                                                                                                                                                                                        |
| Estado      | `currentStatus`                              | `Badge` de `ELECTION_STATUS_BADGE_META` (texto + color; `dot` en `ACTIVE`; valor desconocido → `neutral` con la clave cruda).                                                                                                                              |
| Período     | `startDate`/`startTime`, `endDate`/`endTime` | Celda de dos líneas (patrón "Contacto" de `CandidatesTable`): `Inicio <formatDateTime(new Date(`${startDate}T${startTime}`))>` y `Fin <…endTime…>`; construir la fecha **sin `Z`** para que se interprete en hora local y no haya desfase de zona horaria. |
| Acciones    | —                                            | `align: 'end'`, componente `RowActions`.                                                                                                                                                                                                                   |

`rowKey = (election) => election.id`; `itemLabel = "elecciones"`.

---

## 6. Filtros (`DataTableFilter[]`)

| id          | tipo     | label           | opciones/placeholder                                      |
| ----------- | -------- | --------------- | --------------------------------------------------------- |
| `name`      | `search` | Nombre          | "Buscar por nombre…"                                      |
| `status`    | `select` | Estado          | `ELECTION_STATUS_FILTER_OPTIONS` (Todos + 6 estados)      |
| `startDate` | `date`   | Fecha de inicio | input nativo `YYYY-MM-DD`; se envía tal cual como "desde" |

---

## 7. Acciones por fila y toolbar

`RowActions` (`ElectionsTable.tsx`): botones `size="sm" variant="ghost" iconOnly` con `aria-label` descriptivo (`Ver detalle de {name}`, `Editar {name}`, `Iniciar {name}`…) y `Tooltip side="top"`.

| Acción         | Ícono (lucide) | Rol             | Estado                            | Comportamiento                                                                                         |
| -------------- | -------------- | --------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Ver detalle    | `Eye`          | ADMIN + AUDITOR | cualquier                         | Habilitado → `navigate(routeTo(electionShow, { id }))`.                                                |
| Editar         | `Pencil`       | Solo ADMIN      | `PENDING` / `CREATED`             | Habilitado → `navigate(routeTo(electionEdit, { id }))`. **No se renderiza** si no cumple rol o estado. |
| Iniciar        | `Play`         | Solo ADMIN      | `CREATED`                         | Deshabilitado + tooltip futuro.                                                                        |
| Cerrar         | `Square`       | Solo ADMIN      | `ACTIVE`                          | Deshabilitado + tooltip futuro.                                                                        |
| Publicar       | `Megaphone`    | Solo ADMIN      | `CLOSED`                          | Deshabilitado + tooltip futuro.                                                                        |
| Cancelar       | `XCircle`      | Solo ADMIN      | `PENDING` / `CREATED`             | Deshabilitado + tooltip futuro.                                                                        |
| Ver resultados | `BarChart3`    | ADMIN + AUDITOR | `ACTIVE` / `CLOSED` / `PUBLISHED` | Deshabilitado + tooltip "Consulta de resultados disponible en una versión futura".                     |

**Implementación de los botones deshabilitados**: usar `aria-disabled="true"` + `onClick` anulado + clases `opacity-60 cursor-not-allowed`, **sin `disabled` nativo**. Un `<button disabled>` no es enfocable y `Button` aplica `disabled:pointer-events-none`, por lo que el `Tooltip` (que se activa con `onFocus`/`onMouseEnter` del wrapper en `tooltip.tsx:41-44`) no sería accesible por teclado (DESIGN_SYSTEM §16.5).

**Toolbar (`toolbarActions`)**: botón "Crear elección" con ícono `Plus`, solo `ADMINISTRATOR`, habilitado → `navigate(ROUTES.protected.management.elections.create)` (usar `electionCreate`). Para AUDITOR: `undefined`.

---

## 8. Estados de interfaz

| Estado             | Comportamiento                                                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Carga              | `isLoading` → skeleton nativo del `DataTable` (`aria-busy`, resumen "Cargando elecciones…"), paginación deshabilitada.                    |
| Vacío sin filtros  | "No hay elecciones registradas" + descripción que apunte al botón "Crear elección" (solo ADMIN; para AUDITOR, texto informativo sin CTA). |
| Vacío con filtros` | "No se encontraron elecciones" + "Ninguna elección coincide con los filtros actuales" + acción `Limpiar filtros` (`clearFilters`).        |
| Error              | `error?.message` en el `Alert` del `DataTable` + "Reintentar" (`reload`). Cubre `400`/`403`; `401` lo resuelve el interceptor.            |

---

## 9. Accesibilidad y responsive

- Provisto por `DataTable`: tabla semántica con `caption` sr-only, `scope="col"`, labels en todos los filtros (incluido el de fecha, `hideLabel` + `Field`), regiones live (resumen, paginación, empty, error), scroll con `role="region" tabIndex={0}` y lista-cards en `<sm>`.
- Botones de acción deshabilitados enfocables (`aria-disabled`) → tooltip accesible por teclado y anuncia el motivo; `aria-label` completo en cada botón.
- `ElectionsPage`: `usePage('Elecciones')`, un solo `h1`, sin saltos de jerarquía.
- Checklist §20.15 de `docs/DESIGN_SYSTEM.md` antes de cerrar; `npm run lint` incluye `eslint-plugin-jsx-a11y`.

---

## 10. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

1. Carga inicial con skeleton; columnas correctas y período formateado (inicio/fin, hora local sin desfase).
2. `name` filtra con debounce 300 ms; combinación `name` + `status` + `startDate`.
3. Filtro `status` con los 6 estados (incluye CANCELED); badge "Cancelada" en la columna.
4. Filtro `startDate` (date picker) → la URL/llamada lleva `startDate=YYYY-MM-DD`; cambio de filtro resetea `page=1`.
5. Paginación navega y la URL refleja `page`/`limit`; `limit` 10/25/50/100 resetea `page=1`.
6. Recarga con `?page=3&limit=25` → misma página; params inválidos → defaults; clamp si `page > totalPages`.
7. Empty sin filtros vs. con filtros (+ "Limpiar filtros").
8. Error 400/403 → `Alert` + Reintentar; 401 → redirect.
9. `Eye` navega al detalle en cualquier estado y con ambos roles.
10. `Pencil` solo ADMIN en PENDING/CREATED → `/management/elections/:id/edit` con wizard **habilitado** (incluye CREATED); ausente en otros estados/roles.
11. Ciclo de vida: solo ADMIN; `Play` en CREATED, `Square` en ACTIVE, `Megaphone` en CLOSED, `XCircle` en PENDING/CREATED; todos `aria-disabled` con el tooltip exacto de versión futura. Sin ningún botón de eliminación.
12. `BarChart3` visible (deshabilitado) en ACTIVE/CLOSED/PUBLISHED para ambos roles; ausente en PENDING/CREATED/CANCELED.
13. Toolbar: "Crear elección" solo ADMIN → `/management/elections/new`.
14. Teclado: Tab llega a filtros (incl. fecha), paginación y todas las acciones con foco visible; tooltips accesibles por foco.
15. Responsive ~375px: scroll horizontal + lista-cards; panel de filtros colapsado en móvil.

---

## 11. Notas y riesgos

1. `ElectionStatusKey` gana `CANCELED`: obliga a ampliar `ELECTION_STATUS_LABELS` (Record exhaustivo) y `ELECTION_STATUS_KEYS` del mapper; si se omite esta última, `CANCELED` se mostraría como "Pendiente".
2. `modules/dashboard` **no** se modifica (`ELECTION_STATUS_META`/`ELECTION_STATUS_ORDER` quedan como estaban); el vocabulario se replica en `election.constants.ts` por autonomía de módulos.
3. "Ver resultados" visible también en `ACTIVE` (decisión confirmada, amplía el enunciado de la tarea).
4. Habilitar la edición en `CREATED` asume que `PATCH /api/v1/elections/{id}` acepta ese estado; si el backend responde `409`, el wizard ya muestra `electionNameConflict` (riesgo asumido y confirmado).
5. El backend de `GET /api/v1/elections` no está documentado en `docs/` ni en planes previos: el DTO refleja el contrato declarado en la tarea; el único supuesto es el shape de `meta` (§2).
