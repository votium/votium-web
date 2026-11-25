# Plan — Bloquear el botón Volver y la navegación durante el proceso de voto

> Plan técnico. **Esta etapa no implementa código ni modifica archivos fuera de
> este plan.** Se basa en el código actual del repositorio.

---

## 0. Resumen ejecutivo

El botón «Volver» de la papeleta no vive en `BallotPage`, sino en
`ElectorLayout`. Hoy no conoce el estado `busy` del voto, por lo que permite
abandonar la página incluso mientras se está firmando o emitiendo el voto. La
única protección actual es un `beforeunload` dentro de `useVote`, y además tiene
un hueco temporal: entre el clic en «Confirmar y emitir voto» y el primer
`onStep('PREPARING')`, `busy` sigue siendo `false`.

La solución propuesta:

1. Exponer el estado del flujo a través de un store Zustand compartido entre
   `BallotPage` y `ElectorLayout`.
2. Cerrar el hueco asíncrono de `busy` con un estado síncrono `inProgress` en
   `useVote`.
3. Ocultar y deshabilitar el botón «Volver» (reservando su espacio) solo durante
   el procesamiento; al terminar con éxito o error, el botón reaparece y navega a
   «Mis elecciones».
4. Bloquear la navegación interna de React Router con `useBlocker` mientras
   `busy` sea verdadero, mostrando un modal informativo no descartable.
5. Mantener y reforzar el `beforeunload` para cierre/recarga de pestaña,
   documentando que el navegador no permite impedirlo de forma garantizada.

No se cambian endpoints, contratos, reglas de negocio ni el flujo criptográfico.

---

## 1. Diagnóstico del código actual

### 1.1. Dónde está el botón «Volver»

`src/shared/components/layouts/ElectorLayout.tsx`

- Detección de ruta de voto: `:28-30`.
- Handler actual: `:35-41`.
  ```ts
  function handleBack() {
    if (window.history.state?.idx > 0) {
      navigate(-1)
      return
    }
    navigate(ROUTES.protected.elector.history)
  }
  ```
- Render del botón: `:57-68` (es un `<button>` plano, no el `Button`
  compartido). No recibe props, no consulta `busy` y no bloquea navegación.

### 1.2. Máquina de estados del voto

`src/modules/voting/hooks/useVote.ts`

- `step`: `IDLE | PREPARING | SIGNING | WAITING | CASTING | DONE` (`:9`).
- `busy` se deriva solo de `step` (`:14-18`).
- `beforeunload` se registra mientras `busy` (`:21-29`).
- `vote()` llama a `runVote` (`:31-53`).

`src/modules/voting/lib/vote-flow.ts`

- `runVote` hace `await ballot()` e `importPublicKey()` **antes** del primer
  `onStep('PREPARING')` (`:37-42`).
- Luego `SIGNING` (`:58`), `WAITING` de 20–90 s (`:77-79`), `CASTING` con
  reintentos (`:82-102`) y `DONE` (`:108`).

**Hallazgo crítico:** entre el clic de confirmación y `PREPARING` hay una
ventana asíncrona en la que `busy` sigue en `false`. En esa ventana el botón
«Volver» sigue visible, habilitado, sin `beforeunload` registrado y sin bloqueo
de ruta. El requisito pide que la protección empiece exactamente al confirmar.

### 1.3. Render de la página

`src/pages/elector/BallotPage.tsx`

- `receipt` → `VoteSuccess` (`:103-105`).
- `busy && activeStep` → `VoteProcessing` (`:110-112`).
- Selección y diálogo de confirmación (`:197-227`).
- El diálogo cierra y lanza `vote(selected)` en `onConfirm` (`:221-224`).
- `VoteProcessing` muestra «No cierres esta ventana» (`VoteProcessing.tsx:39-41`),
  pero no impide la navegación.

### 1.4. Protección actual de cierre/recarga

`src/modules/voting/hooks/useVote.ts:21-29` registra `beforeunload` mientras
`busy`. Es correcto como aviso nativo, pero:

- No cubre el hueco asíncrono previo a `PREPARING`.
- No cubre navegación SPA (atrás del navegador, historial, enlaces).
- No puede impedir el cierre/recarga: el navegador solo muestra un diálogo
  genérico y el texto personalizado se ignora en navegadores modernos.

### 1.5. Navegación SPA sin guard

