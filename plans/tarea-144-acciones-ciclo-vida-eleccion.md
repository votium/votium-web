# Tarea 144 — Acciones del ciclo de vida de la elección

> Scope: conectar los botones de ciclo de vida de la vista de detalle
> (`ElectionDetailActions`, hoy `aria-disabled` + tooltip) con los endpoints
> `start`/`close`/`publish`/`cancel`, añadir diálogo de confirmación explícito,
> feedback de éxito/error y actualización reactiva del badge y del historial.
> La lista (Tarea 139) **no se modifica** (decisión confirmada §1).

---

## 1. Decisiones confirmadas

| Tema                  | Decisión                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alcance en la lista   | **Solo en el detalle.** `ElectionsTable.tsx` es una grilla de tarjetas donde toda la tarjeta es un `<Link>` al detalle y **no contiene placeholders** de ciclo de vida (los del plan 139 §7 no se implementaron). La lista queda intacta; las acciones viven en `ElectionDetailActions`.                                                                                                                                                  |
| Contrato de respuesta | Los cuatro `POST` **devuelven la elección con los campos escalares actualizados** (mismo shape que el ejemplo de §2): solo cambia `currentStatus`; **no** incluye `candidacies`, `statusHistory` ni `registeredVoters`. Se inyecta en el estado local con fusión parcial (`applyElection`: escalares nuevos + colecciones del estado previo) y, en paralelo, un **refetch silencioso** (`refresh()`) actualiza el historial sin skeleton. |
| Máquina de estados    | Se reutiliza `ELECTION_LIFECYCLE_ACTIONS` (start: `CREATED`; close: `ACTIVE`; publish: `CLOSED`; cancel: `PENDING`/`CREATED`). Sin transiciones inversas, sin eliminación, `PENDING → CREATED` automático (sin UI).                                                                                                                                                                                                                       |
| RBAC                  | `ADMINISTRATOR` ejecuta acciones según estado actual; `AUDITOR` solo lectura (sin botones de gestión). Ya implementado; se conserva.                                                                                                                                                                                                                                                                                                      |
| Confirmación          | `ConfirmDialog` reutilizable por acción; **Cancelar elección con `destructive`**, los otros tres con variante primaria.                                                                                                                                                                                                                                                                                                                   |
| Errores               | Nueva clave `ERROR_MESSAGES.electionInvalidState` (409) + reutilización de `electionInvalidIdFormat`/`electionRequiresAdmin`/`electionNotFound`; feedback vía toast (patrón `ElectorStatusConfirmDialog`).                                                                                                                                                                                                                                |
| a11y                  | `ConfirmDialog` pasa a usar `role="alertdialog"` (nueva prop `role` en `Modal`); foco atrapado, Esc y restauración de foco ya provistos por `useFocusTrap`.                                                                                                                                                                                                                                                                               |

---

## 2. Contrato backend

Cuatro endpoints, sin body:

| Acción   | Método y ruta                         | Transición                     |
| -------- | ------------------------------------- | ------------------------------ |
| Iniciar  | `POST /api/v1/elections/{id}/start`   | `CREATED → ACTIVE`             |
| Cerrar   | `POST /api/v1/elections/{id}/close`   | `ACTIVE → CLOSED`              |
| Publicar | `POST /api/v1/elections/{id}/publish` | `CLOSED → PUBLISHED`           |
| Cancelar | `POST /api/v1/elections/{id}/cancel`  | `PENDING`/`CREATED → CANCELED` |

- **Éxito (200)**: objeto plano con los campos escalares de la elección; al
  aplicar una transición **solo cambia `currentStatus`** (al estado destino).
  **No** incluye `candidacies`, `statusHistory` ni `registeredVoters`:

  ```jsonc
  {
    "id": "uuid",
    "name": "Student Council Election",
    "description": "Annual election for the student council.",
    "startDate": "2026-08-29",
    "startTime": "15:00:00",
    "endDate": "2026-08-30",
    "endTime": "15:00:00",
    "currentStatus": "CREATED", // clave que cambia a la transición aplicada
    "blankVoteEnabled": true,
    "createdAt": "2026-08-29T15:00:00.000Z",
  }
  ```

  Implicación: la respuesta **no puede sustituir** el `ElectionDetail` local
  (borraría candidaturas e historial) → fusión parcial + refetch silencioso (§3, §4).

- **Errores**: `400` id con formato inválido / datos inválidos · `401`
  (interceptor → redirect) · `403` rol insuficiente · `404` elección
  inexistente · `409` la elección ya no está en el estado requerido.
- Los endpoints **no** se añaden a `API_ENDPOINTS`: se sigue el patrón de
  `candidates`/`electors` (`${API_ENDPOINTS.elections.root}/{id}/{acción}`).
