# Tarea 190 — Consulta y visualización del padrón electoral

> Branch: `feat/ts-190-consulta-padron-electoral`
> Alcance: solo consulta/visualización. Sin alta, edición ni eliminación de electores.

## 1. Objetivo

Habilitar la acción «Ver padrón de votantes» de la vista de detalle de una elección y crear una página dedicada, asociada al `electionId`, que consulte `GET /api/v1/elections/{electionId}/electoral-roll/electors` y muestre una tabla paginada con filtros por `programCode` e `identification`.

## 2. Decisiones de arquitectura

| Tema | Decisión |
| --- | --- |
| Routing | React Router DOM 7 con `createBrowserRouter`; ruta nueva registrada en `src/routes/index.tsx` y constante en `ROUTES`. |
| Estado de servidor | El proyecto no usa TanStack Query en la implementación actual: hooks manuales con `useEffect`, `normalizeError` y guardia `active` (patrón `useElections`, `useElectors`, `useElectoralRollSelection`). |
| Paginación | `page`/`limit` en la URL con `useSearchParams` (patrón de listados `useElections`/`useElectors`), opciones `PAGE_SIZE_OPTIONS` (`[10, 25, 50, 100]`). |
| Filtros | Estado local + debounce de 300 ms; se envían como query params solo si tienen valor tras `trim()`. |
| Tabla | Reutilizar `DataTable` (incluye skeleton, error, empty, paginación, vista móvil en cards y scroll horizontal accesible). |
| Estados de elector | Reutilizar `Badge`: `ACTIVE` → `success`/«Activo», `INACTIVE` → `neutral`/«Inactivo» (mismo criterio visual que `ElectorsTable`). |
| Navegación | `routeTo` + `ROUTES.protected.management.electionElectoralRoll`, conservando `:id`. |

## 3. Contrato del endpoint

```
GET /api/v1/elections/{electionId}/electoral-roll/electors
```

Query params previstos:

| Param | Uso |
| --- | --- |
| `programCode` | Filtro por código de programa académico. |
| `identification` | Filtro por número de identificación. |
| `page` | Página 1-based. |
| `limit` | Tamaño de página (`10/25/50/100`). |

Respuesta esperada (contrato ya usado por el servicio y el mapper existentes):

```jsonc
{
  "data": [
    {
      "id": "uuid",
      "firstName": "…",
      "lastName": "…",
      "email": "…",
      "identification": "…",
      "studentCode": "…",
      "programCode": "…",
      "status": "ACTIVE",
      "createdAt": "ISO-8601"
    }
  ],
  "meta": { "page": 1, "limit": 10, "total": 42, "totalPages": 5 }
}
```

Integración:

- Extender `getElectoralRollElectors` para aceptar filtros opcionales (`programCode`, `identification`) además de `page`/`limit`, sin romper la llamada actual del wizard.
- Construir los params omitiendo valores vacíos o solo espacios (patrón `toQueryParams` de `elector.service.ts`).
- Mapear con `electorMapper.toListResult` → `ElectorListResult { electors, total, totalPages }`.
- No crear una entrada nueva en `API_ENDPOINTS`: la URL se construye desde `API_ENDPOINTS.elections.root`, como ya hace el servicio.
- Errores: `400` formato de id/params inválidos, `403` requiere administrador, `404` elección no encontrada; usar `ERROR_MESSAGES` existentes y `normalizeError`. El `401` lo resuelve el interceptor global.

## 4. Cambios críticos

### 4.1 Contrato compartido de elector

El `ElectorDTO` actual de `src/modules/electors/types/elector.dto.ts` no incluye `identification`; el detalle sí lo tiene en `ElectorDetailDTO`. Para esta tarea:

- Añadir `identification` al contrato compartido de lista como campo opcional (`string | null`), de modo que `/api/v1/electors` siga siendo compatible si no lo envía.
- Añadir el campo equivalente opcional en `Elector` (`src/modules/electors/types/elector.types.ts`) o normalizarlo en el mapper a `undefined`/`''`.
- Ajustar `electorMapper.toDomain` para conservar/defensivamente normalizar `identification`.
- No cambiar `ElectorDetailDTO`/`ElectorDetail`: ya declaran `identification` requerido y siguen siendo compatibles con la base opcional.

> Dependencia: el backend debe devolver `identification` en el listado del padrón. Si no lo hace, la columna y la búsqueda no pueden implementarse correctamente.

### 4.2 Servicio

Modificar `src/modules/elections/services/electoral-roll.service.ts`:

- Ampliar la firma a `getElectoralRollElectors(electionId, page, limit, filters?)`, manteniendo la compatibilidad con `useElectoralRollSelection`.
- Añadir los query params `programCode` e `identification` cuando tengan valor.
- Mantener `electorMapper.toListResult`.

### 4.3 Hook de listado

Crear `src/modules/elections/hooks/useElectoralRollElectors.ts`:

