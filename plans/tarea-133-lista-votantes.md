# Tarea 133 — Lista de votantes con filtros y paginación

> Branch: `feat/ts-133-lista-votantes-filtros-paginacion`
> Scope: implementar el listado de votantes en el portal de administración usando el `DataTable` (Tarea 8), con filtros, paginación por URL y acciones por fila según rol. Contiene solo lectura; no hay alta individual, edición ni desactivación funcional (ver §8).

---

## 1. Decisiones confirmadas

| Tema           | Decisión                                                                                                                                                                                                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Filtros        | Tres inputs de búsqueda separados (`name`, `studentCode`, `programCode`) + un `select` de estado (`status`). Cada input se mapea 1:1 a su query param. Sin params inventados.                                                                                                                               |
| Paginación     | Controlada por la URL (query params `page` y `limit`). Filtros en estado local del hook (patrón candidatos). Al cambiar filtros o `limit` se resetea `page=1`. Valores: `page` >= 1, `limit` en `[10, 25, 50, 100]` (default 10).                                                                           |
| Roles          | Lista visible a `ADMINISTRATOR` y `AUDITOR`. `Editar` y `Desactivar/Reactivar` se renderizan solo para `ADMINISTRATOR`. `Ver detalle` se renderiza para ambos.                                                                                                                                              |
| Acciones       | `Ver detalle`, `Editar` y `Desactivar/Reactivar` son **referencias deshabilitadas** (sin endpoint detectado en esta tarea: no existen tareas de detalle/edición de votantes). `Desactivar` si `status === ACTIVE`; `Reactivar` si `INACTIVE`. Botón con `aria-label` accesible + `Tooltip` de tarea futura. |
| Carga masiva   | Botón prominente **deshabilitado** con `Tooltip` ("Disponible próximamente") como punto de integración de la Tarea 37 (no implementada aún). Solo `ADMINISTRATOR`.                                                                                                                                          |
| Estado votante | `ACTIVE` / `INACTIVE` (mismo modelo que candidatos). Badge: `success` "Activo" / `neutral` "Inactivo".                                                                                                                                                                                                      |
| Contrato API   | `GET /api/v1/electors` con envelope `{ data: [...], meta: { page, limit, total, totalPages } }` según el contrato de la tarea. No coincide con `ApiPaginatedResponse` (`items/pageSize`); se tipa con DTO propio (§2).                                                                                      |

---

## 2. Contrato backend

`GET {VITE_API_URL}/api/v1/electors`

Query params:
`name` (texto), `studentCode` (texto), `programCode` (texto), `status` (`ACTIVE | INACTIVE`), `page` (1-based), `limit` (default 10).

Respuesta:

```jsonc
{
  "data": [{ "id", "firstName", "lastName", "studentCode", "programCode", "email", "status", "createdAt": "ISO-8601" }],
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

Errores: `400` (params inválidos), `401` (no autenticado, ya gestionado por el interceptor de `apiClient` → redirect), `403` (rol insuficiente). Todos se normalizan con `normalizeError` y se muestran en el estado de error del `DataTable`.

---

## 3. Archivos

### Nuevos — módulo `src/modules/electors/`

| Archivo                        | Responsabilidad                                                                                                                                                                                                                        |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `types/elector.types.ts`       | Dominio: `Elector`, `ElectorStatus`, `ElectorFilters` (`name`, `studentCode`, `programCode`, `status`).                                                                                                                                |
| `types/elector.dto.ts`         | API: `ElectorDTO` (fechas string), `ElectorsMeta` (`page/limit/total/totalPages`), `ElectorsListResponse` (`{ data, meta }`), `ElectorQueryParams`.                                                                                    |
| `mappers/elector.mapper.ts`    | `toDomain(dto)` → `createdAt: Date`; `toDomainList(dtos)`; helper que desenvuelve `{ data, meta }` → dominio + metadatos.                                                                                                              |
| `services/elector.service.ts`  | `getElectors(filters: ElectorFilters, page: number, limit: number)` → `{ electors: Elector[], total: number, totalPages: number }`. Usa `apiClient.get` con `params` y aplica el mapper. Sin `create/update/deactivate` en esta tarea. |
| `hooks/useElectors.ts`         | Estado de filtros (debounce 300ms), lectura/escritura de `page` y `limit` en la URL (`useSearchParams`), fetch con guardia de respuestas obsoletas, `reload`, clamp de `page` fuera de rango.                                          |
| `components/ElectorsTable.tsx` | Composición del `DataTable`: columnas, filtros, acciones por fila, toolbar (Carga masiva), estados empty/error/loading, enlace de paginación.                                                                                          |
| `index.ts`                     | Barrel del módulo: re-exporta `ElectorsTable`, `useElectors`, `getElectors`, tipos.                                                                                                                                                    |

> `schemas/` se omite: no hay formularios en esta tarea (alta individual prohibida; edición es referencia futura).

### Modificados

| Archivo                                 | Cambio                                                                                                                                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`        | Añadir `API_ENDPOINTS.electors.root = '/api/v1/electors'`. No se agregan rutas: `ROUTES…electors` ya existe y detalle/edición son referencias sin ruta.                       |
| `src/shared/utils/formatters.ts`        | **Crear** (documentado en `ARCHITECTURE.md` pero inexistente): `formatDate(date: Date): string` con `Intl.DateTimeFormat('es-ES')`. Reutilizable por elecciones/logs futuros. |
| `src/pages/management/ElectorsPage.tsx` | Reemplazar el stub `PagePlaceholder` por composición tipo `CandidatesPage`: `usePage('Votantes')`, un `h1`, render `ElectorsTable`.                                           |

