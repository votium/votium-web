# Tarea 137 — Detalle del votante con sus elecciones

> Vista de detalle del votante en el portal de gestión (`/management/electors/:id`)
> con su tarjeta de información y el historial de elecciones en las que participa
> (estado, elegibilidad y participación, sin revelar el sentido del voto). Réplica
> del patrón ya implementado en votante-candidato (Tarea 135):
> `useEffect` + estado + `normalizeError`, `DataTable`, `Badge`, `Skeleton`,
> `EmptyState` y `Alert`. Sin librerías nuevas.

---

## 1. Decisiones confirmadas

| Tema                     | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrato de detalle      | `GET /api/v1/electors/{id}` responde un **objeto plano** (sin envelope `{ data }`): campos de `ElectorDTO` + `identification` (string), `isActive` (boolean), `updatedAt` (ISO-8601) y `elections: [{ id, name, status, isEligible, hasVoted }]`. Cada item de elección **incluye `id`** (confirmado) y la navegación usa ese `id`. Parseo defensivo `ElectorDetailDTO \| { data: ElectorDetailDTO }` (patrón `candidate.service.ts:68-73`): admite el bare object actual y mantiene compatibilidad con envoltura futura. |
| `isActive` vs `status`   | El DTO de detalle tipa `isActive: boolean` (contrato de la tarea). El dominio NO expone `isActive`: el mapper deriva `status` (`true → 'ACTIVE'`, `false → 'INACTIVE'`), conservando el modelo de dominio existente (`Elector.status`) y la consistencia con badges, tabla y `ElectorStatusConfirmDialog`. **Confirmado con el usuario.**                                                                                                                                                                                 |
| Elegibilidad             | Columna "Elegibilidad": `isEligible=true` → `Badge variant="success"` con icono `Check` y texto "Elegible"; `false` → `Badge variant="neutral"` con icono `X` y texto "No elegible". Siempre texto + color + icono (DESIGN_SYSTEM §4.5). **Confirmado.**                                                                                                                                                                                                                                                                  |
| Participación            | Columna "Participación": si `isEligible=false` → `Badge variant="neutral"` "No aplica" (ignora `hasVoted`). Si `isEligible=true`: `hasVoted=true` → `Badge variant="success"` con icono `Check` "Ha votado"; `hasVoted=false` → `Badge variant="neutral"` "No ha votado". Nunca se muestra contenido/sentido del voto (imparcialidad). **Confirmado.**                                                                                                                                                                    |
| Navegación a la elección | La columna "Elección" enlaza a `ROUTES.protected.management.electionShow` (`/management/elections/:id`, ruta ya registrada) usando `election.id` y `routeTo` (helper ya existente, `src/shared/utils/routes.ts:37`).                                                                                                                                                                                                                                                                                                      |
| Acceso                   | Visible para `ADMINISTRATOR` y `AUDITOR` (el botón "Ver detalle" de la tabla ya se renderiza para ambos roles). Sin `AuthGuard` adicional: `ManagementLayout` ya protege admin\|auditor (`ManagementLayout.tsx:28-31`). El sidebar conserva "Votantes" activo en el detalle vía prefijo (`isRouteActive`).                                                                                                                                                                                                                |
| Detalle en la tabla      | Habilitar el botón "Ver detalle" (`ElectorsTable.tsx:36-45`): quitar `disabled` y "Ver detalle (tarea futura)", navegar a `electorShow` con el `id` de la fila. "Editar" permanece deshabilitado (tarea futura).                                                                                                                                                                                                                                                                                                          |
| Errores                  | Mapeo del detalle por `status`: 400 → `ERROR_MESSAGES.electorInvalidIdFormat`; 403 → `ERROR_MESSAGES.electorRequiresAdmin`; 404 → `ERROR_MESSAGES.electorNotFound`; resto → `error.message` (normalize). 401 lo resuelve el interceptor (`axios.ts` `handleUnauthorized`). Se reutiliza `electorRequiresAdmin` ("…rol de administrador…") tal cual: mismo precedente que el detalle de candidatos (Tarea 135), sin tocar el texto compartido. Constantes ya existentes; no se añaden claves.                              |
| Ruta                     | Nueva constante `ROUTES.protected.management.electorShow = '/management/electors/:id'`. Sin conflicto de ruta: React Router prioriza `electors/import` (estática) sobre `electors/:id`.                                                                                                                                                                                                                                                                                                                                   |
| Campos de la tarjeta     | 9 campos: Nombres, Apellidos, Número de identificación, Código de estudiante, Código de programa, Correo, Estado, Fecha de creación y Fecha de actualización. `identification` y `updatedAt` se agregan como campos nuevos del detalle (no existen en lista ni CSV). Fechas con `formatDate` (es-ES).                                                                                                                                                                                                                     |

