# Tarea 135 — Detalle del candidato con sus elecciones

> Vista de detalle del candidato en el portal de gestión (`/management/candidates/:id`)
> con su tarjeta de información (incluye el bloque de acompañante) y el historial de
> elecciones en las que participa, resaltando la elección activa. Reutiliza el patrón
> de módulo existente (`useEffect` + estado + `normalizeError`), `DataTable`, `Badge`,
> `Skeleton`, `EmptyState` y `Alert`. No introduce librerías nuevas (TanStack Query no
> está instalado; se mantiene el patrón de fetch-on-mount de `useCandidates`).

---

## 1. Decisiones confirmadas

| Tema                     | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrato de detalle      | `GET /api/v1/candidates/{id}` responde un **objeto plano** (sin envelope `{ data }`): los campos de `CandidateDTO` + `elections: [{ id, name, status }]` + `isCurrentlyActive: boolean`. El parseo defensivo existente (`CandidateDTO \| { data: ... }`) admite el bare object actual y mantiene compatibilidad con envoltura futura. Cada item de elección **incluye `id`** y la navegación usa ese `id`. `companion*` pueden venir **`null`** → se normalizan a `''` en el mapper (dominio conserva `string` y el formulario de edición no se rompe). |
| Estados de elección      | Solo se distingue `ACTIVE` para el resaltado. El resto se etiqueta con un mapa de estados conocidos (CREATED → Borrador, PENDING → Pendiente, ACTIVE → Activa, CLOSED → Finalizada, PUBLISHED → Publicada) y, para valores desconocidos, se muestra el valor crudo con `Badge` neutral. No se inventan estados (DESIGN_SYSTEM §15.1).                                                                                                                                                                                                                   |
| Sección acompañante      | Se muestra en una segunda sección de la tarjeta de detalle (5 campos planos de la Tarea 162).                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Navegación a la elección | Cada elección enlaza a `ROUTES.protected.management.electionShow` (`/management/elections/:id`), ruta ya registrada (hoy `ElectionShowPage` placeholder).                                                                                                                                                                                                                                                                                                                                                                                               |
| Acceso                   | Visible para `ADMINISTRATOR` y `AUDITOR` (el botón "Ver detalle" de la tabla ya se renderiza para ambos roles). Sin `AuthGuard` adicional: `ManagementLayout` ya protege admin\|auditor.                                                                                                                                                                                                                                                                                                                                                                |
| Detalle en la tabla      | Habilitar el botón "Ver detalle" (`CandidatesTable.tsx:40-48`) y navegar a `candidateShow` con el `id` de la fila.                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Resaltado del activo     | Fila/tarjeta con clase de resaltado + `Badge` variante `accent` con dot y texto "Activa" (color nunca único indicador, DESIGN_SYSTEM §4.5). El resaltado **por ítem** se decide con `status === 'ACTIVE'`; `isCurrentlyActive` (booleano del detalle) se usa como indicador informativo en la tarjeta cuando es `true` y como refuerzo de consistencia. Requiere prop aditiva `rowClassName` en `DataTable` (mismo patrón que `hidePagination`, `data-table.tsx:74-78`).                                                                                |
| Ruta con parámetros      | Helper compartido `routeTo(route, params)` en `src/shared/utils/routes.ts` (sustituye `:id`). Se usa en el detalle (→ elección) y en la tabla de candidatos (→ detalle); justificado por 2 consumidores.                                                                                                                                                                                                                                                                                                                                                |

---

## 2. Archivos

### Nuevos