- Firma: `useElectoralRollElectors(electionId: string)`.
- Estado: `electors`, `total`, `totalPages`, `page`, `limit`, `isLoading`, `error`, `filters` (`programCode`, `identification`), `reloadKey`.
- Acciones: `updateProgramCode`, `updateIdentification`, `setPage`, `setPageSize`, `clearFilters`, `reload`.
- `page`/`limit` desde `useSearchParams`; defaults `1`/`10`; validar valores inválidos.
- Debounce de 300 ms para los filtros; al cambiar un filtro, resetear `page=1`.
- Fetch con guardia `active` en el cleanup del efecto para descartar respuestas obsoletas; descartar `causedByCancel`.
- Si `page > totalPages` (con `totalPages >= 1`), corregir a la última página.
- `hasActiveFilters` calculado sobre los filtros aplicados.
- `clearFilters` limpia ambos campos y vuelve a la página 1.

### 4.4 Componente de tabla

Crear `src/modules/elections/components/ElectionElectoralRollTable.tsx`:

Columnas:

| Columna | Campo | Render |
| --- | --- | --- |
| Nombre completo | `firstName` + `lastName` | Texto con `font-medium text-neutral-900`; unir con espacio y `trim()`. |
| Correo electrónico | `email` | Texto; vacío → `—`. |
| Identificación | `identification` | Texto; vacío → `—`. |
| Código estudiantil | `studentCode` | Texto; vacío → `—`. |
| Código del programa académico | `programCode` | Texto; vacío → `—`. |
| Estado | `status` | `Badge` success/neutral con texto «Activo»/«Inactivo»; estado desconocido → `neutral` con el valor crudo. |

Composición:

- `DataTable<Elector>` con `rowKey`, `total`, `page`, `pageSize`, `onPageChange`, `onPageSizeChange`, `pageSizeOptions`, `isLoading`, `error`, `onRetry`, `itemLabel="votantes"`.
- Filtros `DataTableFilter[]`: `programCode` (`search`) e `identification` (`search`), con placeholders claros.
- `empty` diferenciado:
  - con filtros: «No se encontraron votantes» + «Limpiar filtros».
  - sin filtros: «El padrón de esta elección no tiene votantes registrados».
- No incluir acciones de fila ni selección.

### 4.5 Página y navegación

Crear `src/pages/management/ElectionElectoralRollPage.tsx`:

- `useParams<{ id: string }>()`, `usePage('Padrón de votantes')`.
- Enlace «Volver a la elección» a `ROUTES.protected.management.electionShow` con el `id` (patrón de `ElectionEditPage`).
- Un único `h1` «Padrón de votantes».
- Renderizar `<ElectionElectoralRollTable key={id} electionId={id} />` para que un cambio de elección remonte el estado y no reutilice filas anteriores.

Habilitar la acción en `src/modules/elections/components/ElectionDetailActions.tsx`:

- Sustituir el botón deshabilitado de «Ver padrón de votantes» por un `Button` habilitado que navegue a `routeTo(ROUTES.protected.management.electionElectoralRoll, { id: election.id })`.
- Mantener la visibilidad actual para `ADMINISTRATOR`.
- Eliminar el `Tooltip` y el `aria-disabled` de esa acción.
- Retirar `ELECTION_ELECTORAL_ROLL_TOOLTIP` de `election.constants.ts` (solo lo usa esta acción).

Rutas:

- Añadir en `src/shared/config/constants.ts`:
  `electionElectoralRoll: '/management/elections/:id/electoral-roll'`.
- Registrar en `src/routes/index.tsx` como hija de `ManagementLayout`, con `lazyImport` de la página y `AuthGuard` para `ADMINISTRATOR` (redirección a `ROUTES.protected.management.elections`).
- No modificar la ruta existente de detalle.

## 5. Reutilización

| Recurso | Uso |
| --- | --- |
| `DataTable` / `Pagination` | Tabla, skeleton, error, empty, paginación y vista responsive. |
| `Badge` | Estado del elector. |
| `Alert`, `Button`, `EmptyState` | Estados de error y vacío. |
| `FilterInput` (vía `DataTableFilter` tipo `search`) | Campos de búsqueda. |
| `electorMapper.toListResult` / `ElectorListResult` | Mapeo de la respuesta paginada. |
| `normalizeError`, `ApiError`, `ERROR_MESSAGES` | Manejo de errores. |
| `PAGE_SIZE_OPTIONS` | Opciones de tamaño de página. |
| `routeTo`, `ROUTES`, `usePage` | Navegación y título de página. |
| Patrón `useElections`/`useElectors` | URL pagination, debounce, reset de página, clamp y guardia `active`. |

## 6. Estados, concurrencia y datos obsoletos

- **Carga:** `DataTable` muestra skeleton y `aria-busy`; resumen «Cargando votantes…»; paginación deshabilitada.
- **Error:** `Alert` del `DataTable` + botón «Reintentar» (`reload`). Se distingue de «sin resultados».
- **Sin resultados:** `EmptyState` del `DataTable`, con copy y acción de limpieza según haya filtros o no.
- **Contenido:** tabla con paginación y controles.
- **Condiciones de carrera:** cleanup `active = false` en cada re-ejecución del efecto (cambio de filtros, página, límite o `reloadKey`); las respuestas antiguas se ignoran. El debounce reduce solicitudes intermedias.
- **Cambio de elección:** la página remonta la tabla con `key={id}`; el hook se reinicia y no muestra datos de la elección anterior.
- **Filtros:** se combinan; se recortan con `trim()`; los vacíos no se envían; cambiar un filtro resetea `page=1`; «Limpiar filtros» recupera el listado completo.
- **Paginación:** metadatos `meta.total`/`meta.totalPages`; `DataTable` calcula el total de páginas con `total` y `pageSize`; se corrige la página fuera de rango.