Límites: no se añade resaltado de elección activa ni columna extra (no está en los requisitos de la tarea; no se inventan). No se modifica `DataTable` (prop `rowClassName` ya existe, `data-table.tsx:80`), ni `normalize.ts`, ni `formatters.ts`.

---

## 2. Archivos

### Nuevos

| Archivo                                                 | Responsabilidad                                                                                                                                                                                                                                       |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/electors/hooks/useElector.ts`              | Fetch-on-mount de un votante por `id`: `useState`/`useEffect` + guarda `active`, `normalizeError` (descarta `causedByCancel`), estados `elector/isLoading/error` y `reload` (incrementa `reloadKey`). Réplica exacta de `useCandidate.ts`.            |
| `src/modules/electors/components/ElectorDetailView.tsx` | Contenedor del módulo: recibe `electorId`, usa `useElector`, resuelve loading/error y renderiza `ElectorDetailCard` + sección "Historial de elecciones" (`ElectorElections`). Hub único de estados + helper local `electorDetailErrorMessage(error)`. |
| `src/modules/electors/components/ElectorDetailCard.tsx` | Tarjeta con los 9 campos mediante `<dl>`/`<dt>`/`<dd>` semánticos + `Badge` de estado (Activo/Inactivo). Códigos/números con `tabular-nums`; valor vacío → "—". Props: `elector: ElectorDetail`.                                                      |
| `src/modules/electors/components/ElectorElections.tsx`  | Historial: composición de `DataTable` (sin filtros, `hidePagination`), 4 columnas ("Elección" con `Link` a `electionShow`, "Estado", "Elegibilidad", "Participación"). Props: `elections: ElectorElection[]`.                                         |
| `src/pages/management/ElectorShowPage.tsx`              | Página de composición: `useParams`, `usePage('Votante')`, un único `h1` ("Votante") y `<ElectorDetailView key={id} electorId={id} />`. Réplica de `CandidateShowPage.tsx`.                                                                            |

### Modificados

| Archivo                                             | Cambio                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/electors/types/elector.types.ts`       | Añadir `ElectorElection { id; name; status: string; isEligible: boolean; hasVoted: boolean }` y `ElectorDetail extends Elector { identification: string; updatedAt: Date; elections: ElectorElection[] }`. El estado se hereda de `Elector` (`status`); no se añade `isActive` al dominio.                                                            |
| `src/modules/electors/types/elector.dto.ts`         | Añadir `ElectorElectionDTO { id; name; status: string; isEligible: boolean; hasVoted: boolean }` (fechas string) y `ElectorDetailDTO extends ElectorDTO { identification: string; isActive: boolean; updatedAt: string; elections: ElectorElectionDTO[] }`.                                                                                           |
| `src/modules/electors/types/index.ts`               | Re-exportar `ElectorDetail`, `ElectorElection`, `ElectorDetailDTO`, `ElectorElectionDTO`.                                                                                                                                                                                                                                                             |
| `src/modules/electors/mappers/elector.mapper.ts`    | `toDetailDomain(dto: ElectorDetailDTO): ElectorDetail`: `{ ...toDomain(dto), status: dto.isActive ? 'ACTIVE' : 'INACTIVE', identification: dto.identification, updatedAt: new Date(dto.updatedAt), elections: dto.elections.map(...) }` (elections campo a campo). Compatible con `Elector` (el resto de campos vía `toDomain`).                      |
| `src/modules/electors/services/elector.service.ts`  | `getElector(id: string): Promise<ElectorDetail>` → `apiClient.get<ElectorDetailPayload>(\`${API_ENDPOINTS.electors.root}/${id}\`)`; helper local `type ElectorDetailPayload = ElectorDetailDTO \| { data?: ElectorDetailDTO }`+`toDetailDto`(patrón`candidate.service.ts:63-79`) → `electorMapper.toDetailDomain`. No cambian el resto de funciones.  |
| `src/modules/electors/components/ElectorsTable.tsx` | En `RowActions` habilitar el botón `Eye` (`:36-45`): quitar `disabled` y el sufijo "(tarea futura)" del `Tooltip`; `useNavigate` + `routeTo(ROUTES.protected.management.electorShow, { id: elector.id })` (mismo patrón que `CandidatesTable.tsx:43-57`). Conserva `aria-label` "Ver detalle de {name}". "Editar" (`:48-57`) permanece deshabilitado. |
| `src/modules/electors/hooks/index.ts`               | Re-exportar `useElector`.                                                                                                                                                                                                                                                                                                                             |
| `src/modules/electors/services/index.ts`            | Re-exportar `getElector`.                                                                                                                                                                                                                                                                                                                             |
| `src/modules/electors/components/index.ts`          | Re-exportar `ElectorDetailView`, `ElectorDetailCard`, `ElectorElections`.                                                                                                                                                                                                                                                                             |
| `src/modules/electors/index.ts`                     | Re-exportar `useElector`, `getElector`, `ElectorDetailView`, `ElectorDetailCard`, `ElectorElections` y los tipos/DTOS nuevos.                                                                                                                                                                                                                         |
| `src/shared/config/constants.ts`                    | Añadir `ROUTES.protected.management.electorShow: '/management/electors/:id'`. Sin nuevas claves en `ERROR_MESSAGES` ni en `API_ENDPOINTS`.                                                                                                                                                                                                            |
| `src/routes/index.tsx`                              | Import lazy de `ElectorShowPage` y registrar en el bloque management: `{ path: 'electors/:id', element: <LazilyLoaded component={ElectorShowPage} /> }`. React Router v7 prioriza `electors/import` (estática) y `electors` por especificidad; sin conflictos.                                                                                        |

