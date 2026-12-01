# Task 258 — Ajustar mensajes y estados al finalizar elección (Admin)

## Summary

La finalización de una elección pasó a ser un proceso asíncrono: el backend
expone un nuevo estado `FINALIZING` mientras procesa el cierre. Hoy el frontend:

1. Confirma la finalización como si fuera inmediata
   (`notify.success('Elección finalizada correctamente')`).
2. No conoce `FINALIZING`, por lo que `electionMapper.toStatusKey` cae al
   fallback `PENDING` y la vista de detalle se queda mostrando **Pendiente**.
3. En el historial de estados, `FINALIZING` no tiene etiqueta ni badge y se
   renderiza crudo como texto neutro.

El objetivo es incorporar `FINALIZING` como estado de primera clase en el
módulo `elections` (tipo, mapper, labels, badge, filtro e historial) y cambiar el
feedback del wizard para informar que el proceso está en curso.

Alcance: **portal administrativo** (wizard de creación/finalización, listado,
detalle, historial y, por consistencia de tipos, resultados y detalle del
votante). No se modifica el backend ni el flujo de estados oficial más allá de
reconocer el estado transitorio.

---

## Affected Layers

| Capa / módulo | Archivo | Cambio |
| --- | --- | --- |
| Dominio (types) | `src/modules/elections/types/election.types.ts` | Añadir `'FINALIZING'` a `ElectionStatusKey`. |
| Mappers | `src/modules/elections/mappers/election.mapper.ts` | Reconocer `FINALIZING` para dejar de normalizarlo a `PENDING`. |
| Constantes de dominio | `src/modules/elections/election.constants.ts` | Label, badge, filtro y copy de confirmación/success. |
| UI wizard | `src/modules/elections/components/ElectionWizard.tsx` | Mensaje de feedback asíncrono. |
| UI resultados | `src/modules/elections/components/ElectionResultsInfoCard.tsx` | Label `FINALIZING` (exhaustividad del `Record`). |
| UI detalle votante | `src/modules/elections/components/ElectorElectionDetailHeader.tsx` | Descriptor `FINALIZING` (exhaustividad del `Record`). |
| Hook votante | `src/modules/elections/hooks/useElectorElectionsOverview.ts` | Snapshot inicial `FINALIZING` (exhaustividad del `Record`). |

No hay cambios en `pages/`, routing, servicios HTTP ni `shared/`.

### Por qué la vista "se queda en Pendiente" (causa raíz)

`electionMapper.toStatusKey()` solo acepta las claves de
`ELECTION_STATUS_KEYS`; cualquier valor desconocido retorna `'PENDING'`:

```ts
// election.mapper.ts
const ELECTION_STATUS_KEYS = ['PENDING','CREATED','ACTIVE','CLOSED','PUBLISHED','CANCELLED']
// ...
return ELECTION_STATUS_KEYS.includes(resolved)
  ? (resolved as ElectionStatusKey)
  : 'PENDING' // ← FINALIZING cae aquí
```

Por eso registrar `FINALIZING` en el tipo **y** en esa lista es la corrección
central del "estado principal".

---

## Required Changes

### 1. Dominio: nuevo estado

**`src/modules/elections/types/election.types.ts`**

```ts
export type ElectionStatusKey =
  | 'PENDING'
  | 'FINALIZING'
  | 'CREATED'
  | 'ACTIVE'
  | 'CLOSED'
  | 'PUBLISHED'
  | 'CANCELLED'
```

Colocarlo después de `PENDING` para reflejar el orden lógico
`PENDING → FINALIZING → CREATED`. Esto obliga al compilador a exigir las nuevas
entradas en todos los `Record<ElectionStatusKey, ...>` (pasos 3, 5, 6 y 7).

### 2. Mapper: preservar `FINALIZING`

**`src/modules/elections/mappers/election.mapper.ts`**

Añadir `'FINALIZING'` a `ELECTION_STATUS_KEYS`. No se requiere alias (el backend
envía la clave exacta). Con esto `toStatusKey` devuelve `FINALIZING` en:

- `toListItem` (listado administrativo),
- `toDraft` (wizard al reanudar),
- `toHistoryItem` / `toElectorUpcomingElection`,
- `toDetailDomain` (detalle e historial).

> No se toca `toStatusHistory`: conserva el `status` crudo y el badge se resuelve
> por lookup, así que con el paso 3 queda traducido.

### 3. Constantes: label, badge y copy

**`src/modules/elections/election.constants.ts`**

1. `ELECTION_STATUS_LABELS` → añadir:
   ```ts
   FINALIZING: 'Finalizando',
   ```
2. `ELECTION_STATUS_BADGE_META` → añadir:
   ```ts
   FINALIZING: { variant: 'info', label: 'Finalizando', dot: true },
   ```
   - `variant: 'info'` es el token semántico de estado informativo/procesando ya
     usado por `CREATED`; `dot: true` mantiene el patrón de estado "en curso"
     sin depender solo del color (requisito de `DESIGN_SYSTEM.md` §15.1).
   - Alternativa aceptable si producto prefiere destacarlo: `accent` + `dot`,
     pero se descarta para no competir con `ACTIVE`.