| Archivo                                                     | Responsabilidad                                                                                                                                                                                                                                                               |
| ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/hooks/useCandidate.ts`              | Fetch-on-mount de un candidato por `id`: `useState`/`useEffect` + guarda `active`, `normalizeError`, estados `candidate/isLoading/error` y `reload`. Patterno idéntico a `useCandidates.ts`.                                                                                  |
| `src/modules/candidates/components/CandidateDetailView.tsx` | Contenedor del módulo: recibe `candidateId`, usa `useCandidate`, resuelve loading/error y renderiza `CandidateDetailCard` + sección "Historial de elecciones" (`CandidateElections`). Hub único de estados para la página.                                                    |
| `src/modules/candidates/components/CandidateDetailCard.tsx` | Tarjeta con la información del candidato (secciones Candidato y Acompañante) mediante `<dl>`/`<dt>`/`<dd>` semánticos + `Badge` de estado Activo/Inactivo; acompañante vacío → "—"; indicador informativo si `isCurrentlyActive`. Props: `candidate: CandidateDetail`.        |
| `src/modules/candidates/components/CandidateElections.tsx`  | Historial de elecciones: composición de `DataTable` (sin filtros, `hidePagination`), 2 columnas ("Elección" con `Link` a `electionShow` usando `election.id`, "Estado" con `Badge`), resaltado de la fila activa vía `rowClassName`. Props: `elections: CandidateElection[]`. |
| `src/pages/management/CandidateShowPage.tsx`                | Página de composición: `useParams`, `usePage('Candidato')`, un único `h1` ("Candidato") y `<CandidateDetailView candidateId={id} />`.                                                                                                                                         |

### Modificados

| Archivo                                                                                                                | Cambio                                                                                                                                                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/candidates/types/candidate.types.ts`                                                                      | Añadir `CandidateElection { id: string; name: string; status: string }` (`ElectionState = string`), `CandidateDetail extends Candidate { elections: CandidateElection[]; isCurrentlyActive: boolean }`. Exportar desde `types/index.ts`.                                                                                                                                                                            |
| `src/modules/candidates/types/candidate.dto.ts`                                                                        | Añadir `CandidateElectionDTO { id; name; status }` (campos `string`) y `CandidateDetailDTO extends CandidateDTO { elections: CandidateElectionDTO[]; isCurrentlyActive: boolean }`; `companion*` de detalle tipados `string \| null`. Exportar desde `types/index.ts`.                                                                                                                                              |
| `src/modules/candidates/mappers/candidate.mapper.ts`                                                                   | `toDetailDomain(dto): CandidateDetail`: reusa `toDomain`, copia `elections` campo a campo y conserva `isCurrentlyActive`. `toDomain` normaliza `companion*` `null` → `''` (robustez para el detalle y precarga de edición; dominio sigue `string`).                                                                                                                                                                 |
| `src/modules/candidates/services/candidate.service.ts`                                                                 | `getCandidate(id): Promise<CandidateDetail>` → `apiClient.get(\`${API_ENDPOINTS.candidates.root}/${id}\`)`. Extracción defensiva `CandidateDetailDTO \| { data?: CandidateDetailDTO }`(patrón`toDto`, `candidate.service.ts:58-63`) — hoy responde objeto plano, la envoltura queda como compatibilidad — y `candidateMapper.toDetailDomain`. No cambian `getCandidates`/`create`/`update`/`activate`/`deactivate`. |
| `src/modules/candidates/hooks/index.ts`, `services/index.ts`, `components/index.ts`, `src/modules/candidates/index.ts` | Re-exportar `useCandidate`, `getCandidate` y los componentes nuevos.                                                                                                                                                                                                                                                                                                                                                |
| `src/modules/candidates/components/CandidatesTable.tsx`                                                                | `RowActions` deja el botón "Ver detalle" en estado habilitado (conserva `Tooltip` y `aria-label`): `useNavigate` + `routeTo(ROUTES.protected.management.candidateShow, { id: candidate.id })`. Sin otros cambios.                                                                                                                                                                                                   |
| `src/shared/components/ui/data-table.tsx`                                                                              | Prop aditiva `rowClassName?: (row: TData) => string \| undefined`, aplicada al `<tr>` (línea ~407) y al `<li>` móvil (línea ~472). Compatible hacia atrás si se omite (como `hidePagination`).                                                                                                                                                                                                                      |
| `src/shared/utils/routes.ts`                                                                                           | `routeTo(route: string, params: Record<string, string>): string` (replace de `:clave`; no rompe rutas sin parámetros).                                                                                                                                                                                                                                                                                              |
| `src/routes/index.tsx`                                                                                                 | Registrar ruta hija en el bloque management: `{ path: 'candidates/:id', element: <LazilyLoaded component={CandidateShowPage} /> }` (lazy import). React Router v7 prioriza `candidates/:id` sobre `candidates` por especificidad; sin conflicto.                                                                                                                                                                    |