No existe `useBlocker`, `unstable_useBlocker`, `history.block` ni listener de
`popstate`. En la ruta de voto el `PageHeader` no se renderiza, por lo que el
único control de navegación visible es el botón «Volver» del layout. El atrás del
navegador y cualquier `navigate()` programático siguen libres.

### 1.6. Persistencia y recarga

`src/modules/voting/lib/vote-storage.ts` usa `sessionStorage`:

- Una **recarga** conserva la sesión: el flujo puede reanudarse con el mismo
  `nullifier`, mensaje cegado, firma y `castAfter`.
- Un **cierre de pestaña** destruye `sessionStorage`; si ocurre después de la
  firma, el estado `SIGNATURE_DELIVERED` sin sesión recuperable termina en
  «Tu papeleta ya fue emitida».
- El `candidateId` **no se persiste**. Si el votante recarga durante
  `WAITING`/`CASTING` y reanuda, la UI le pide elegir de nuevo y podría cambiar
  la selección antes del `cast`. Es un riesgo residual que el `beforeunload`
  mitiga, no elimina.

---

## 2. Decisiones tomadas con el usuario

| Decisión | Elección |
| --- | --- |
| Bloqueo durante el proceso | `useBlocker` + modal informativo no descartable hasta que termine. |
| Destino del botón al reaparecer | «Mis elecciones» (`ROUTES.protected.elector.history`). |
| Espacio del botón oculto | Reservarlo (invisible) para evitar salto visual. |

---

## 3. Comportamiento objetivo

| Fase | Botón Volver | Navegación SPA | `beforeunload` |
| --- | --- | --- | --- |
| Carga inicial | Visible | Permitida | No |
| Selección de candidatura | Visible y habilitado | Permitida | No |
| Diálogo de confirmación abierto | Visible (detrás del modal; el modal atrapa el foco) | Permitida (el modal se desmonta) | No |
| Justo tras confirmar (aún sin paso del flujo) | **Oculto + deshabilitado** | **Bloqueada** | **Sí** |
| `PREPARING` / `SIGNING` / `WAITING` / `CASTING` | **Oculto + deshabilitado** | **Bloqueada con modal** | **Sí** |
| Éxito (`receipt`) | Reaparece; navega a historial | Permitida | No |
| Error de emisión | Reaparece; navega a historial | Permitida | No |
| Estados terminales (`ALREADY_VOTED`, etc.) | Visible; conserva comportamiento actual | Permitida | No |

Regla clave: «procesando» = desde el clic de confirmación hasta que `runVote`
termina, con éxito o error. No se espera al primer `onStep`.

---

## 4. Diseño de la solución

### 4.1. Estado compartido layout ↔ página

Crear un store Zustand pequeño en el módulo de votación:

`src/modules/voting/stores/useVoteFlowStore.ts`

```ts
import { create } from 'zustand'

type VoteFlowPhase = 'idle' | 'processing' | 'finished'

interface VoteFlowState {
  phase: VoteFlowPhase
  setPhase: (phase: VoteFlowPhase) => void
  reset: () => void
}

export const useVoteFlowStore = create<VoteFlowState>((set) => ({
  phase: 'idle',
  setPhase: (phase) => set({ phase }),
  reset: () => set({ phase: 'idle' }),
}))
```

Motivos:

- Zustand ya es dependencia y se usa en `src/shared/stores/useAuthStore.ts`.
- `ElectorLayout` ya importa módulos (`@/modules/auth`), así que no introduce una
  dirección de dependencia nueva.
- Evita acoplar el layout a hooks internos de la página o a `Outlet context`.
- `phase` distingue tres casos necesarios: antes de confirmar, procesando y
  terminado. Un simple booleano `busy` no permite que el botón reaparezca con
  destino a historial tras el proceso.

Alternativa evaluada y descartada: mover el botón dentro de `BallotPage`. Se
descarta porque el botón es parte del layout y duplicarlo rompería la composición
actual.

### 4.2. Cerrar el hueco asíncrono en `useVote`

En `src/modules/voting/hooks/useVote.ts`:

- Añadir `const [inProgress, setInProgress] = useState(false)`.
- Añadir `const [attempted, setAttempted] = useState(false)`.
- `busy = inProgress || step === 'PREPARING' || 'SIGNING' || 'WAITING' || 'CASTING'`.
- En `vote()`:
  - `setAttempted(true)` y `setInProgress(true)` **antes** de `await runVote(...)`.
  - En `finally`, `setInProgress(false)`.
- Mantener `running` como guardia anti-duplicado.
- Mantener el `beforeunload` dependiente de `busy`; al incluir `inProgress`, se
  registra inmediatamente al confirmar.