Sin cambios en `formatters.ts`, `data-table.tsx`, `routes.ts`, `DashboardPage` ni `ManagementSidebar` (`isRouteActive` ya deja activo "Votantes" en el detalle).

---

## 3. Flujo de datos y mapeo de errores

```
ElectorShowPage (useParams → electorId)
  └── ElectorDetailView (useElector(id))
        ├── elector.service.getElector(id) → GET /api/v1/electors/{id}
        │     → objeto plano ElectorDetailDTO (bare) → toDetailDomain
        │     → ElectorDetail { votante, identification, updatedAt, status
        │                     (derivado de isActive), elections:
        │                     [{ id, name, status, isEligible, hasVoted }] }
        ├── loading → skeleton (tarjeta + filas de tabla)
        ├── error   → Alert variant="error" + botón "Reintentar" (reload); mensaje según mapeo
        └── success → ElectorDetailCard + ElectorElections
```

Mapeo de error del detalle (helper local en `ElectorDetailView`, precedencia):

1. `error.code` con mapeo conocido si existiera (constante local vacía por ahora, como `ELECTOR_STATUS_ERROR_MESSAGES`).
2. `status === 400` → `ERROR_MESSAGES.electorInvalidIdFormat` ("Formato de identificador inválido.").
3. `status === 403` → `ERROR_MESSAGES.electorRequiresAdmin` ("Debes tener rol de administrador para realizar esta acción.").
4. `status === 404` → `ERROR_MESSAGES.electorNotFound` ("El votante no fue encontrado.").
5. Resto (red/timeout) → `error.message` (`normalize`); 401 lo resuelve el interceptor (redirect).
6. Si el detalle falla no se renderiza el historial (dato embebido en la misma respuesta).

Mapeo de estado de elección → badge (constante local `ELECTION_STATUS_META` en `ElectorElections`, misma que `CandidateElections.tsx:10-19`):

- `ACTIVE` → `Badge variant="accent" dot` → "Activa".
- `CREATED` → `Badge variant="info"` → "Borrador".
- `PENDING` → `Badge variant="warning"` → "Pendiente".
- `CLOSED` → `Badge variant="neutral"` → "Finalizada".
- `PUBLISHED` → `Badge variant="success"` → "Publicada".
- desconocido → `Badge variant="neutral"` con el valor crudo.

---

## 4. UI / UX

- **Página:** `usePage('Votante')`, `h1` "Votante". Secciones con `h2`: "Información del votante" y "Historial de elecciones" (sin saltos de nivel).
- **Tarjeta (`ElectorDetailCard`):**
  - `<section aria-labelledby>` + `<dl>` con pares `dt`/`dd`.
  - Campos: Nombres, Apellidos, Número de identificación (`numeric`), Código de estudiante (`numeric`), Código de programa (`numeric`), Correo, Estado (`Badge` success "Activo" / neutral "Inactivo" según `status`), Fecha de creación (`formatDate`), Fecha de actualización (`formatDate`).
  - Grid de 1 columna en móvil, 2 en `sm` (`sm:grid-cols-2`); etiquetas `text-neutral-600`, valores `text-neutral-900` con `tabular-nums` en códigos/números. Valor vacío → "—" (mismo patrón `DetailField` de `CandidateDetailCard.tsx:12-26`).