Sin cambios en `constants.ts` (ruta `candidateShow` y `ERROR_MESSAGES` de candidato ya existen) ni en `useCandidates.ts`.

---

## 3. Flujo de datos y mapeo de errores

```
CandidateShowPage (useParams → candidateId)
  └── CandidateDetailView (useCandidate(id))
        ├── candidate.service.getCandidate(id) → GET /api/v1/candidates/{id}
        │     → objeto plano CandidateDetailDTO (bare) → toDetailDomain
        │     → CandidateDetail { candidato, elections: [{id,name,status}], isCurrentlyActive }
        ├── loading → skeleton (tarjeta + filas de tabla)
        ├── error   → Alert variant="error" + botón "Reintentar" (reload); mensaje según mapeo
        └── success → CandidateDetailCard + CandidateElections
```

Mapeo de error del detalle (helper local en `CandidateDetailView`, precedencia):

1. `error.code` con mapeo conocido si existiera.
2. `status === 400` → `ERROR_MESSAGES.candidateInvalidIdFormat`.
3. `status === 403` → `ERROR_MESSAGES.candidateRequiresAdmin`.
4. `status === 404` → `ERROR_MESSAGES.candidateNotFound`.
5. resto (red/timeout) → `error.message` (`normalize`); 401 lo resuelve el interceptor.
6. Si el detalle falla no se renderiza la sección de elecciones (dato embebido en la misma respuesta).

Mapeo de estado de elección → badge (en `CandidateElections`):

- `ACTIVE` → `Badge variant="accent" dot` con texto **"Activa"** + fila resaltada.
- `CREATED` → `Badge variant="info"` → "Borrador".
- `PENDING` → `Badge variant="warning"` → "Pendiente".
- `CLOSED` → `Badge variant="neutral"` → "Finalizada".
- `PUBLISHED` → `Badge variant="success"` → "Publicada".
- desconocido → `Badge variant="neutral"` con el valor crudo. Siempre texto + color (nunca color solo).

---

## 4. UI / UX

- **Página:** `usePage('Candidato')`, `h1` "Candidato", secciones con `h2`: "Información del candidato" y "Historial de elecciones" (sin saltos de nivel).
- **Tarjeta (`CandidateDetailCard`):**
  - `<section aria-labelledby>` por bloque; la información en `<dl>` con pares `dt`/`dd`.
  - Bloque 1 "Candidato": Nombres, Apellidos, Código de estudiante, Código de programa, Número de identificación, Estado (`Badge` success "Activo" / neutral "Inactivo").
  - Bloque 2 "Acompañante": los 5 campos planos (`companionFirstName`…`companionIdentification`); valor vacío o `null` (normalizado) renderiza "—".
  - Si `isCurrentlyActive === true`, indicador informativo en la tarjeta (p. ej. `Badge variant="accent"` con dot "En una elección activa"); corroborado por el historial.
  - Grid de 1 columna en móvil, 2 en `sm` (`sm:grid-cols-2`), etiquetas en `text-neutral-600`, valores `text-neutral-900` con `tabular-nums` en códigos/números.