## 7. Responsive y accesibilidad

- `DataTable` ya resuelve tabla semántica, `caption` sr-only, scroll horizontal con `role="region"` y `tabIndex`, vista móvil en lista de tarjetas, panel de filtros colapsable y paginación con `aria-current`.
- Cada filtro tiene label asociado (`FilterInput`/`Field`).
- Estado del elector comunicado con texto + color (nunca solo color).
- Estados de carga (`role="status"`), error (`role="alert"`) y vacío (`role="status"`) ya soportados por los componentes reutilizados.
- Página con un único `h1`, `usePage` para título y foco en `main` al navegar.
- Fallback `—` para campos opcionales ausentes, evitando celdas vacías ambiguas.

## 8. Archivos afectados

### Nuevos

- `src/pages/management/ElectionElectoralRollPage.tsx`
- `src/modules/elections/components/ElectionElectoralRollTable.tsx`
- `src/modules/elections/hooks/useElectoralRollElectors.ts`

### Modificados

- `src/shared/config/constants.ts` — nueva ruta.
- `src/routes/index.tsx` — lazy import y ruta protegida.
- `src/modules/elections/components/ElectionDetailActions.tsx` — habilitar y navegar.
- `src/modules/elections/election.constants.ts` — retirar tooltip obsoleto.
- `src/modules/elections/services/electoral-roll.service.ts` — filtros opcionales.
- `src/modules/elections/types/election.dto.ts` — tipo de query params del padrón si se centraliza.
- `src/modules/electors/types/elector.dto.ts` — `identification` opcional.
- `src/modules/electors/types/elector.types.ts` — `identification` opcional en dominio.
- `src/modules/electors/mappers/elector.mapper.ts` — normalización de `identification`.
- `src/modules/elections/hooks/index.ts` — exportar hook.
- `src/modules/elections/components/index.ts` — exportar tabla.
- `src/modules/elections/index.ts` — re-exportar hook/componente/tipos nuevos.

## 9. Riesgos y posibles impactos

1. **Contrato no confirmado:** el servicio actual solo envía `page`/`limit` y el DTO de lista no tiene `identification`. Si el backend no admite `programCode`/`identification` o no devuelve `identification`, la funcionalidad queda bloqueada; hay que confirmarlo antes de implementar.
2. **Paginación:** se asumen `page`/`limit` y `meta { page, limit, total, totalPages }` por el contrato ya implementado; si el backend usa otros nombres, ajustar solo DTO/servicio/hook.
3. **Impacto en `/electors`:** extender `ElectorDTO` con `identification` opcional no rompe la tabla existente, pero conviene verificar que el backend no cambie el shape.
4. **Roles:** la acción actual es solo para `ADMINISTRATOR`. Si `AUDITOR` también debe consultar el padrón, ampliar la visibilidad del botón y el `AuthGuard` de la ruta.
5. **Datos obsoletos:** la guardia `active` evita sobrescrituras, pero no cancela la petición HTTP (el proyecto no usa `AbortController` en sus hooks). Es suficiente para el requisito funcional y mantiene el patrón existente.
6. **Privacidad:** `identification` es dato sensible; solo se muestra y se envía como filtro, sin logs adicionales.
7. **Estados desconocidos:** no normalizar `status` a un valor inventado; mostrar badge neutral con el valor crudo.
8. **Página fuera de rango:** si los filtros reducen el total, se corrige a la última página disponible.
9. **Tooltip retirado:** `ELECTION_ELECTORAL_ROLL_TOOLTIP` solo se usa en `ElectionDetailActions`; eliminarlo no afecta otros módulos.

## 10. Información pendiente de confirmar

- ¿El endpoint acepta exactamente `programCode` e `identification` como query params?
- ¿La respuesta incluye `identification` en cada elector del listado del padrón?
- ¿Los nombres de paginación y el shape de `meta` son los mismos que usa `GET /api/v1/electors`?
- ¿El padrón debe ser visible solo para `ADMINISTRATOR` o también para `AUDITOR`?
- ¿Qué campos pueden faltar o llegar `null` (`email`, `studentCode`, `programCode`, `identification`, `status`)?
- ¿La ruta debe ser `/management/elections/:id/electoral-roll` o se prefiere otro nombre?

## 11. Verificación posterior (al implementar)

`npm run format && npm run lint && npm run build` y prueba manual de:

- navegación desde el detalle de la elección conservando el `id`;
- filtros combinados con debounce y reset de página;
- limpieza de filtros y recuperación del listado completo;
- paginación y cambio de tamaño de página;
- estados de carga, error con reintento y sin resultados;
- cambio entre elecciones sin datos residuales;
- vista móvil y navegación por teclado.