- **Historial (`ElectorElections`):**
  - `DataTable<ElectorElection>` con `columns = [Elección, Estado, Elegibilidad, Participación]`, `hidePagination`, `itemLabel="elecciones"`, `rowKey=(e) => e.id`, `page={1}`, `pageSize={Math.max(elections.length, 1)}`, sin `filters`/`toolbarActions`.
  - Celda "Elección": `Link` a `routeTo(ROUTES.protected.management.electionShow, { id: election.id })` con nombre accesible y foco visible (`focus-visible:ring-primary-500 … ring-offset-2`), icono `ArrowUpRight` (mismo enlace que `CandidateElections.tsx:39-49`).
  - Celda "Estado": badge según mapeo §3.
  - Celda "Elegibilidad": `isEligible` → `Badge variant="success" icon={<Check …/>}` "Elegible" / `Badge variant="neutral" icon={<X …/>}` "No elegible".
  - Celda "Participación": `!isEligible` → `Badge variant="neutral"` "No aplica"; si `isEligible`, `hasVoted` → `Badge variant="success" icon={<Check/>}` "Ha votado" / `Badge variant="neutral"` "No ha votado".
  - `empty`: `EmptyState` "El votante no participa en ninguna elección" con descripción clara.
- Sin resaltado de fila activa ni columnas adicionales (no son requisitos de esta tarea).

---

## 5. Estados de la interfaz

| Estado | Comportamiento                                                                                                                                                                     |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Carga  | Tarjeta con `Skeleton`/`SkeletonText` (`role="status"` + texto sr-only "Cargando votante…"); `DataTable` con filas skeleton nativas (`isLoading`).                                 |
| Error  | Detalle fallido → `Alert variant="error"` con el mensaje mapeado (400/403/404) y botón "Reintentar" (`reload`). `DataTable.error` NO se usa para el caso embebido (un solo fetch). |
| Vacío  | Votante sin elecciones → `EmptyState` dentro del `DataTable`: título + descripción claros.                                                                                         |
| Éxito  | Tarjeta con los 9 campos + historial con estado/elegibilidad/participación por elección.                                                                                           |

---

## 6. Accesibilidad y responsive

- Un solo `h1`, niveles sin saltos; `<main>` lo provee `ManagementLayout`; foco al `<main>` y título vía `usePage` al navegar.
- Información en `<dl>` semántico; `section` con `aria-labelledby`.
- Enlaces de elección con `Link` nativo (operable con teclado), nombre accesible y foco visible (foco `ring-primary-500`, WCAG 2.4.11).
- Estados comunicados con texto + color + icono (nunca color solo, §4.5).
- Carga con `role="status"`; errores con `role="alert"` (lo provee `Alert`); `EmptyState` ya usa `role="status"`.
- Responsive: tarjeta 1 col (móvil) / 2 col (`sm`); `DataTable` ya alterna tabla en `sm` con tarjetas `dl` en móvil (§12.1); targets táctiles ≥ 44 px (enlaces de fila heredan el alto de fila del `DataTable`).
- Verificar el checklist de 10 puntos de DESIGN_SYSTEM §20.15 con `npm run lint` (incluye `eslint-plugin-jsx-a11y`).

---

## 7. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

- Navegar desde la lista: botón `Eye` "Ver detalle" habilitado para `ADMINISTRATOR` y `AUDITOR` → `/management/electors/:id`.
- Sidebar: con la vista de detalle abierta, "Votantes" permanece activo (`aria-current="page"`).
- Detalle con datos: 9 campos correctos (incluye `identification`, `createdAt` y `updatedAt` formateados en es-ES); estado `ACTIVE` → "Activo", `INACTIVE` → "Inactivo" (derivado de `isActive`).
- Historial: nombre y estado por elección; clic en la elección → `/management/elections/:id` (usando `election.id`).
- Elegibilidad: `isEligible=true` → "Elegible" (success, Check); `false` → "No elegible" (neutral, X).
- Participación: no elegible → "No aplica"; elegible + `hasVoted=true` → "Ha votado"; elegible + `hasVoted=false` → "No ha votado". Ningún caso revela contenido del voto.
- Estados de elección: ACTIVE → "Activa" (accent + dot), CREATED → "Borrador", PENDING → "Pendiente", CLOSED → "Finalizada", PUBLISHED → "Publicada"; desconocido → crudo neutral.
- Carga: skeleton en tarjeta y filas; sin flicker.
- Vacío: votante sin elecciones → `EmptyState` claro.
- Errores: 400 → "Formato de identificador inválido."; 403 → "…rol de administrador…"; 404 → "El votante no fue encontrado."; 401 → redirect (interceptor); red/timeout → mensaje `normalize` + "Reintentar" recarga.
- Teclado: Tab llega a todos los enlaces de elección con foco visible; Enter/Space navega.
- Responsive: tarjeta 1 col en móvil; tabla ↔ tarjetas `dl` en móvil; sin desbordes.
- Regresión: el botón "Editar" permanece deshabilitado; importación, activar/desactivar y filtros de la lista intactos.
