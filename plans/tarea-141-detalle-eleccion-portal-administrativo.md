# Tarea 141 — Detalle de elección del portal administrativo

> Vista de detalle en `/management/elections/:id` (ruta ya registrada → `ElectionShowPage`,
> hoy placeholder) con información completa, acciones por rol/estado, candidaturas
> navegables, historial de estados en línea de tiempo y estados de carga/error/vacío.
> Réplica del patrón de detalle de candidato/votante (Tareas 135/137):
> `useEffect` + estado + `normalizeError`, `Alert` con "Reintentar", `Skeleton`,
> `EmptyState`, `Badge`. Sin librerías nuevas.

---

## 1. Decisiones confirmadas

| Tema                      | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Contrato de detalle       | `GET /api/v1/elections/{id}` responde **objeto plano** (sin envelope). Se amplía `ElectionDetailDTO` con `statusHistory?: [{ status: string; timestamp: string }]` y `registeredVoters?: number` (campos hoy declarados en Tarea 140 §2.2 pero no tipados). `candidacies` y `candidate.{id,firstName,lastName}` ya están tipados. Defensivo: `statusHistory` ausente → `[]`; `registeredVoters` ausente → `0`.                                                                                                      |
| Dominio nuevo             | Nuevo `ElectionDetail` (dominio de lectura) + `electionMapper.toDetailDomain` + `getElectionDetail(id)`. **No se toca** `ElectionDraft`/`toDraft`/`getElection` (los consume el wizard). Precedente: `toDomain` vs `toDetailDomain` en candidatos.                                                                                                                                                                                                                                                                  |
| Estados en el historial   | El `status` de cada entrada se conserva como `string` crudo y se etiqueta con un helper local (`electionStatusBadgeMeta(status)` con fallback `neutral` + valor crudo). **No** se usa `toStatusKey` (normalizaría claves desconocidas a `PENDING`). Precedente: `electionStatusMeta` en `ElectorElections.tsx:21`.                                                                                                                                                                                                  |
| Orden del historial       | Ascendente (más antiguo → más reciente): el mapper ordena por `timestamp`; el último ítem es el estado actual y se resalta con texto "Estado actual" (nunca solo color).                                                                                                                                                                                                                                                                                                                                            |
| Línea de tiempo           | **Nuevo componente compartido** `src/shared/components/ui/timeline.tsx` (justificado por `DESIGN_SYSTEM §22`: patrón reutilizable). `<ol>`/`<li>` semánticos con conector vertical, marcador por ítem y slots `title`/`timestamp`/`description`/`current`. Sin librerías externas.                                                                                                                                                                                                                                  |
| Acciones de ciclo de vida | **Endpoints inexistentes** (Tarea 139 §1): `Iniciar`, `Cerrar`, `Publicar` y `Cancelar` se renderizan como botones `aria-disabled="true"` (sin `disabled` nativo) + `onClick` anulado + clases `cursor-not-allowed opacity-60` + `Tooltip` "Funcionalidad de cambio de estado disponible en una versión futura". Precedentes: Tarea 139 §7, `SidebarNav.tsx:48-54`, `DESIGN_SYSTEM §16.5`. **No se crea `ConfirmDialog`** en esta tarea; el punto de enganche (abrir confirmación → mutación) queda documentado §3. |
| Resultados                | Sin ruta ni endpoint en gestión: botón "Ver resultados" `aria-disabled` + `Tooltip` "Consulta de resultados disponible en una versión futura". Visible en `CLOSED`/`PUBLISHED` para **ADMINISTRATOR y AUDITOR** (consistente con la Tarea 139; es una consulta, no una gestión).                                                                                                                                                                                                                                    |
| Padrón de votantes        | Requisito diferido: botón "Ver padrón de votantes" `aria-disabled` + `Tooltip` "Consulta del padrón de votantes de la elección disponible en una versión futura". Sin filtro por elección ni llamadas HTTP.                                                                                                                                                                                                                                                                                                         |
| RBAC                      | `useAuth()` en `ElectionDetailActions`: bloque de gestión (`Editar` + ciclo de vida + padrón) **solo `ADMINISTRATOR`**; `AUDITOR` queda en lectura estricta (sin esos controles). Sin `AuthGuard` adicional en la ruta: `ManagementLayout` ya gatea `ADMINISTRATOR \| AUDITOR` (`ManagementLayout.tsx:28-31`).                                                                                                                                                                                                      |
| Editar                    | **Funcional**: en `PENDING`/`CREATED` navega a `electionEdit` (habilitado desde la Tarea 139; `isEditableStatus = PENDING \| CREATED`).                                                                                                                                                                                                                                                                                                                                                                             |
| Candidaturas              | Grid `<ul>` de tarjetas enlazadas (imagen, `positionNumber`, nombre completo) → `candidateShow`. Precedente: lista de cards de `ElectionCandidaciesStep.tsx:236`; las imágenes no encajan en `DataTable` y el dato viene embebido (sin paginación). Clic en la tarjeta → `/management/candidates/:id` vía `routeTo`.                                                                                                                                                                                                |
| Fecha/hora                | Nuevo `formatDateTime(date: Date)` en `src/shared/utils/formatters.ts` (Intl `es-ES`, fecha + `HH:mm`; lo preveía la Tarea 139 y no existe). Inicio/Fin y timestamps se construyen con `${date}T${time}` **sin `Z`** para hora local (precedente Tarea 139 §5).                                                                                                                                                                                                                                                     |
| Errores                   | 400 → nueva clave `ERROR_MESSAGES.electionInvalidIdFormat` ("Formato de identificador inválido."); 403 → `electionRequiresAdmin`; 404 → `electionNotFound`; 401 → interceptor; resto → `error.message` (`normalize`).                                                                                                                                                                                                                                                                                               |
| Ruta y sidebar            | Sin cambios en `src/routes/index.tsx` ni en `ROUTES` (`electionShow` ya existe). "Elecciones" permanece activa en el sidebar por prefijo (`isRouteActive`, `exact: false`).                                                                                                                                                                                                                                                                                                                                         |