3. `ELECTION_STATUS_FILTER_OPTIONS` → añadir la opción del listado admin:
   ```ts
   { value: 'FINALIZING', label: 'Finalizando' },
   ```
4. `ELECTION_FINALIZE_CONFIRMATION` → alinear el copy con el proceso asíncrono:
   ```ts
   export const ELECTION_FINALIZE_CONFIRMATION = {
     title: 'Finalizar elección',
     description:
       'Al confirmar, la elección pasará a «Finalizando» mientras se procesa. Cuando termine, quedará en estado Creada y lista para iniciarse. Esta acción no se puede deshacer desde el wizard.',
     confirmLabel: 'Finalizar',
     loadingText: 'Finalizando…',
     successMessage:
       'Se está finalizando la elección, por favor espera unos minutos',
     destructive: false,
   } as const
   ```
   El nuevo `successMessage` centraliza el texto solicitado y evita strings
   sueltos en el componente.

5. `ELECTOR_ELECTION_ALL_STATUSES` → **no** añadir `FINALIZING`
   (decisión de alcance). El portal del votante construye su instantánea
   consultando cada estado; `FINALIZING` es transitorio y no aporta a las
   categorías `participations`/`available`/`finished`. Añadirlo provocaría una
   petición extra y ubicaría la elección en `unclassified` con un copy que no
   corresponde ("pendientes o canceladas"). Los `Record` que lo necesiten se
   completan en los pasos 6 y 7.

### 4. Wizard: feedback de proceso en curso

**`src/modules/elections/components/ElectionWizard.tsx`**

- En `runFinalize.onSuccess`, reemplazar:
  ```ts
  notify.success('Elección finalizada correctamente')
  ```
  por:
  ```ts
  notify.success(ELECTION_FINALIZE_CONFIRMATION.successMessage)
  ```
- Actualizar el comentario de la línea ~142:
  `// Finalización (Paso 4): POST /finalize dispara PENDING → FINALIZING → CREATED.`
- No cambiar la navegación: sigue yendo al detalle
  (`routeTo(ROUTES.protected.management.electionShow, { id })`), donde el GET
  `/{id}` ya devolverá `currentStatus: 'FINALIZING'` y el badge mostrará
  **Finalizando** gracias a los pasos 2 y 3.

### 5. Resultados: label exhaustivo

**`src/modules/elections/components/ElectionResultsInfoCard.tsx`**

Añadir al `Record` `RESULTS_STATUS_LABELS`:

```ts
FINALIZING: 'Finalizando',
```

Necesario para satisfacer el tipo y para que, si se llega a la vista de
resultados en ese estado, el label no sea `undefined`.

### 6. Detalle del votante: descriptor exhaustivo

**`src/modules/elections/components/ElectorElectionDetailHeader.tsx`**

Añadir al `Record` `STATUS_DESCRIPTORS`:

```ts
FINALIZING: 'Finalizando la elección',
```

### 7. Snapshot del votante: entrada exhaustiva

**`src/modules/elections/hooks/useElectorElectionsOverview.ts`**

Añadir en `createInitialSnapshots()`:

```ts
FINALIZING: emptyStatus('FINALIZING'),
```

No se incluye en `ELECTOR_ELECTION_ALL_STATUSES`, por lo que no se consulta; la
entrada solo mantiene completo el `Record<ElectionStatusKey, StatusSnapshot>`.

---

## Consistencia del "estado principal"

Con los cambios anteriores, el estado se muestra en español **Finalizando** en:

| Vista | Componente | Fuente |
| --- | --- | --- |
| Detalle admin | `ElectionDetailCard` | `ELECTION_STATUS_BADGE_META[currentStatus]` |
| Listado admin (tarjeta) | `ElectionsTable` (`ElectionCard`) | idem |
| Historial de estados | `ElectionStatusHistory` → `electionStatusBadgeMeta(entry.status)` | idem |
| Wizard (reanudar) | `ElectionWizard` (`ELECTION_STATUS_LABELS`) | label |
| Resultados admin/votante | `ElectionResultsInfoCard` | `RESULTS_STATUS_LABELS` |
| Detalle votante | `ElectorElectionDetailHeader` | badge + descriptor |

En estado `FINALIZING`, `ElectionDetailActions` no ofrece acciones de ciclo de
vida (`statuses` no lo incluye), no muestra "Editar" (`isEditable` solo
`PENDING`) ni "Ver resultados" (`PUBLISHED`). Comportamiento intencional: no se
debe operar sobre una elección en proceso.

---

## Out of Scope / Follow-up recomendado

- **Auto-refresco del detalle mientras `FINALIZING`**: la tarea no lo pide. Si
  producto quiere que el estado cambie a **Creada** sin recargar, se puede
  añadir un polling condicional en `useElectionDetail` (p. ej. `setInterval`
  mientras `currentStatus === 'FINALIZING'`, limpiando en unmount). No se incluye
  para evitar alcance especulativo.