`attempted` permite distinguir «nunca intentó votar» de «el intento terminó con
error» sin mirar mensajes de error.

### 4.3. Sincronizar fase en `BallotPage`

En `src/pages/elector/BallotPage.tsx`:

```ts
const { vote, step, busy, error, receipt, attempted } = useVote(electionId)

useLayoutEffect(() => {
  if (busy) setPhase('processing')
  else if (attempted) setPhase('finished')
  else setPhase('idle')
}, [busy, attempted, setPhase])

useLayoutEffect(() => reset, [reset]) // cleanup al desmontar
```

Se usa `useLayoutEffect` para que el layout oculte el botón antes del pintado y
se elimine la ventana de un frame.

Recomendación adicional: cambiar la condición de render de procesamiento a
`if (busy)` usando `activeStep ?? 'PREPARING'`, de modo que el clic en confirmar
muestre de inmediato la pantalla de procesamiento y no la selección con tarjetas
deshabilitadas durante el hueco asíncrono.

### 4.4. Ocultar y deshabilitar el botón en `ElectorLayout`

En `src/shared/components/layouts/ElectorLayout.tsx`:

```ts
const phase = useVoteFlowStore((s) => s.phase)
const processing = isVoteRoute && phase === 'processing'
const finished = isVoteRoute && phase === 'finished'

function handleBack() {
  if (finished) {
    navigate(ROUTES.protected.elector.history)
    return
  }
  if (window.history.state?.idx > 0) {
    navigate(-1)
    return
  }
  navigate(ROUTES.protected.elector.history)
}
```

Render del botón en rutas de voto:

- Mantener siempre el contenedor y el botón para reservar altura.
- Con `processing`: `disabled`, `tabIndex={-1}`, `aria-hidden="true"` y clase
  `invisible` (no `hidden`/`display:none`, para conservar el espacio).
- Con `phase === 'finished'`: visible, habilitado y con destino a historial.
- Con `phase === 'idle'`: comportamiento actual (`navigate(-1)` con fallback).

No se cambia la navegación de rutas que no son de voto.

### 4.5. Bloqueo de navegación SPA con `useBlocker`

En `BallotPage`, componente bajo el `createBrowserRouter` (React Router 7.18.3):

```ts
const blocker = useBlocker(busy)

useEffect(() => {
  if (!busy && blocker.state === 'blocked') blocker.reset()
}, [busy, blocker])
```

Comportamiento:

- Mientras `busy`, cualquier intento de navegación SPA (atrás del navegador,
  `navigate`, historial) queda bloqueado.
- Se muestra `VoteNavigationBlockedDialog` con `open={blocker.state === 'blocked'}`.
- El modal no se puede cerrar: `closeOnEscape={false}`,
  `closeOnBackdrop={false}` y sin botón de cierre.
- Cuando el proceso termina (éxito o error), `blocker.reset()` cancela la
  navegación pendiente y el votante permanece en el resultado. No se navega
  automáticamente.
- El modal debe renderizarse también en la rama de `VoteProcessing`; conviene
  reestructurar `BallotPage` para tener un único `return` con el contenido y el
  modal, o incluir el modal en ambas ramas.
- No se bloquea mientras el diálogo de confirmación está abierto: en ese punto
  el usuario todavía puede volver, tal como se pidió.

### 4.6. Modal de bloqueo

Nuevo `src/modules/voting/components/VoteNavigationBlockedDialog.tsx`:

- `Modal` con `role="alertdialog"`.
- Título: «Tu voto se está procesando».
- Descripción: «No puedes salir mientras estamos registrando tu voto. Esto puede
  tardar unos segundos.»
- Cuerpo con `Spinner` y el paso actual (`VOTE_STEP_TEXT`) si se pasa `step`, o un
  texto genérico.
- Sin botones y sin cierre.
- No promete tiempos exactos ni porcentajes.

Para ocultar la «X» genérica del `Modal`, extender
`src/shared/components/ui/modal.tsx` con una prop opcional:

```ts
showCloseButton?: boolean // por defecto true
```

Es un cambio retrocompatible; el resto de usos no cambia.

Exportar el nuevo componente desde
`src/modules/voting/components/index.ts`.

### 4.7. Reforzar `beforeunload`

En `useVote` se conserva el listener actual, ahora alimentado por el `busy`
síncrono:

```ts
useEffect(() => {
  if (!busy) return
  const h = (e: BeforeUnloadEvent) => {
    e.preventDefault()
    e.returnValue = ''
  }
  window.addEventListener('beforeunload', h)
  return () => window.removeEventListener('beforeunload', h)
}, [busy])
```

Validación explícita del requisito «evitar cerrar/recargar»:

- **No es posible impedir** el cierre/recarga desde JavaScript. Los navegadores
  modernos solo permiten mostrar un diálogo nativo genérico y exigen interacción
  previa del usuario (el clic de confirmación la aporta).
- La combinación `beforeunload` + `useBlocker` cubre los dos caminos: descarga de
  documento y navegación SPA.
- La recarga es recuperable gracias a `sessionStorage` y a la idempotencia del
  `nullifier`; el cierre de pestaña no, porque `sessionStorage` se destruye.
- No se añade `beforeunload` antes de confirmar: en selección/confirmación el
  usuario debe poder salir libremente.

### 4.8. Destino tras finalizar

Con `phase === 'finished'`, el botón «Volver» navega a
`ROUTES.protected.elector.history` («Mis elecciones»), tanto en éxito como en
error de emisión. El enlace propio de `VoteSuccess` («Volver a mis elecciones»)
se conserva.

---

## 5. Archivos afectados

### 5.1. Nuevos

| Archivo | Responsabilidad |
| --- | --- |
| `src/modules/voting/stores/useVoteFlowStore.ts` | Fase compartida `idle / processing / finished`. |
| `src/modules/voting/components/VoteNavigationBlockedDialog.tsx` | Modal no descartable de bloqueo de navegación. |

### 5.2. Modificados

| Archivo | Cambio |
| --- | --- |
| `src/modules/voting/hooks/useVote.ts` | `inProgress`, `attempted`, `busy` síncrono, `beforeunload` inmediato. |
| `src/pages/elector/BallotPage.tsx` | Sincronización de fase, `useBlocker`, render del modal de bloqueo, render inmediato de procesamiento. |
| `src/shared/components/layouts/ElectorLayout.tsx` | Leer fase, ocultar/deshabilitar el botón, destino a historial cuando terminó. |
| `src/shared/components/ui/modal.tsx` | Prop opcional `showCloseButton`. |
| `src/modules/voting/components/index.ts` | Exportar el nuevo diálogo. |
| `src/modules/voting/components/vote.constants.ts` | Copy del bloqueo, si se centraliza allí. |

### 5.3. Sin cambios

- `src/modules/voting/lib/vote-flow.ts`
- `src/modules/voting/lib/vote-storage.ts`
- `src/modules/voting/lib/report-scheduler.ts`
- `src/modules/voting/services/voting.service.ts`
- `src/modules/voting/types/voting.types.ts`
- `src/routes/index.tsx`
- `src/shared/config/constants.ts`
- Endpoints, payloads y reglas de negocio.

---

## 6. Implementación paso a paso

1. Crear `useVoteFlowStore`.
2. Modificar `useVote` para añadir `inProgress` y `attempted` y ajustar `busy`.
3. Añadir `showCloseButton` a `Modal` (retrocompatible).
4. Crear `VoteNavigationBlockedDialog` y exportarlo.
5. En `BallotPage`:
   - sincronizar `phase` con `useLayoutEffect`;
   - resetear la fase al desmontar;
   - añadir `useBlocker(busy)` y el reset al terminar;
   - renderizar `VoteProcessing` en cuanto `busy` sea verdadero;
   - renderizar el diálogo de bloqueo en la rama de procesamiento y en la final.
6. En `ElectorLayout`:
   - leer `phase`;
   - conservar el contenedor del botón;
   - aplicar `disabled`, `aria-hidden`, `tabIndex=-1` e `invisible` durante
     `processing`;
   - navegar a historial cuando `finished`.
7. Verificar no-regresión de rutas ajenas a voto y de la ruta heredada
   `/portal/process`.
8. Ejecutar `npm run lint` y `npm run build`.

---

## 7. Matriz de pruebas manuales