Límites: no se modifican `ElectionWizard`, `useElection`, `getElection`, `ElectionsTable`, `DataTable`, `normalize.ts` ni `modules/dashboard`.

---

## 2. Archivos

### Nuevos — módulo `src/modules/elections/`

| Archivo                                                                | Responsabilidad                                                                                                                                                                                                               |
| ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hooks/useElectionDetail.ts`                                           | Fetch-on-mount del detalle por `id`: `useState`/`useEffect` + guarda `active`, `normalizeError` descartando `causedByCancel`, estados `election/isLoading/error` y `reload`. Réplica de `useElection.ts`/`useCandidate.ts`.   |
| `components/ElectionDetailView.tsx`                                    | Contenedor: recibe `electionId`, usa `useElectionDetail`, resuelve loading/error/éxito y compone acciones + tarjeta + candidaturas + historial. Hub único de estados + helper local `electionDetailErrorMessage(error)`.      |
| `components/ElectionDetailActions.tsx`                                 | Fila de acciones por rol/estado (§4). Recibe `election: ElectionDetail`; usa `useAuth`, `useNavigate`, `routeTo`, `Tooltip`, `Button`, lucide (`Pencil`, `Play`, `Square`, `Megaphone`, `XCircle`, `BarChart3`, `UserCheck`). |
| `components/ElectionDetailCard.tsx`                                    | Tarjeta "Información de la elección" con `<dl>`/`<dt>`/`<dd>` (7 campos) + `Badge` de estado. Patrón `DetailField` de `CandidateDetailCard.tsx:8-26`.                                                                         |
| `components/ElectionCandidacies.tsx`                                   | Sección "Candidaturas": `<ul>` responsive de tarjetas enlazadas (imagen o placeholder, `positionNumber`, nombre) → `candidateShow`; `EmptyState` si no hay candidaturas.                                                      |
| `components/ElectionStatusHistory.tsx`                                 | Sección "Historial de estados": compone el `Timeline` shared, un ítem por entrada (Badge + `formatDateTime`), resaltado del último con "Estado actual"; `EmptyState` si está vacío.                                           |
| `src/pages/management/ElectionShowPage.tsx` _(reemplazar placeholder)_ | Composición: `useParams`, `usePage('Elección')`, un único `h1` "Elección" y `<ElectionDetailView key={id} electionId={id} />`. Réplica de `CandidateShowPage.tsx`.                                                            |

### Nuevos — compartidos

| Archivo                                 | Responsabilidad                                                                                                                                                                                                                                                                                          |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/timeline.tsx` | `Timeline` (`<ol>` con conector) y `TimelineItem` (`<li>` con marcador): props `title: ReactNode`, `timestamp?: ReactNode`, `description?: ReactNode`, `current?: boolean`, `className?`. `current` → marcador relleno + etiqueta textual. Marcador decorativo `aria-hidden`; estructura legible por SR. |