No se modifica `DataTable` ni el resto de `ui/`.

---

## 4. Flujo de datos

```
ElectorsPage
  └── ElectorsTable (módulo)
        └── useElectors
              ├── estado local: filters (name, studentCode, programCode, status)
              ├── URL: page, limit (useSearchParams)
              └── electorService.getElectors(filters, page, limit) → apiClient.get(
                    /api/v1/electors?name&studentCode&programCode&status&page&limit )
              Dominio → DataTable (rows/total/page/pageSize/columns/empty/error/loading)
```

- **Debounce**: solo los cambios de filtro (300ms, igual que `useCandidates`). Los cambios de `page`/`limit` disparan fetch inmediato: mantener un estado `debouncedFilters` actualizado por `setTimeout`, y que el efecto de fetch dependa de `[debouncedFilters, page, limit, reloadKey]`.
- **Guardia**: flag `active` en el efecto para ignorar respuestas obsoletas (patrón `useCandidates`); `normalizeError` descarta cancelaciones (`causedByCancel`).
- **Clamp de página**: tras el fetch, si `page > meta.totalPages` (con `totalPages >= 1`), sincronizar la URL a `totalPages` para no quedarse en una página vacía por filtros ventosa o borrado externo.

---

## 5. Paginación por URL (`useSearchParams`)

- Lectura en el hook: `page = clamp(parseInt(searchParams.get('page') ?? '1'), min 1)`; `limit = clamp(parseInt(searchParams.get('limit') ?? '10'), entre pageSizeOptions)`. Params ausentes/inválidos → default (1 / 10).
- Escritura: `setSearchParams(prev => nextParams, { replace: false })` manteniendo el resto de params.
- `onPageChange(page)` → actualiza `page`.
- `onPageSizeChange(limit)` → actualiza `limit` **y** resetea `page=1`.
- Cambio de cualquier filtro → resetea `page=1`.
- `DataTable` recibe `page` y `pageSize`(=limit), `total`, `onPageChange`, `onPageSizeChange`, `pageSizeOptions=[10,25,50,100]`. La infraestructura de paginación del `DataTable` (`Pagination`, selector de filas por página, resumen "Mostrando X–Y de Z") cubre navegación y accesibilidad (`aria-current`, `role="status"`).

---

## 6. Columnas

| Columna              | Fuente                   | Render                                                                                        |
| -------------------- | ------------------------ | --------------------------------------------------------------------------------------------- |
| Nombre completo      | `firstName` + `lastName` | `cell` con `<span className="font-medium">`, helper `fullName` (como candidatos).             |
| Código de estudiante | `studentCode`            | texto por defecto.                                                                            |
| Código de programa   | `programCode`            | texto por defecto.                                                                            |
| Correo               | `email`                  | texto por defecto.                                                                            |
| Estado               | `status`                 | `Badge`: `ACTIVE` → `success` "Activo"; `INACTIVE` → `neutral` "Inactivo" (nunca color solo). |
| Fecha de creación    | `createdAt`              | `cell` con `formatDate` (es-ES).                                                              |
| Acciones             | —                        | `align: 'end'`, componente `RowActions` (ver §8).                                             |

`rowKey = (elector) => elector.id`. `itemLabel = "votantes"`.

---

## 7. Filtros (`DataTableFilter[]`)

| id            | tipo     | label                | placeholder/options                                                                   |
| ------------- | -------- | -------------------- | ------------------------------------------------------------------------------------- |
| `name`        | `search` | Nombre               | "Buscar por nombre…"                                                                  |
| `studentCode` | `search` | Código de estudiante | "Buscar por código de estudiante…"                                                    |
| `programCode` | `search` | Código de programa   | "Buscar por código de programa…"                                                      |
| `status`      | `select` | Estado               | `{ value: '', label: 'Todos los estados' }`, `ACTIVE` "Activo", `INACTIVE` "Inactivo" |

Definición idéntica al patrón de `CandidatesTable`, mapeada a los params del contrato.

---

## 8. Acciones por fila y toolbar

**`RowActions`** (`ElectorsTable.tsx`): botones `size="sm" variant="ghost" iconOnly` con `aria-label` descriptivo (p. ej. `Ver detalle de {name}`, `Editar {name}`, `Desactivar {name}` / `Reactivar {name}`) y `Tooltip`.