| # | Escenario | Resultado esperado |
| --- | --- | --- |
| 1 | Entrar a la papeleta | «Volver» visible y funcional; no hay aviso de cierre. |
| 2 | Abrir confirmación y cerrarla | «Volver» sigue funcional; selección conservada. |
| 3 | Confirmar el voto | La pantalla de procesamiento aparece de inmediato; «Volver» queda invisible/deshabilitado; su espacio no salta. |
| 4 | Pulsar atrás del navegador durante el proceso | Se bloquea y aparece el modal «Tu voto se está procesando». |
| 5 | Intentar recargar durante el proceso | El navegador muestra el diálogo nativo de confirmación. |
| 6 | Intentar cerrar la pestaña durante el proceso | El navegador muestra el diálogo nativo de confirmación. |
| 7 | Completar con éxito | El modal de bloqueo se cierra; «Volver» reaparece y navega a Mis elecciones. |
| 8 | Fallar la emisión | El modal se cierra; «Volver» reaparece y navega a Mis elecciones; se muestra el error en la selección. |
| 9 | Navegar a otra elección tras el resultado | La fase se resetea; el botón recupera el comportamiento normal. |
| 10 | Navegación por teclado/screen reader durante el proceso | El botón oculto no recibe foco ni se anuncia. |
| 11 | Ruta heredada `/portal/process` | Sin cambios; no depende de `electionId`. |
| 12 | Rutas fuera de voto | Sin cambios en navegación ni en el botón de menú. |
| 13 | Recargar y aceptar la recarga | Se reanuda el flujo o se muestra el estado de firma ya entregada, según el momento. |

---

## 8. Casos límite y riesgos

| Riesgo | Mitigación / decisión |
| --- | --- |
| Hueco entre confirmar y `PREPARING` | `inProgress` síncrono en `useVote`; fase `processing` antes del pintado con `useLayoutEffect`; render inmediato de `VoteProcessing`. |
| Botón oculto con `display:none` provocaría salto | Usar `invisible` y conservar el contenedor. |
| Reaparición del botón con destino incorrecto | `phase === 'finished'` fuerza historial; `idle` conserva `navigate(-1)`. |
| Navegación bloqueada que queda pendiente tras el éxito | `blocker.reset()` al dejar `busy`; no se navega automáticamente. |
| El modal de bloqueo debe verse también en la rama de procesamiento | Renderizarlo en ambas ramas o unificar el return de `BallotPage`. |
| Cierre/recarga real | `beforeunload` solo puede avisar, no impedir; se documenta. |
| Pérdida de `sessionStorage` al cerrar pestaña | El aviso nativo es la única defensa; el flujo no puede reanudarse tras cerrar. |
| Recarga durante `WAITING`/`CASTING` y reselección de candidato | Riesgo residual conocido; no se persiste el `candidateId` para no almacenar la preferencia del voto en el navegador. |
| Redirección dura por 401 (`window.location.assign`) | `useBlocker` no intercepta navegación de documento; `beforeunload` puede avisar. Se documenta como límite y no se modifica el interceptor en esta tarea. |
| Store obsoleto entre elecciones | `reset()` en cleanup de `BallotPage`; la fase depende de la página montada. |
| Modal sin botón de cierre | `showCloseButton={false}`, `closeOnEscape={false}`, `closeOnBackdrop={false}`. |
| Doble emisión | Se conserva `running` en `useVote` y el bloqueo de la UI; no se añaden disparadores nuevos. |
| Accesibilidad del bloqueo | `role="alertdialog"`, foco atrapado por `Modal`, texto `aria-live` para el paso actual. |

---

## 9. Criterios de aceptación

1. Antes de confirmar, el votante puede volver con normalidad.
2. Al confirmar el voto, el botón «Volver» desaparece visualmente y queda
   deshabilitado de forma inmediata, sin esperar al primer paso del flujo.
3. El espacio del botón se conserva y no hay salto de layout.
4. Durante todo el proceso, el atrás del navegador y la navegación SPA quedan
   bloqueados con un aviso claro y no descartable.
5. Recargar o cerrar la pestaña durante el proceso dispara el aviso nativo del
   navegador.
6. Al terminar con éxito o con error, el aviso de bloqueo desaparece y el botón
   «Volver» reaparece navegando a «Mis elecciones».
7. Al salir de la papeleta, el estado compartido se limpia y no afecta a otras
   rutas.
8. No cambian contratos, endpoints, reglas de negocio ni el flujo criptográfico.
9. `npm run lint` y `npm run build` pasan sin errores.

---

## 10. Fuera de alcance

- Impedir de forma garantizada el cierre o la recarga (limitación del navegador).
- Persistir el `candidateId` o la preferencia de voto en el navegador.
- Modificar el interceptor 401 o la redirección dura a login.
- Cambiar el diseño visual del botón, del modal o de la pantalla de
  procesamiento más allá de lo descrito.
- Añadir tests automatizados: el repositorio no tiene framework de tests
  configurado; la verificación es manual más `lint`/`build`.