- **Historial (`CandidateElections`):**
  - `DataTable` con `columns = [Elección, Estado]`, `hidePagination`, `itemLabel="elecciones"`, sin `filters`/`toolbarActions`.
  - Celda "Elección": `Link` a `routeTo(electionShow, { id: election.id })` con nombre accesible, classes de foco visibles (`focus-visible:ring-primary-500 … ring-offset-2`).
  - Celda "Estado": badge según mapeo §3.
  - `rowClassName`: si `status === 'ACTIVE'` → clase de resaltado (`bg-accent-50/50` aprox.; respetar contraste y `hover`).
  - `empty`: `EmptyState` "El candidato no participa en elecciones".
- **Resaltado del activo:** color + dot + texto "Activa" en el badge (los 3 canales, §4.5). Fila resaltada solo como refuerzo visual.

---

## 5. Estados de la interfaz

| Estado | Comportamiento                                                                                                                                                                             |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Carga  | Tarjeta con `Skeleton`/`SkeletonText` (`role="status"` + texto sr-only "Cargando candidato…"); `DataTable` muestra filas skeleton nativas (`isLoading`).                                   |
| Error  | Detalle fallido → `Alert variant="error"` con el mensaje mapeado (incluye 400/403/404) y botón "Reintentar" (`reload`). `DataTable.error` NO se usa para el caso embebido (un solo fetch). |
| Vacío  | Candidato sin elecciones → `EmptyState` dentro de la tabla: título + descripción clara.                                                                                                    |
| Éxito  | Tarjeta + historial; elección `ACTIVE` resaltada; badge informativo de participación activa cuando aplique.                                                                                |

---

## 6. Accesibilidad y responsive

- Un solo `h1`, niveles sin saltos; `<main>` lo provee `ManagementLayout`; foco al `<main>` y título vía `usePage` al navegar.
- Información en `<dl>` semántico (tarea explícita); `section` con `aria-labelledby`.
- Enlaces de navegación con `Link` (nativos, operables con teclado), nombre accesible y foco visible (WCAG 2.4.11).
- Estados comunicados con texto + icono + color (nunca color solo).
- Esquema de carga con `role="status"`; errores con `role="alert"` (lo provee `Alert`).
- Responsive: tarjeta 1 col (móvil) / 2 col (`sm`); `DataTable` ya alterna tabla en `sm` con tarjetas `dl` en móvil (patrón 12.1); targets táctiles ≥ 44 px en enlaces y botones.
- Verificar checkpoint de 10 puntos de DESIGN_SYSTEM §20.15 con `npm run lint`.

---

## 7. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

- Navegar desde la lista: botón "Ver detalle" habilitado para ADMINISTRATOR y AUDITOR → `/management/candidates/:id`.
- Detalle con datos: 6 campos + estado del candidato + bloque de acompañante (con "—" cuando no existe) correctos.
- Indicador `isCurrentlyActive`: si `true` se muestra el badge "En una elección activa" en la tarjeta y hay una elección `ACTIVE` resaltada en el historial; si `false`, sin badge.
- Historial: nombre y estado por elección; clic en el nombre de una elección → `/management/elections/:id` (usando `election.id`).
- Resaltado: la elección `ACTIVE` aparece con badge accent + dot + "Activa" y fila resaltada; el resto con su estado y color correspondiente.
- Carga: skeleton en tarjeta y filas; sin flicker en navegación.
- Vacío: candidato sin elecciones → EmptyState claro.
- Errores: 400 → "Formato de identificador inválido."; 403 → "Debes tener rol de administrador…"; 404 → "El candidato no fue encontrado."; 401 → redirect (interceptor); red/timeout → mensaje `normalize` + "Reintentar" recarga.
- Teclado: Tab llega a todos los enlaces de elección con foco visible; Enter/Space navega.
- Responsive: tarjeta 1 col en móvil; tabla ↔ tarjetas `dl` en móvil; sin desbordes.
- Sin regresiones en lista de candidatos (activar/desactivar, editar, filtros).