| Acción      | Ícono (lucide) | Rol                  | Estado          | Comportamiento                                       |
| ----------- | -------------- | -------------------- | --------------- | ---------------------------------------------------- |
| Ver detalle | `Eye`          | Ambos roles          | cualquier       | Deshabilitado, referencia a tarea futura de detalle. |
| Editar      | `Pencil`       | Solo `ADMINISTRATOR` | cualquier       | Deshabilitado, referencia a tarea futura de edición. |
| Desactivar  | `Power`        | Solo `ADMINISTRATOR` | solo `ACTIVE`   | Deshabilitado, referencia.                           |
| Reactivar   | `Power`        | Solo `ADMINISTRATOR` | solo `INACTIVE` | Deshabilitado, referencia.                           |

**Toolbar (`toolbarActions`)**: botón "Cargar votantes" con ícono `Upload`, solo `ADMINISTRATOR`, **deshabilitado**, `Tooltip` "Disponible próximamente (Tarea 37)". Sin navegación. Es el punto de integración documentado para la Tarea 37. No existe ningún botón/flujo de "Crear votante" individual.

---

## 9. Estados de interfaz

- **Carga**: `isLoading` del hook → skeleton del `DataTable` (`aria-busy`, anuncio "Cargando votantes…"), paginación y checkbox deshabilitados.
- **Vacío sin filtros**: `empty` → "No hay votantes registrados" + descripción apuntando a la carga masiva (con CTA deshabilitado o texto informativo).
- **Vacío con filtros** (algún filtro con valor): "No se encontraron votantes" + "Ningún votante coincide con los filtros actuales" + acción `Limpiar filtros` (`clearFilters` resetea filtros y `page=1`).
- **Error**: `error?.message` → `Alert` del `DataTable` + botón "Reintentar" (`reload`). Cubre `400`/`403`; `401` lo resuelve el interceptor (redirect). Si falla un cambio de página, se mantiene el estado de error con retry.

---

## 10. Accesibilidad y responsive

- Proveídos por el `DataTable` (Tarea 8): tabla semántica con `<caption>` sr-only, `scope="col"`, labels en filtros (`FilterInput`/`Select`), anillos de foco, regiones live (resumen + "Page X of Y" + empty + error), scroll horizontal con `role="region" tabIndex={0}` y lista-cards en `<sm>`.
- Los botones de acción deshabilitados conservan `aria-label` y aparecen en el orden natural de tabulación para usuarios de teclado.
- `ElectorsPage`: `usePage('Votantes')`, un único `h1`, sin saltos de jerarquía.
- Checklist §20.15 de `docs/DESIGN_SYSTEM.md` antes de dar por cerrada; `npm run lint` incluye `eslint-plugin-jsx-a11y`.

---

## 11. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

1. Carga inicial con skeleton; columnas correctas y `createdAt` formateado.
2. `name`/`studentCode`/`programCode` filtran por su param (debounce 300ms); combinación de filtros.
3. Filtro `status` (Todos/Activo/Inactivo).
4. Cambio de filtro resetea `page=1`; paginación navega y la URL refleja `page`/`limit`.
5. Cambio de `limit` (10/25/50/100) resetea `page=1` y recalcula resumen/`totalPages`.
6. Recarga la URL con `?page=3&limit=25` → misma página; params inválidos → defaults.
7. Empty sin filtros vs. con filtros (+ "Limpiar filtros").
8. Error 400/403 → `Alert` + Reintentar; 401 → redirect a login.
9. Acciones por fila según rol (ambos ven "Ver detalle"; solo ADMIN "Editar"/"Desactivar"/"Reactivar") y estado (`ACTIVE`→Desactivar, `INACTIVE`→Reactivar), todas deshabilitadas como referencia.
10. Toolbar: "Cargar votantes" solo ADMIN, deshabilitado. Ausencia total de "Crear votante".
11. Keyboard: foco visible en filtros/paginación/acciones; anuncios aria-live sin duplicación.
12. Responsive ~375px: scroll horizontal + lista-cards móvil legible; toolbar/footer hacen wrap.

---

## 12. Notas e inconsistencias detectadas

1. El contrato de electores (`{ data, meta }` con `limit`/`totalPages`) no coincide con `ApiPaginatedResponse<T>` (`{ items, total, page, pageSize }` en `src/shared/types/api.types.ts`) ni con el envelope `{ data }` de candidatos. Se resuelve con DTO propio del módulo; no se toca el tipo compartido (cleanup de doc-drift queda fuera de alcance).
2. `shared/utils/formatters.ts` está documentado en `ARCHITECTURE.md` pero no existe; se crea solo con `formatDate` (al mínimo necesario).
3. La Tarea 37 (carga masiva) no existe en código ni planes; el botón deshabilitado es el punto de integración.
4. No hay rutas de detalle/edición de votantes; las acciones de fila quedan como referencias deshabilitadas siguiendo el precedente de candidatos (Tareas 33/34).