- El shape de la respuesta está confirmado por backend (§10 solo deja el código
  de conflicto como punto a verificar).

---

## 3. Archivos

### Nuevo — módulo `src/modules/elections/`

| Archivo                                         | Responsabilidad                                                                                                                                                                                                                                                                                                                                                                                        |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `components/ElectionLifecycleConfirmDialog.tsx` | Réplica de `ElectorStatusConfirmDialog`: props `election`, `action` (clave de `ElectionLifecycleAction`), `open`, `onOpenChange`, `onSuccess(election: ElectionDetail)`, `onConflict()`. Ejecuta la mutación con `useAsyncAction` + el servicio correspondiente, renderiza `ConfirmDialog` con los textos de `ELECTION_LIFECYCLE_CONFIRMATIONS` y un helper local `lifecycleErrorMessage(error)` (§6). |

### Modificados — módulo `src/modules/elections/`

| Archivo                                | Cambio                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `services/election.service.ts`         | Nuevos `startElection(id)`, `closeElection(id)`, `publishElection(id)`, `cancelElection(id)`: `apiClient.post` a la ruta de §2 con respuesta `ElectionDetailDTO` (campos escalares; `candidacies`/`statusHistory`/`registeredVoters` ausentes) → `electionMapper.toDetailDomain` → `Promise<ElectionDetail>` (las colecciones quedan `[]`/`0`; las preserva el hook). Puede delegar en un privado `transitionElection(id, path)`. Sin cambios en `types/` ni en `mappers/`.                                                                                                                                                                                                                                                                       |
| `services/index.ts`                    | Re-exportar las cuatro funciones.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `src/modules/elections/index.ts`       | Re-exportar las cuatro funciones (paridad con `createElection`/`updateElection`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `election.constants.ts`                | 1) Nuevo `ELECTION_LIFECYCLE_CONFIRMATIONS: Record<ElectionLifecycleAction['key'], { title; description; confirmLabel; loadingText; successMessage; destructive }>` con los textos de §5.<br>2) **Eliminar** `ELECTION_STATUS_ACTION_TOOLTIP` (queda sin uso).<br>3) Actualizar el comentario de `ELECTION_LIFECYCLE_ACTIONS` (ya no se renderizan deshabilitados).<br>4) Conservar `ELECTION_RESULTS_TOOLTIP` y `ELECTION_ELECTORAL_ROLL_TOOLTIP` (siguen diferidos).                                                                                                                                                                                                                                                                            |
| `hooks/useElectionDetail.ts`           | 1) Extraer el fetch del `useEffect` a un callback reutilizable (patrón: función que obtiene `getElectionDetail`, aplica `normalizeError` y descarta `causedByCancel`).<br>2) Nuevo `applyElection(updated: ElectionDetail)`: **fusión parcial** — toma del `updated` solo los campos escalares (name, description, dates/times, blankVoteEnabled, currentStatus, createdAt) y **conserva** `candidacies`, `statusHistory` y `registeredVoters` del estado previo; limpia `error`.<br>3) Nuevo `refresh()`: reejecuta el fetch **sin** alternar `isLoading` (refetch silencioso: mantiene los datos en pantalla y actualiza `statusHistory` con la transición recién aplicada). `reload()` permanece igual (con skeleton) para errores/conflictos. |
| `components/ElectionDetailView.tsx`    | Pasar a `ElectionDetailActions` los callbacks `onTransitionSuccess` (ejecuta `applyElection(updated)` y en seguida `refresh()`) y `onTransitionConflict = reload`. Sin más cambios (el resto de estados/secciones ya está resuelto).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `components/ElectionDetailActions.tsx` | 1) Nuevas props `onTransitionSuccess`/`onTransitionConflict`.<br>2) Estado local `pendingAction: ElectionLifecycleAction['key'] \| null`.<br>3) Los botones de ciclo de vida dejan de ser placeholder: quitar `aria-disabled`, `className` de deshabilitado, `Tooltip` y `onClick` vacío → `onClick={() => setPendingAction(key)}` (conservando `aria-label`, variante, ícono y el filtro actual por rol/estado).<br>4) Montar `ElectionLifecycleConfirmDialog` solo con `pendingAction != null` (`key={pendingAction}`), desmontándolo al cerrar.<br>5) "Ver resultados" y "Ver padrón de votantes" permanecen `aria-disabled` + tooltip.                                                                                                        |

### Modificados — compartidos

