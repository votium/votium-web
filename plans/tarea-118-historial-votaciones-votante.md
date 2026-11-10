# Tarea 118 — Historial de votaciones del votante

> Vista `/portal/history`: listado paginado de las elecciones en las que el
> votante autenticado participó, con filtros por código, estado y rango de
> fechas. No muestra votos individuales, candidaturas ni ninguna información
> que permita inferir el sentido del voto.

---

## 1. Decisiones y contrato

| Tema                   | Decisión                                                                                                                                                                                                                                       |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Endpoint               | `GET /api/v1/electors/{id}/elections` con el `id` del usuario autenticado (`useAuth().user.id`).                                                                                                                                               |
| Respuesta              | Envelope `{ data, meta: { page, limit, total, totalPages } }`. La paginación usa los metadatos del backend; no se simulan totales ni páginas.                                                                                                  |
| Fecha de participación | `participationDate` (ISO-8601), según el contrato de la tarea. Se muestra formateada y destacada, separada de las fechas de inicio/fin de la elección.                                                                                         |
| Query params           | `electionCode`, `status`, `startDate`, `endDate`, `page`, `limit`. `status`, `startDate`, `page` y `limit` siguen la convención del listado administrativo (`useElections`); `electionCode` y `endDate` se derivan de los campos del contrato. |
| Estados                | Se reutilizan las claves oficiales (`PENDING`, `CREATED`, `ACTIVE`, `CLOSED`, `PUBLISHED`, `CANCELED`) y sus badges de `election.constants.ts`.                                                                                                |
| Resultados             | Solo se ofrece el acceso cuando `currentStatus === 'PUBLISHED'`, mediante un helper reutilizable `isElectionResultsAvailable`. Se reutiliza la ruta de la Tarea 117 (`/portal/elections/:id/results`).                                         |
| Detalle                | Se reutiliza la ruta de la Tarea 117 (`/portal/elections/:id`). La Tarea 117 se incorporó a esta rama como dependencia (ya existía en `feat/ts-117-detalle-eleccion-votante`).                                                                 |
| Privacidad             | La UI muestra un aviso explícito de secreto del voto. El dominio del historial **no** incluye candidaturas ni identificadores de voto; `hasVoted` solo se usa para reflejar participación.                                                     |
| Reutilización          | `DataTable` (filtros, estados, skeleton, paginación y layout responsive), `Badge`, `Card`, `Note`, `Button`, `Link`, `formatDateTime` y los hooks/constantes existentes del módulo `elections`.                                                |

---

## 2. Cambios críticos

1. Añadir el contrato DTO, el modelo de dominio, el mapper y el servicio del
   historial del votante en `modules/elections`.
2. Crear `useElectorElectionHistory` con filtros debounced, página/límite en la
   URL, reinicio de página al filtrar, `reload` y distinción entre vacío y sin
   resultados.
3. Crear la tarjeta de cada elección (`ElectorHistoryCard`) con nombre, código,
   estado, fecha de participación destacada, período y votantes registrados;
   enlaces a detalle y, si aplica, a resultados.
4. Crear `ElectorHistoryView` con el aviso de privacidad y el `DataTable`
   configurado con los cuatro filtros, la acción de limpiar y los estados.
5. Sustituir el placeholder de `ElectorHistoryPage` por la vista real,
   conservando el acceso a la guía de usuario.
6. Extender `DataTable` con un `totalPages` opcional para consumir directamente
   los metadatos del backend sin recalcularlos.
7. Extraer `isElectionResultsAvailable` y reutilizarlo en la vista de detalle de
   la Tarea 117.

---

## 3. Archivos afectados

### Nuevos

- `src/modules/elections/hooks/useElectorElectionHistory.ts`
- `src/modules/elections/components/ElectorHistoryView.tsx`
- `src/modules/elections/components/ElectorHistoryCard.tsx`

### Modificados

- `src/modules/elections/types/election.types.ts`
- `src/modules/elections/types/election.dto.ts`
- `src/modules/elections/types/index.ts`
- `src/modules/elections/mappers/election.mapper.ts`
- `src/modules/elections/mappers/index.ts`
- `src/modules/elections/services/election.service.ts`
- `src/modules/elections/services/index.ts`
- `src/modules/elections/hooks/index.ts`
- `src/modules/elections/components/index.ts`
- `src/modules/elections/index.ts`
- `src/modules/elections/election.constants.ts`
- `src/modules/elections/components/ElectorElectionActions.tsx`
- `src/shared/components/ui/data-table.tsx`
- `src/pages/elector/ElectorHistoryPage.tsx`

Sin cambios en rutas: las rutas del portal (`history`, `election`,
`electionResults`) ya existen tras incorporar la Tarea 117.

---

## 4. Estados de interfaz

- **Carga:** skeleton de tarjetas de `DataTable`; también se activa mientras
  los filtros están pendientes de debounce para no mostrar resultados
  desactualizados.
- **Vacío:** el votante no tiene participaciones (`total === 0` sin filtros).
- **Sin resultados:** `total === 0` con filtros activos; incluye acción para
  limpiarlos.
- **Error:** `Alert` de `DataTable` + botón «Reintentar».
- **Contenido:** tarjetas con filtros, resumen, selector de tamaño y paginación.

---

## 5. Riesgos e impactos

- El backend aún no implementa el endpoint. El nombre `participationDate` y los
  query params `electionCode`/`endDate` se toman del contrato de la tarea y de
  la convención del listado administrativo; si el backend definitivo usa otros
  nombres, solo habrá que ajustar el DTO, el mapper y `toHistoryQueryParams`.
- Se incorporó la rama local de la Tarea 117 porque esta vista reutiliza sus
  rutas de detalle/resultados; no se duplica esa implementación.
- No se muestran candidaturas ni `statusHistory` en la vista para minimizar
  cualquier riesgo de privacidad, aunque el endpoint los devuelva.
- Cambio aditivo y opcional en `DataTable` (`totalPages`): los listados
  existentes conservan su comportamiento.