### Modificados

| Archivo                                                                                                              | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/elections/types/election.dto.ts`                                                                        | `StatusHistoryEntryDTO { status: string; timestamp: string }`; en `ElectionDetailDTO` añadir `statusHistory?: StatusHistoryEntryDTO[]` y `registeredVoters?: number` (y comentar que ya no pertenecen solo al Paso 3).                                                                                                                                                                                                                                                          |
| `src/modules/elections/types/election.types.ts`                                                                      | `ElectionStatusHistoryEntry { status: string; timestamp: Date }`, `ElectionDetailCandidacy { id; positionNumber; imageUrl: string \| null; candidate: { id; firstName; lastName } }` y `ElectionDetail { id; name; description; currentStatus: ElectionStatusKey; startDate; startTime; endDate; endTime: string; blankVoteEnabled: boolean; registeredVoters: number; createdAt: Date; candidacies: ElectionDetailCandidacy[]; statusHistory: ElectionStatusHistoryEntry[] }`. |
| `src/modules/elections/types/index.ts`                                                                               | Re-exportar los tipos nuevos.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `src/modules/elections/mappers/election.mapper.ts`                                                                   | `toDetailDomain(dto): ElectionDetail` (reusa `toStatusKey` para `currentStatus`, copia fechas/horas crudas, `registeredVoters ?? 0`, `toDetailCandidacies` campo a campo con nombres del candidato, `toStatusHistory` con `new Date(timestamp)` y **sort ascendente**). `toDraft` intacto.                                                                                                                                                                                      |
| `src/modules/elections/services/election.service.ts`                                                                 | `getElectionDetail(id): Promise<ElectionDetail>` → `apiClient.get<ElectionDetailDTO>(\`${API_ENDPOINTS.elections.root}/${id}\`)`+`toDetailDomain`. `getElection` intacto.                                                                                                                                                                                                                                                                                                       |
| `src/modules/elections/election.constants.ts`                                                                        | `ELECTION_STATUS_ACTION_TOOLTIP`, `ELECTION_RESULTS_TOOLTIP`, `ELECTION_ELECTORAL_ROLL_TOOLTIP` (textos §1); helper `electionStatusBadgeMeta(status: string): ElectionStatusBadgeMeta` (fallback `neutral` con el valor crudo); `ELECTION_LIFECYCLE_ACTIONS` (clave, label, icono, estados visibles) para render declarativo de los botones.                                                                                                                                    |
| `src/modules/elections/hooks/index.ts`, `services/index.ts`, `components/index.ts`, `src/modules/elections/index.ts` | Re-exportar `useElectionDetail`, `getElectionDetail`, `ElectionDetailView`, `ElectionDetailCard`, `ElectionDetailActions`, `ElectionCandidacies`, `ElectionStatusHistory` y los tipos nuevos.                                                                                                                                                                                                                                                                                   |
| `src/shared/components/ui/index.ts`                                                                                  | Exportar `Timeline`, `TimelineItem` y sus tipos (mismo patrón que el resto de `ui/`).                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/shared/utils/formatters.ts`                                                                                     | `formatDateTime(date: Date): string` (`Intl.DateTimeFormat('es-ES')` fecha + hora `HH:mm`).                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/shared/config/constants.ts`                                                                                     | `ERROR_MESSAGES.electionInvalidIdFormat = 'Formato de identificador inválido.'` (paridad con `candidate*`/`elector*`).                                                                                                                                                                                                                                                                                                                                                          |

Sin cambios en `src/routes/index.tsx`, `ROUTES`, `API_ENDPOINTS`, `data-table.tsx`, `useElection.ts`, `election.service.getElection` ni `ElectionWizard`.

---

## 3. Flujo de datos, errores y enganches futuros

```
ElectionShowPage (useParams → electionId)
  └── ElectionDetailView (useElectionDetail(id))
        ├── election.service.getElectionDetail(id) → GET /api/v1/elections/{id}
        │     → objeto plano ElectionDetailDTO → toDetailDomain
        │     → ElectionDetail { datos, candidacies[], statusHistory[] }
        ├── loading → skeleton (tarjeta + tarjetas de candidaturas + timeline)
        ├── error   → Alert variant="error" + botón "Reintentar" (reload)
        └── success → ElectionDetailActions + ElectionDetailCard
                      + ElectionCandidacies + ElectionStatusHistory
```

Mapeo de error (helper local en `ElectionDetailView`, precedencia):

1. `error.code` con mapa local (hoy vacío, como `ELECTOR_DETAIL_ERROR_MESSAGES`).
2. `status === 400` → `ERROR_MESSAGES.electionInvalidIdFormat`.
3. `status === 403` → `ERROR_MESSAGES.electionRequiresAdmin`.
4. `status === 404` → `ERROR_MESSAGES.electionNotFound`.
5. Resto (red/timeout) → `error.message` (`normalize`); 401 lo resuelve el interceptor.
6. Si el detalle falla no se renderiza ninguna sección (datos embebidos en la misma respuesta).

**Enganche futuro (no se implementa ahora):** cuando existan los endpoints de transición,
`ElectionDetailActions` sustituirá el `onClick` anulado por `openConfirm(action)` →
`ConfirmDialog` (patrón `ElectorStatusConfirmDialog`) → `electionService.<action>(id)` →
`reload()` + `notify.success`. Mismo destino para "Ver resultados" y "Ver padrón".

---

## 4. UI / UX

- **Página:** `usePage('Elección')`, un único `h1` "Elección"; secciones con `h2` sin saltos: "Información de la elección", "Candidaturas" y "Historial de estados". La fila de acciones va bajo el `h1` con `aria-label="Acciones de la elección"` (sin `h2`).
- **Acciones (`ElectionDetailActions`):** fila `flex flex-wrap gap-2` bajo el `h1`, `aria-label="Acciones de la elección"`.

| Acción                               | Rol             | Estados               | Control                                                                                            |
| ------------------------------------ | --------------- | --------------------- | -------------------------------------------------------------------------------------------------- |
| Editar (`Pencil`)                    | ADMIN           | `PENDING`, `CREATED`  | Habilitado → `navigate(routeTo(electionEdit, { id }))`. No se renderiza fuera de esos estados/rol. |
| Iniciar (`Play`)                     | ADMIN           | `CREATED`             | `aria-disabled` + tooltip estado.                                                                  |
| Cerrar (`Square`)                    | ADMIN           | `ACTIVE`              | idem.                                                                                              |
| Publicar (`Megaphone`)               | ADMIN           | `CLOSED`              | idem.                                                                                              |
| Cancelar (`XCircle`)                 | ADMIN           | `PENDING`, `CREATED`  | idem.                                                                                              |
| Ver resultados (`BarChart3`)         | ADMIN + AUDITOR | `CLOSED`, `PUBLISHED` | `aria-disabled` + tooltip resultados.                                                              |
| Ver padrón de votantes (`UserCheck`) | ADMIN           | cualquiera            | `aria-disabled` + tooltip padrón.                                                                  |

Cada botón lleva `aria-label` descriptivo ("Editar {nombre}", "Iniciar {nombre}"…).
Los deshabilitados **no** usan `disabled` nativo (conserva la enfocabilidad para que el
`Tooltip` se anuncie por foco).

- **Tarjeta (`ElectionDetailCard`):** `<section aria-labelledby>` + `<dl>` con 7 campos:
  Nombre, Descripción (vacía → "—"), Estado (`Badge` de `ELECTION_STATUS_BADGE_META`, `dot` en `ACTIVE`),
  Voto en blanco ("Sí"/"No"), Inicio (`formatDateTime`), Fin (`formatDateTime`),
  Total de votantes registrados (`registeredVoters`, `tabular-nums`). Grid 1 col / 2 col en `sm`.
- **Candidaturas (`ElectionCandidacies`):** `<ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">`;
  cada `<li>` contiene un `Link` a `routeTo(candidateShow, { id: candidacy.candidate.id })`
  con `img` (`imageUrl`, `alt=""` decorativa + nombre visible) o placeholder neutro cuando
  `imageUrl` es `null`, `Badge`/texto con `positionNumber` ("Posición 1") y
  `${firstName} ${lastName}`. Foco visible `focus-visible:ring-primary-500`.
  Vacío → `EmptyState` "La elección no tiene candidaturas registradas".
- **Historial (`ElectionStatusHistory`):** `<ol>` vía `Timeline shared; por ítem:
`Badge` (`electionStatusBadgeMeta(status)`) + `formatDateTime(timestamp)`; el último
ítem lleva el marcador relleno y la etiqueta textual "Estado actual".
Vacío → `EmptyState` "Sin registros de cambios de estado".

---

## 5. Estados de la interfaz

| Estado | Comportamiento                                                                                                                                     |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Carga  | `role="status"` + sr-only "Cargando elección…"; skeleton de tarjeta, 6 tarjetas de candidaturas y 3 filas de timeline (`Skeleton`/`SkeletonText`). |
| Error  | `Alert variant="error"` con el mensaje mapeado (400/403/404) + `Button` "Reintentar" (`reload`).                                                   |
| Vacío  | Sin candidaturas → `EmptyState` en la sección; `statusHistory` vacío → `EmptyState` en su sección (la tarjeta sigue mostrándose).                  |
| Éxito  | Acciones según rol/estado + tarjeta + candidaturas + historial.                                                                                    |

---

## 6. Accesibilidad y responsive

- Un solo `h1`, niveles sin saltos; `<main>` lo provee `ManagementLayout`; foco/título vía `usePage`.
- Información en `<dl>`; candidaturas en `<ul>`; historial en `<ol>` (semántica de lista, `DESIGN_SYSTEM §20.4`).
- Enlaces nativos (`Link`) operables con teclado, nombre accesible y foco visible (WCAG 2.4.11).
- Botones deshabilitados enfocables (`aria-disabled`) → tooltip accesible por foco y motivo anunciado (`aria-describedby`); nunca color como único indicador (§4.5).
- Carga con `role="status"`; error con `role="alert"` (lo provee `Alert`); `EmptyState` ya usa `role="status"`.
- Responsive: tarjeta 1/2 col; candidaturas 1/2/3 col; timeline con marcador y texto en una columna (sin desbordes a ~375px); targets ≥ 44 px.
- Checklist §20.15 antes de cerrar; `npm run lint` incluye `eslint-plugin-jsx-a11y`.

---

## 7. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual:

1. Desde la lista, clic en la tarjeta de una elección → `/management/elections/:id` con detalle real (sin placeholder); sidebar "Elecciones" activa.
2. ADMIN: fila de acciones con Editar/Iniciar/Cerrar/Publicar/Cancelar según estado; `Editar` navega al wizard con datos precargados en `PENDING`/`CREATED`.
3. AUDITOR: sin bloque de gestión; solo "Ver resultados" (deshabilitado) cuando el estado es `CLOSED`/`PUBLISHED`.
4. Botones de ciclo de vida/padrón/resultados: `aria-disabled`, enfocables, tooltip correcto por foco y ratón, sin navegación ni HTTP.
5. Tarjeta: 7 campos correctos; fechas en es-ES con hora local (sin desfase `Z`); "Sí/No" del voto en blanco; `registeredVoters` numérico.
6. Candidaturas: posición, imagen (y placeholder si `imageUrl` es `null`), nombre completo; clic → `/management/candidates/:id`; sin candidaturas → `EmptyState`.
7. Historial: cada transición con badge + fecha/hora; orden ascendente; último ítem marcado "Estado actual"; estado desconocido → badge neutral con la clave cruda; vacío → `EmptyState`.
8. Errores: 400 → "Formato de identificador inválido."; 403 → "…rol de administrador…"; 404 → "La elección no fue encontrada."; 401 → redirect (interceptor); red/timeout → mensaje `normalize` + "Reintentar".
9. Teclado: Tab llega a acciones, enlaces de candidaturas y timeline con foco visible; Enter navega.
10. Responsive ~375px / tablet / escritorio: sin desbordes; retención de regresiones en lista, wizard (creación/edición) y detalles de candidato/votante.