| Archivo                                       | Cambio                                                                                                                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/config/constants.ts`              | `ERROR_MESSAGES.electionInvalidState = 'La elección ya no se encuentra en el estado requerido para esta acción.'` (409), junto a las claves `election*` existentes.                   |
| `src/shared/components/ui/modal.tsx`          | Nueva prop `role?: 'dialog' \| 'alertdialog'` (default `'dialog'`) aplicada al elemento `<dialog>`; el resto de comportamiento (aria-modal, focus trap, Esc, backdrop) queda intacto. |
| `src/shared/components/ui/confirm-dialog.tsx` | Pasar `role="alertdialog"` al `Modal`. Afecta a todos los `ConfirmDialog` existentes (mejora consistente de a11y).                                                                    |

**Sin cambios**: `ElectionsTable.tsx`, `ElectionCard`, `data-table.tsx`,
`useElections`, `ElectionWizard`, `mappers`/`types`, `API_ENDPOINTS`, `ROUTES`,
`src/routes/index.tsx`, `modules/dashboard`.

---

## 4. Flujo de datos

```
ElectionShowPage
  └── ElectionDetailView  (useElectionDetail → election, reload, applyElection, refresh)
        └── ElectionDetailActions  (pendingAction)
              └── ElectionLifecycleConfirmDialog
                    ├── useAsyncAction (guard de duplicados) → electionService.<acción>(id)
                    │     → POST /api/v1/elections/{id}/{start|close|publish|cancel}
                    │     → ElectionDetailDTO (solo escalares; cambia currentStatus)
                    │     → toDetailDomain → ElectionDetail
                    ├── Éxito: cierra el diálogo → notify.success(texto §5)
                    │     → onTransitionSuccess(updated):
                    │         1) applyElection → badge de estado al instante
                    │            (candidaturas/historial/padrón se conservan)
                    │         2) refresh() → refetch silencioso de GET /{id}
                    │            → historial de estados actualizado, sin skeleton
                    └── Error: cierra el diálogo → notify.error(mensaje §6)
                          → si 409/404: onTransitionConflict() → reload()
                          (resincroniza con skeleton: el estado real cambió)