- **Dashboard**: `modules/dashboard` mantiene su propio `ElectionStatusKey`
  (no incluye `FINALIZING` ni `CANCELLED`) y descarta estados desconocidos en
  `toStatusCounts`. Si el endpoint de dashboard empieza a devolver `FINALIZING`,
  habrá que tratarlo en una tarea aparte. No se modifica aquí.

---

## Testing Plan

El proyecto no tiene runner de tests automatizados (`package.json` sin script
`test`). La verificación es manual + tooling existente.

### Unit / lógica (verificación por tipos)

- `npm run build` (`tsc -b`) debe pasar: el compilador valida que todos los
  `Record<ElectionStatusKey, ...>` cubran `FINALIZING`.
- Caso lógico a revisar en `electionMapper.toStatusKey`:
  - `'FINALIZING'` → `'FINALIZING'` (antes → `'PENDING'`).
  - valor desconocido → `'PENDING'` (sin cambios).
- `electionStatusBadgeMeta('FINALIZING')` → `{ variant: 'info', label:
  'Finalizando', dot: true }`.

### Integration / UI (manual)

1. **Wizard → Finalizar**: confirmar el diálogo; verificar toast
   "Se está finalizando la elección, por favor espera unos minutos" y
   navegación al detalle.
2. **Detalle admin**: mientras el backend procesa, el badge principal muestra
   **Finalizando** (no **Pendiente**), con badge `info` + punto.
3. **Historial de estados**: aparece **Finalizando** en español con el mismo
   badge/color, no `FINALIZING` crudo ni badge neutro.
4. **Listado admin**: la tarjeta de la elección en proceso muestra
   **Finalizando**; el filtro "Estado" incluye y filtra por Finalizando.
5. **Transición final**: al terminar el proceso y recargar, el estado cambia a
   **Creada** y se habilita "Iniciar".
6. **Regresión de estados existentes**: Pendiente, Creada, Activa, Cerrada,
   Publicada y Cancelada conservan labels, colores y acciones.
7. **Wizard no editable**: abrir `/management/elections/:id/edit` de una
   elección `FINALIZING` y verificar el aviso
   "Esta elección está en estado Finalizando…".

### e2e scope

No existe framework e2e configurado. Cubrir manualmente el flujo completo
admin `crear → finalizar (FINALIZING) → creada → iniciar` como smoke test de la
tarea.

### Verificación obligatoria del repositorio

```bash
npm run format && npm run lint && npm run build
```

---

## Risks

1. **Contrato de `POST /elections/{id}/finalize`**: `transitionElection` asume
   que la respuesta es un `ElectionDetailDTO` completo. Si el backend devuelve
   `202 Accepted` sin body (proceso asíncrono), `toDetailDomain(undefined)`
   fallaría aunque la acción haya tenido éxito. **Verificar** la respuesta real
   antes de implementar; si no trae body, ajustar `finalizeElection` para no
   mapear el resultado y navegar/refrescar el detalle.
2. **Fallback silencioso a `PENDING`**: si por error se olvida añadir
   `FINALIZING` a `ELECTION_STATUS_KEYS` del mapper, el bug original persiste
   aunque el tipo compile. Este es el cambio crítico.
3. **Ventana de `PENDING` en el detalle**: si el backend responde `PENDING`
   justo antes de que el worker marque `FINALIZING`, el primer render podría
   mostrar Pendiente. Mitigación opcional (fuera de alcance): refresco/polling.
4. **Filtro `status=FINALIZING`**: añadir la opción al selector admin asume que
   el endpoint acepta ese valor. Verificar que `GET /elections?status=FINALIZING`
   responda 200; si no, retirar la opción del filtro (el label/badge/historial
   siguen siendo válidos).
5. **Exhaustividad del votante**: no añadir `FINALIZING` a
   `ELECTOR_ELECTION_ALL_STATUSES` evita peticiones innecesarias y un
   `unclassified` con copy incorrecto, pero deja el estado fuera de la
   instantánea del votante. Si producto requiere visibilidad para el votante,
   tratarlo como tarea separada (categoría/copy propios).
6. **Dashboard desacoplado**: al usar su propio tipo de estado, `FINALIZING`
   se descarta en los conteos del dashboard. Confirmar con backend si el
   endpoint de dashboard lo incluye; si sí, abrir seguimiento.

---

## Architectural Validation Checklist

- [x] Dirección de dependencias intacta: cambios solo en `modules/elections`
      (+ ningún import desde `shared/` hacia módulos).
- [x] Sin DTOs en dominio: el nuevo estado se expone como `ElectionStatusKey`
      y el mapeo DTO→dominio sigue en `election.mapper.ts`.
- [x] Sin Prisma/infraestructura: es frontend; los servicios HTTP no cambian.
- [x] Sin exponer entidades/DTOs a componentes: los componentes siguen
      consumiendo `ElectionDetail` / `ElectionListItem`.
- [x] Sin nuevas abstracciones ni dependencias.
- [x] Reutiliza el patrón existente de `Record<ElectionStatusKey, ...>` +
      `electionStatusBadgeMeta` para badges e historial.
- [x] Las vistas existentes se actualizan por tabla de estados; no se duplica
      lógica de traducción.