```

La lista no participa: al navegar de vuelta, `useElections` vuelve a hacer fetch
al montar.

---

## 5. Contenido de los diálogos (copy propuesto)

| Acción   | Título            | Descripción (consecuencias + irreversibilidad)                                                                                               | Confirmar         | Carga       | Toast de éxito     | `destructive` |
| -------- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- | ----------- | ------------------ | ------------- |
| Iniciar  | Iniciar elección  | Iniciar la elección abrirá el periodo de votación para los electores y esta acción no se puede deshacer.                                     | Iniciar elección  | Iniciando…  | Elección iniciada  | No            |
| Cerrar   | Cerrar elección   | Cerrar la elección finaliza el periodo de votación: los electores ya no podrán emitir su voto y esta acción no se puede deshacer.            | Cerrar elección   | Cerrando…   | Elección cerrada   | No            |
| Publicar | Publicar elección | Publicar la elección hace oficiales y visibles los resultados. Esta acción no se puede deshacer.                                             | Publicar elección | Publicando… | Elección publicada | No            |
| Cancelar | Cancelar elección | La elección quedará en estado Cancelada: no podrá iniciarse ni editarse y sus resultados no se publicarán. Esta acción no se puede deshacer. | Cancelar elección | Cancelando… | Elección cancelada | **Sí**        |

`cancelLabel` = "Cancelar" en los cuatro diálogos.

---

## 6. Manejo de errores

Helper local en `ElectionLifecycleConfirmDialog` (precedente:
`statusActionErrorMessage` de `ElectorStatusConfirmDialog`), sin claves nuevas
más allá de §3:

| Status                  | Mensaje                                                                                   |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| `400`                   | `ERROR_MESSAGES.electionInvalidIdFormat`                                                  |
| `403`                   | `ERROR_MESSAGES.electionRequiresAdmin`                                                    |
| `404`                   | `ERROR_MESSAGES.electionNotFound` + `reload()` (la elección ya no existe)                 |
| `409`                   | `ERROR_MESSAGES.electionInvalidState` + `reload()` (el estado real cambió; re-sincroniza) |
| otros (red/timeout/500) | `error.message` (`normalizeError`); `401` lo resuelve el interceptor                      |

Feedback siempre vía `notify.error(...)` tras cerrar el diálogo (patrón del
código existente); nunca mostrar solo color.

---

## 7. Estados de carga y duplicados

- `ConfirmDialog` con `isLoading`/`loadingText`: spinner + texto en el botón de
  confirmar, botón "Cancelar" deshabilitado y cierre por Esc/backdrop bloqueado
  mientras procesa (comportamiento ya provisto por `ConfirmDialog` + `Modal`).
- `useAsyncAction` aporta el guard `loadingRef`: un segundo `run()` durante la
  petición no genera un POST duplicado.
- Los botones del padre quedan bajo el overlay del modal mientras está abierto.
  Tras el éxito: `applyElection` refleja el nuevo `currentStatus` en el badge
  **sin skeleton** y `refresh()` actualiza el historial en segundo plano (la
  respuesta de la transición no lo incluye); en error de conflicto, `reload()`
  sí muestra el skeleton (la vista está desactualizada).

---

## 8. Accesibilidad y responsive

- `ConfirmDialog` → `role="alertdialog"` + `aria-modal="true"` + `aria-labelledby`
  (título) y `aria-describedby` (descripción): ya resuelto en `Modal`.
- Foco: atrapado por `useFocusTrap` y **restaurado** al botón que abrió el
  diálogo (cleanup de `useFocusTrap`); el título recibe foco inicial.
- Cierre con Esc y backdrop, bloqueados durante la carga.
- Cada botón conserva `aria-label` descriptivo (`Iniciar {nombre}`…); los
  diferidos ("Ver resultados", "Ver padrón") siguen `aria-disabled` (enfocables)
  para que su `Tooltip` se anuncie por foco (DESIGN_SYSTEM §16.5).
- Sin color como único indicador: el diálogo de cancelación combina ícono
  `AlertTriangle`, texto explícito y etiqueta del botón.
- Responsive: el `Modal` ya es `w-[calc(100%_-_2rem)] max-w-full` con footer
  apilado (`flex-col-reverse`) bajo `sm`; sin cambios nuevos.
- Checklist §20.15 de `docs/DESIGN_SYSTEM.md` antes de cerrar; `npm run lint`
  incluye `eslint-plugin-jsx-a11y`.

---

## 9. Verificación

`npm run format` → `npm run lint` → `npm run build`.

Matriz manual (ADMIN salvo indicación):

1. Detalle en `CREATED` → "Iniciar" → diálogo con texto §5 → confirmar →
   spinner → toast "Elección iniciada" → badge "Activa" **al instante, sin
   skeleton**, y la entrada "Activa" aparece en el historial cuando el refetch
   silencioso termina (sin recarga de página; candidaturas y padrón intactos).
2. Ídem "Cerrar" en `ACTIVE` (badge "Cerrada") y "Publicar" en `CLOSED`
   (badge "Publicada"); verificar que tras cada acción el `statusHistory` suma
   la transición (llega vía `refresh()`, no vía la respuesta del POST).
3. "Cancelar" en `PENDING` y en `CREATED`: diálogo con variante `destructive`
   (ícono de alerta + botón rojo); resultado → badge "Cancelada" + historial;
   candidaturas y `registeredVoters` conservan sus valores.
4. Tras la transición, los botones se re-renderizan según el nuevo estado (p. ej.
   tras Iniciar solo queda "Cerrar"); no aparecen acciones inversas ni de
   eliminación en ningún estado.
5. `AUDITOR`: detalle sin bloque de gestión (solo "Ver resultados" deshabilitado
   cuando aplica); lista sin botones de gestión.
6. Doble clic rápido en "Confirmar" → un solo POST; Esc/cierre durante la carga
   no cierra el diálogo.
7. Errores: `409` → toast con "La elección ya no se encuentra en el estado
   requerido…" + vista resincronizada; `403` → mensaje de rol; `404` → elección
   no encontrada + resincronizado; `400` → formato de identificador; `401` →
   redirect; sin red → mensaje `normalize` en el toast.
8. Teclado: Tab reacha los botones de acción, el diálogo atrapa el foco, Enter
   confirma, Esc cancela y el foco vuelve al botón de origen.
9. Responsive ~375px / tablet / escritorio: diálogo legible, botones del detalle
   sin desbordes, targets ≥ 44 px en las acciones principales.
10. Regresiones: lista de elecciones (tarjetas → detalle), wizard
    creación/edición, y diálogos de otros módulos (candidatos/votantes/usuarios)
    siguen funcionando con el nuevo `role="alertdialog"`.

---

## 10. Riesgos y supuestos

1. **Historial en la transición**: la respuesta del POST no incluye
   `statusHistory` (§2), por lo que la entrada recién aplicada llega con el
   `refresh()` posterior a `GET /api/v1/elections/{id}`. Si ese GET tarda, el
   badge ya muestra el nuevo estado y el historial se completa enseguida
   (dato stale momentáneo, aceptable).
2. **Código de conflicto**: se asume `409` para "estado inválido". Si el backend
   responde `400`/`412`, solo se ajusta el helper de mensajes (§6).
3. **Copy**: los textos de §5 son propuesta; quedan centralizados en
   `election.constants.ts` para un ajuste de producto sin tocar componentes.
4. **Errores de transición**: los mensajes exactos de 400/409 del backend no
   están documentados; si traen `code` de negocio, se amplía el mapa local del
   diálogo (patrón `ELECTION_STATUS_ERROR_MESSAGES`).
