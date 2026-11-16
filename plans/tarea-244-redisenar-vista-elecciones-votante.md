# Tarea 244 — Rediseñar y reorganizar la vista de elecciones del votante

> Planificación de la reorganización de la vista actual de «Historial de
> votaciones» (`/portal/history`) en tres categorías: **Mis participaciones**,
> **Elecciones disponibles** y **Elecciones finalizadas**.
>
> Esta tarea **no implementa código**: solo investiga, define reglas, presenta
> una propuesta visual y documenta los cambios previstos.

---

## 1. Diagnóstico de la vista actual

### 1.1. Ubicación y composición

- Página: `src/pages/elector/ElectorHistoryPage.tsx`.
- Ruta: `/portal/history` (`ROUTES.protected.elector.history`), registrada en
  `src/routes/index.tsx` dentro de `ElectorLayout` y protegida para el rol
  `ELECTOR`.
- Título de página: `usePage('Historial de votaciones')` y `<h1>Historial de
votaciones</h1>`. La navegación lateral también usa «Historial de votaciones»
  (`src/shared/components/layouts/elector-nav.ts`). La tarea la denomina
  «Historial de elecciones», pero el texto real del código es «Historial de
  votaciones».
- Composición actual:

  `ElectorHistoryPage` → `ElectorHistoryView` →
  `useElectorElectionHistory` → `getElectorElectionHistory` →
  `GET /api/v1/electors/{id}/elections` → `electionMapper.toHistoryListResult`.

- Presentación: `ElectorHistoryView` usa `DataTable` con `renderCard`, filtros
  por código, estado, fecha inicial y fecha final, aviso de privacidad y estados
  de carga, error, vacío y paginación.
- Tarjeta: `ElectorHistoryCard` muestra nombre, código, estado, descripción,
  fecha de participación, período, votantes registrados y enlaces a detalle y,
  si la elección está publicada, a resultados.

### 1.2. Semántica actual

La vista está construida como un historial de participaciones:

- Encabezado: «Elecciones en las que participaste».
- Vacío: «Aún no has participado en ninguna elección».
- El endpoint se documenta en el servicio como «elecciones en las que el
  votante participó» (`election.service.ts:75-77`).
- No existe clasificación por participación: se muestran todas las filas que
  devuelve el backend y el filtro de estado es manual.
- La respuesta ya incluye `hasVoted` y `participationDate`, pero la vista no los
  usa para separar categorías. `hasVoted` solo se refleja indirectamente en la
  tarjeta mediante la fecha de participación.

### 1.3. Navegación existente hacia el detalle

- Detalle: `/portal/elections/:id`
  (`ROUTES.protected.elector.election`).
- Voto: `/portal/elections/:electionId/vote`
  (`ROUTES.protected.elector.electionVote`).
- Resultados: `/portal/elections/:id/results`
  (`ROUTES.protected.elector.electionResults`), disponibles solo para
  `PUBLISHED` mediante `isElectionResultsAvailable`.
- Guía de usuario: `/portal/guide`.

Se reutilizan `routeTo(...)`, los enlaces de `ElectorHistoryCard` y las rutas
existentes; no se crean rutas nuevas.

### 1.4. Qué conservar y qué reemplazar

**Conservar:**

- Ruta `/portal/history`, layout, guardas de autenticación y acceso a la guía.
- Servicio y endpoint existentes.
- Navegación a detalle, voto y resultados.
- Aviso de privacidad del voto.
- Componentes base del sistema visual: `Card`, `Badge`, `Button`, `Alert`,
  `Note`, `EmptyState`, `Skeleton`, `Tabs`, `DataTable`, `Pagination`.
- Helpers de estado: `ELECTION_STATUS_BADGE_META`, `isElectionResultsAvailable`,
  `canVoteInElection`, `formatDateTime`, `formatLongDateTime`.

**Reemplazar o reorganizar:**

- El título, subtítulo y etiqueta de navegación, que ya no describen el alcance
  completo de la vista.
- La semántica de lista única por tres categorías.
- El filtro manual de estado, que pasa a ser reemplazado por las categorías.
- La tarjeta de historial, que debe adaptarse a elecciones participadas,
  disponibles y finalizadas sin participación.
- La estrategia de consulta: de una única página de historial a una carga
  completa por estados, con clasificación local.

### 1.5. Convenciones del repositorio

- No existe `AGENTS.md` en la raíz. Las convenciones se toman de
  `docs/ARCHITECTURE.md` y `docs/DESIGN_SYSTEM.md`.
- Arquitectura por capas: `pages` (composición), `modules` (tipos, DTO, mapper,
  servicio, hook, componentes) y `shared` (UI y utilidades).
- Los hooks no usan TanStack Query: siguen `useState` + `useEffect` +
  `normalizeError` + `reloadKey`, con protección contra respuestas tardías.
- Los servicios usan `apiClient` y centralizan endpoints en `API_ENDPOINTS`.
- Los barriles (`index.ts`) exponen los elementos públicos del módulo.

---

## 2. Análisis del contrato del endpoint y sus filtros

### 2.1. Endpoint y respuesta

`GET /api/v1/electors/{id}/elections`

- Envelope: `{ data, meta }`.
- `meta`: `{ page, limit, total, totalPages }`.
- Cada elemento de `data` incluye, entre otros:
  - `id`, `electionCode`, `name`, `description`.
  - `startDate`, `startTime`, `endDate`, `endTime`.
  - `currentStatus` (clave cruda del estado).
  - `blankVoteEnabled`, `createdAt`.
  - `statusHistory?`, `candidacies?`, `registeredVoters?`.
  - **`hasVoted: boolean`**.
  - **`participationDate?: string | null`** (ISO-8601).
- El mapper actual (`electionMapper.toHistoryItem`) ya transforma
  `currentStatus`, `createdAt`, `hasVoted` y `participationDate` al modelo
  `ElectorElectionHistoryItem`.

### 2.2. Parámetros de consulta admitidos

| Parámetro      | Uso actual        | Observación                                            |
| -------------- | ----------------- | ------------------------------------------------------ |
| `electionCode` | Filtro por código | Cadena vacía se omite.                                 |
| `status`       | Filtro por estado | Un único estado por consulta; no se asume multi-valor. |
| `startDate`    | Fecha «desde»     | Formato `YYYY-MM-DD`.                                  |
| `endDate`      | Fecha «hasta»     | Formato `YYYY-MM-DD`.                                  |
| `page`         | Página solicitada | Base 1.                                                |
| `limit`        | Tamaño de página  | El máximo conocido en el frontend es 100.              |

`getElectorElectionHistory` ya construye estos parámetros en
`toHistoryQueryParams` y omite los valores vacíos. Se reutiliza sin crear un
endpoint nuevo.

### 2.3. Paginación

- La paginación es por página y límite; no hay cursores ni `hasNext`.
- `totalPages` es la única fuente para recorrer todas las páginas.
- El backend puede devolver un máximo de `limit` no confirmado; el frontend usa
  como máximo 100, valor ya presente en `PAGE_SIZE_OPTIONS`.
- No se debe asumir que la primera página de un estado contiene todos los
  registros de ese estado.

### 2.4. Información de participación

- `hasVoted` es el campo autoritativo para saber si el votante participó.
- `participationDate` es opcional y sirve solo para presentación; no debe usarse
  para inferir participación.
- No existe hoy un parámetro de consulta `hasVoted`. La tarea prohíbe usarlo como
  filtro o como dependencia.
- El endpoint `POST /api/v1/electors/{id}/has-voted` existe para el detalle de
  una elección concreta, pero no es adecuado para listar categorías ni para
  sustituir la información del listado.

### 2.5. Ambigüedad de contrato que debe verificarse

El servicio y el plan de la Tarea 118 describen el endpoint como «elecciones en
las que el votante participó». Sin embargo, el DTO incluye `hasVoted` y
`participationDate`, y esta tarea exige clasificar también elecciones no
participadas. El plan asume que el endpoint devuelve **las elecciones del
votante** (elegibles o visibles para él), no solo las ya participadas.

**Dependencia bloqueante:** si el backend solo devuelve elecciones con
`hasVoted = true`, las categorías «Elecciones disponibles» y «Elecciones
finalizadas» no se podrán poblar y será necesario un cambio de contrato en el
backend. Debe confirmarse antes de implementar.

---

## 3. Estados oficiales y correspondencia con las categorías

Según `docs/DESIGN_SYSTEM.md` §15.1, el flujo oficial es:

`PENDING → CREATED → ACTIVE → CLOSED → PUBLISHED`

`CANCELED` es un estado oficial adicional fuera del flujo principal. El mapper
tolera el alias `CANCELLED → CANCELED`.

| Estado      | ¿Disponible? | ¿Finalizada? | Si `hasVoted = true` | Si `hasVoted = false`   | Observación                                          |
| ----------- | ------------ | ------------ | -------------------- | ----------------------- | ---------------------------------------------------- |
| `PENDING`   | No           | No           | Mis participaciones  | Sin categoría           | Estado previo a `CREATED`; no es votable.            |
| `CREATED`   | Sí           | No           | Mis participaciones  | Elecciones disponibles  | Aún no votable, pero disponible.                     |
| `ACTIVE`    | Sí           | No           | Mis participaciones  | Elecciones disponibles  | Votable si no participó.                             |
| `CLOSED`    | No           | Sí           | Mis participaciones  | Elecciones finalizadas  | Cerrada, resultados aún no publicados.               |
| `PUBLISHED` | No           | Sí           | Mis participaciones  | Elecciones finalizadas  | Cerrada y publicada; resultados disponibles.         |
| `CANCELED`  | No           | No           | Mis participaciones  | Sin categoría           | Requiere decisión de producto (ver §14).             |
| Desconocido | Desconocido  | Desconocido  | Mis participaciones  | Sin categoría / parcial | No inventar un estado ni asignarlo a otra categoría. |

Reglas derivadas:

- **Mis participaciones** incluye cualquier estado si `hasVoted = true`.
- **Elecciones disponibles** es exactamente `CREATED` o `ACTIVE` con
  `hasVoted = false`.
- **Elecciones finalizadas** es exactamente `CLOSED` o `PUBLISHED` con
  `hasVoted = false`.
- `PENDING` y `CANCELED` no se asignan a «Disponibles» ni a «Finalizadas» sin
  una decisión explícita.
- Un estado desconocido no se normaliza silenciosamente a otra categoría.

---

## 4. Campo de participación utilizado y su comportamiento

- Campo: `hasVoted`.
- Tipo actual: `boolean` obligatorio en el DTO y en el modelo de dominio.
- `participationDate` es opcional y puede ser `null`.
- Regla: `hasVoted === true` tiene prioridad absoluta sobre el estado.
- Regla: `hasVoted === false` no implica que la elección sea visible para el
  votante; solo indica que no participó.
- Si en el futuro el backend omite `hasVoted`, no debe asumirse `false` para
  clasificar. El registro debe tratarse como «participación desconocida» y no
  mostrarse como disponible/finalizada definitiva. Esto requiere un ajuste
  defensivo del mapper o del selector.
- La UI no muestra candidaturas, contenido del voto ni ninguna información que
  permita inferir el sentido del voto.

---

## 5. Estrategia de consultas y paginación

### 5.1. Por qué no basta una consulta

Una categoría no coincide con una página del backend:

- «Mis participaciones» cruza todos los estados.
- «Disponibles» y «Finalizadas» excluyen registros participados.
- El filtro `hasVoted` no existe.

Por tanto, no es correcto pedir una página de un estado y presentarla como una
página de la categoría. La estrategia debe obtener el conjunto completo
necesario, deduplicarlo y clasificarlo antes de paginar visualmente.

### 5.2. Consultas por estado

Se consulta el endpoint existente una vez por cada estado oficial relevante:

`PENDING`, `CREATED`, `ACTIVE`, `CLOSED`, `PUBLISHED`, `CANCELED`.

Para cada estado:

1. Solicitar la primera página con `limit = 100`.
2. Leer `meta.totalPages`.
3. Solicitar las páginas restantes, con concurrencia limitada (por ejemplo,
   3–4 solicitudes simultáneas) para no saturar el backend.
4. Acumular `data`, `meta` y el resultado de cada estado por separado.

Se usa `Promise.allSettled` (o equivalente) para que el fallo de un estado no
cancele los demás.

**Optimización posible:** si el producto confirma que no puede existir voto en
`PENDING` o `CANCELED`, esos dos estados podrían omitirse. Mientras no se
confirme, se incluyen para no perder participaciones.

### 5.3. Verificación de consistencia

- Se puede realizar una solicitud adicional barata, sin `status`, con
  `page = 1` y `limit = 1`, para obtener el `meta.total` global.
- Si todos los estados respondieron y la suma de sus `meta.total` difiere del
  total global, hubo un cambio de estado durante la carga.
- En ese caso, la instantánea se marca como inestable/parcial y se ofrece
  reintentar. No se presenta como definitiva.
- Esta comprobación es opcional pero recomendable para el caso de borde de
  elecciones que cambian de estado mientras el usuario consulta.

### 5.4. Combinación y deduplicación

- Se combinan todas las respuestas en un `Map` indexado por `election.id`.
- Si un mismo `id` aparece en más de un estado por una transición concurrente:
  - `hasVoted` se resuelve con OR lógico: si alguna copia dice `true`, el
    votante participó.
  - `participationDate` se conserva si existe.
  - `currentStatus` se toma de la copia obtenida más recientemente.
  - Si las copias discrepan de forma relevante, el registro se marca como
    inestable y la instantánea como parcial.
- La clasificación se ejecuta **después** de deduplicar y normalizar.

### 5.5. Paginación visual

- Una vez construida la instantánea, cada categoría se pagina localmente.
- El tamaño de página visual reutiliza `PAGE_SIZE_OPTIONS`.
- `page` y `limit` se mantienen en la URL, junto con la pestaña activa
  (`tab`), para permitir enlaces profundos y conservar el estado al navegar.
- Al cambiar de pestaña o de filtro, la página vuelve a 1.
- La paginación del backend se sigue usando para recuperar todos los registros;
  no se inventan totales ni páginas.
- La paginación local es necesaria porque, sin `hasVoted` en el backend, una
  página del endpoint no equivale a una página de una categoría.

### 5.6. Filtros

- Las categorías sustituyen al filtro de estado. El filtro `status` de la UI
  actual se elimina para evitar que un estado entre en conflicto con la pestaña.
- Se conservan filtros de código de elección y rango de fechas.
- Para evitar una tormenta de solicitudes, los filtros se aplican en cliente
  sobre la instantánea ya cargada, con debounce para el texto.
- Si en el futuro el volumen crece, los filtros pueden volver a enviarse al
  backend sin cambiar la clasificación ni la presentación.

### 5.7. Eficiencia

- Una carga por apertura de la vista, más una recarga explícita.
- Solicitudes en paralelo por estado y páginas restantes con concurrencia
  limitada.
- No se consulta por tarjeta ni se usa `has-voted` individual para listar.
- Se evita repetir la carga al cambiar de pestaña o de página visual.

---

## 6. Algoritmo de clasificación propuesto

La clasificación debe ser una función pura, sin dependencias de React ni de
HTTP, para poder probarla y reutilizarla cuando exista el filtro `hasVoted`.

### 6.1. Orden de reglas

1. Normalizar y deduplicar por `id`.
2. Si `hasVoted === true` → **Mis participaciones**.
3. Si `hasVoted === false` y el estado es `CREATED` o `ACTIVE` →
   **Elecciones disponibles**.
4. Si `hasVoted === false` y el estado es `CLOSED` o `PUBLISHED` →
   **Elecciones finalizadas**.
5. Si `hasVoted === false` y el estado es `PENDING`, `CANCELED` o desconocido →
   **Sin categoría**; se contabiliza para no mostrar un vacío engañoso.
6. Si la participación es desconocida → **Sin categoría / parcial**; nunca se
   coloca en «Disponibles» por defecto.

La participación siempre se evalúa antes que el estado. La clasificación es
excluyente: cada elección se asigna a una sola categoría.

### 6.2. Orden dentro de cada categoría

- **Mis participaciones:** por `participationDate` descendente; si no existe,
  por fecha de fin descendente.
- **Elecciones disponibles:** por fecha de cierre ascendente, para mostrar
  primero lo más próximo a vencer.
- **Elecciones finalizadas:** por fecha de fin descendente.

### 6.3. Casos de borde

| Caso                                                      | Resultado esperado                                                   |
| --------------------------------------------------------- | -------------------------------------------------------------------- |
| `ACTIVE` + `hasVoted = true`                              | Solo «Mis participaciones».                                          |
| `CREATED` + `hasVoted = true`                             | Solo «Mis participaciones».                                          |
| `CLOSED`/`PUBLISHED` + `hasVoted = true`                  | Solo «Mis participaciones».                                          |
| `CLOSED`/`PUBLISHED` + `hasVoted = false`                 | Solo «Elecciones finalizadas».                                       |
| Misma elección en dos respuestas por transición de estado | Se deduplica por `id`; no se muestra dos veces.                      |
| Categoría sin registros                                   | Estado vacío contextual.                                             |
| Fallo de una consulta de estado                           | La categoría afectada se marca parcial, no vacía.                    |
| Cambio de página, pestaña o filtro                        | Se descartan respuestas obsoletas y se reinicia la página.           |
| Elección que cambia de estado durante la carga            | Se detecta la inconsistencia y se marca la instantánea como parcial. |
| `hasVoted` ausente o desconocido                          | No se asume `false`; se marca como participación desconocida.        |

---

## 7. Estrategia para evitar duplicados

- La clave única es `election.id`.
- La combinación se hace con un `Map`, no con concatenación directa de arrays.
- La deduplicación ocurre antes de clasificar.
- La clasificación es excluyente (`if / else if`), por lo que un elemento no
  puede pertenecer a dos categorías.
- Si una elección aparece en dos estados por una transición concurrente:
  - se conserva una sola entrada;
  - `hasVoted` se resuelve a favor de la participación;
  - se conserva la fecha de participación disponible;
  - se usa el estado de la respuesta más reciente;
  - si la discrepancia es relevante, se marca la instantánea como parcial.
- La UI usa `rowKey = election.id` para evitar duplicados visuales.

---

## 8. Propuesta de organización visual basada en `impeccable`

### 8.1. Skill localizada y referencias leídas

La skill está disponible dentro del repositorio:

- `.agents/skills/impeccable/SKILL.md`
- `.agents/skills/impeccable/reference/shape.md`
- `.agents/skills/impeccable/reference/operate.md`
- `.agents/skills/impeccable/reference/adapt.md`
- `.agents/skills/impeccable/reference/harden.md`

No se ejecutó `scripts/impeccable context` porque el launcher puede descargar un
binario y la tarea prohíbe salir del repositorio o navegar a recursos externos.
Se siguió la ruta de lectura directa del contexto existente: `PRODUCT.md` no
existe y `DESIGN.md` no está presente; el contexto visual se toma de
`docs/DESIGN_SYSTEM.md`, los componentes reales y las capturas existentes.

### 8.2. Modo y criterios aplicados

La superficie es **Operate**: la persona votante entra a resolver una tarea
(consultar, decidir y navegar), no a explorar una pieza de marca. Criterios de
`impeccable` aplicados:

- **Familiaridad ganada:** se usan pestañas, tarjetas, insignias y enlaces
  convencionales; no se inventan affordances para tareas estándar.
- **Precisión y contención:** el color se reserva para acciones primarias,
  selección y estados semánticos; no se usan acentos saturados en elementos
  inactivos.
- **Tipografía:** una sola familia (Inter), escala fija en `rem`, jerarquía
  clara y números tabulares para conteos y fechas. No se usan fuentes de
  exhibición en etiquetas de UI.
- **Layout estructural:** la respuesta responsive reorganiza columnas y
  navegación; no se limita a reducir tamaños.
- **Estados completos:** cada componente interactivo contempla reposo, hover,
  foco, activo, deshabilitado y carga. Se usan esqueletos, no spinners dentro
  del contenido.
- **Movimiento:** transiciones de estado de 150–250 ms; sin secuencias de carga
  coreografiadas.
- **Harden:** textos largos, listas largas, errores parciales, datos vacíos,
  cambios concurrentes y objetivos táctiles de al menos 44 × 44 px.
- **Accesibilidad:** estado no comunicado solo por color; foco visible;
  semántica de pestañas y paneles; nombres accesibles en enlaces repetidos;
  `aria-live` para carga y errores.

### 8.3. Estructura visual propuesta

```text
Página «Elecciones»
├── Encabezado: título + descripción + acceso a la guía
├── Aviso de privacidad del voto
├── Pestañas con conteo:
│   ├── Mis participaciones
│   ├── Disponibles
│   └── Finalizadas
└── Panel activo
    ├── Encabezado de categoría: nombre + conteo + descripción contextual
    ├── Filtros: código y rango de fechas
    ├── Rejilla responsive de tarjetas
    └── Paginación local
```

- Las pestañas reutilizan `Tabs`/`TabPanel`, ya accesibles por teclado.
- El conteo se muestra en la etiqueta de la pestaña con `tabular-nums`.
- La pestaña activa se refleja en la URL (`tab`), para conservar el estado y
  permitir enlaces directos.
- La pestaña inicial recomendada es **Disponibles** porque es la acción
  principal del votante; alternativamente puede mantenerse **Mis
  participaciones** para no romper la expectativa del actual «Historial». Es una
  decisión de producto pendiente.
- Se mantiene el aviso de privacidad, ahora con alcance para las tres
  categorías.

### 8.4. Anatomía de la tarjeta

- Título de la elección como enlace principal al detalle.
- Código de elección en tipografía monoespaciada, solo si existe.
- Badge de estado oficial (`ACTIVE`, `CREATED`, `CLOSED`, `PUBLISHED`, etc.).
- Indicador de participación separado del estado:
  - `Ya participaste` → éxito + icono `CheckCircle2`.
  - `Pendiente de votar` → acento + icono `Vote`.
  - `Aún no inicia` → información + icono de reloj.
  - `No participaste` → neutral + icono de reloj o ausencia.
  - `Participación no confirmada` → advertencia, solo si faltan datos.
- Descripción con truncado a dos líneas.
- Bloque destacado según categoría:
  - participadas: fecha de participación;
  - disponibles: fecha de cierre y, si `ACTIVE`, acción para votar;
  - finalizadas: fecha de fin y confirmación de no participación.
- Fechas de inicio/fin y votantes registrados solo cuando aporten valor.
- Acciones:
  - «Ver detalle» siempre, con nombre accesible que incluya la elección.
  - «Votar» solo si `canVoteInElection(...)` es verdadero.
  - «Ver resultados» solo si `PUBLISHED`.
- El estado nunca se comunica solo por color: badge con texto, indicador con
  icono y texto.

### 8.5. Jerarquía y distribución

- Título de página y pestañas por encima del panel; una sola acción primaria por
  tarjeta.
- Rejilla de 1 columna en móvil, 2 en tablet y 3 en escritorio, reutilizando el
  patrón `renderCard` de `DataTable`.
- Tarjetas de altura consistente dentro de la misma fila.
- Se evita duplicar la misma información en el badge y en el bloque de
  participación: el badge dice el estado de la elección; el bloque dice la
  relación del votante con ella.
- No se rediseña el layout del portal, la navegación global ni otras vistas.

### 8.6. Responsive y accesibilidad

- Pestañas con `min-h-11` y ajuste de varias líneas; en pantallas estrechas se
  permite desplazamiento horizontal controlado sin ocultar categorías.
- Tarjetas a ancho completo en móvil; acciones con área táctil suficiente.
- Enlaces «Ver detalle» repetidos con `aria-label` específico.
- `aria-busy` durante la carga; `role="status"` para mensajes de carga y vacío.
- Foco visible en pestañas, enlaces y botones; orden de tabulación natural.
- Contraste conforme a `DESIGN_SYSTEM.md` §20; no depender solo del color.
- Textos largos con `break-words`, `min-w-0` y truncado controlado.

---

## 9. Componentes existentes que pueden reutilizarse

| Recurso                      | Uso propuesto                                                   |
| ---------------------------- | --------------------------------------------------------------- |
| `Card`                       | Contenedor de cada elección y de bloques de resumen.            |
| `Badge`                      | Estado oficial de la elección.                                  |
| `Button`                     | Reintentar, limpiar filtros y acciones.                         |
| `Alert`                      | Error global o de categoría.                                    |
| `Note`                       | Aviso de privacidad y datos parciales.                          |
| `EmptyState`                 | Vacío contextual por categoría y vacío total.                   |
| `Skeleton` / `SkeletonText`  | Carga inicial y carga de panel.                                 |
| `Tabs` / `TabPanel`          | Navegación entre las tres categorías.                           |
| `DataTable`                  | Rejilla de tarjetas, filtros, carga, error, vacío y paginación. |
| `Pagination`                 | Paginación local por categoría.                                 |
| `formatDateTime`             | Fechas de participación y períodos.                             |
| `formatLongDateTime`         | Fecha de cierre destacada.                                      |
| `routeTo`                    | Construcción de rutas de detalle, voto y resultados.            |
| `ELECTION_STATUS_BADGE_META` | Etiqueta, variante y punto de estado.                           |
| `isElectionResultsAvailable` | Mostrar resultados solo en `PUBLISHED`.                         |
| `canVoteInElection`          | Mostrar «Votar» solo en `ACTIVE` y sin participación.           |
| `PAGE_SIZE_OPTIONS`          | Tamaños de página del snapshot y de la paginación local.        |
| `ElectorHistoryCard`         | Base a generalizar para las tres categorías.                    |
| `ElectorActiveElectionCard`  | Referencia de jerarquía y bloque de participación.              |

---

## 10. Componentes y responsabilidades a incorporar o modificar

### 10.1. Separación de responsabilidades

Para preparar el futuro filtro `hasVoted`:

1. **Obtener:** servicio y hook que consultan el endpoint y construyen la
   instantánea por estados.
2. **Clasificar:** función pura que recibe los elementos normalizados y devuelve
   las tres categorías, los elementos sin categoría y los indicadores de
   parcialidad.
3. **Presentar:** vista, pestañas, tarjetas y estados visuales que consumen el
   resultado de la clasificación.

La vista no debe conocer detalles de `page`/`limit` del backend ni construir
consultas.

### 10.2. Elementos previstos

- **Nuevo selector puro** de clasificación, por ejemplo en
  `src/modules/elections/lib/` o `src/modules/elections/selectors/`.
  Responsable de deduplicar, clasificar, ordenar y calcular conteos/parcialidad.
- **Nuevo hook orquestador** para la instantánea de elecciones del votante.
  Responsable de las consultas por estado, la concurrencia, el manejo de
  errores parciales, el token de generación y el `reload`.
- **Vista de categorías** que sustituya la semántica de historial único.
  Responsable de pestañas, filtros, paneles, estados y paginación local.
- **Tarjeta generalizada** para elecciones participadas, disponibles y
  finalizadas. Puede evolucionar desde `ElectorHistoryCard` o renombrarse a
  `ElectorElectionCard`.
- **Indicador de participación** reutilizable, con texto, icono y tono
  semántico, separado del badge de estado.
- **Constantes de categorías** con etiquetas, descripciones, estados
  contribuyentes, textos vacíos y orden.
- **Tipos de categoría** y estado de carga por estado (éxito, error, parcial)
  en el módulo de elecciones.

### 10.3. Posibles renombrados

- `ElectorHistoryView` → vista de elecciones por categorías.
- `ElectorHistoryCard` → tarjeta de elección del votante.
- `useElectorElectionHistory` → hook de instantánea/clasificación.
- `ElectorHistoryPage` puede conservar el nombre de archivo y componente para no
  tocar rutas, aunque su título visible pase a «Elecciones». Si se renombra, la
  ruta `/portal/history` debe mantenerse o redirigirse.

Los renombrados deben actualizar los barriles del módulo y las importaciones,
sin duplicar implementaciones.

---

## 11. Gestión de estados de carga, error y ausencia de información

### 11.1. Carga inicial

- Esqueleto global de página con mensaje accesible «Cargando tus elecciones…».
- Las pestañas pueden mostrarse deshabilitadas o con conteo en carga hasta que
  exista una instantánea mínima.
- No se muestran conteos definitivos mientras haya estados pendientes.

### 11.2. Carga de categorías

- Cada pestaña conoce los estados que la alimentan.
- Si una categoría aún no tiene datos y sus estados están cargando, muestra
  esqueleto de tarjetas.
- Si ya hay datos y se está refrescando, se conserva la información previa y se
  muestra un aviso discreto de «Actualizando…» (`DESIGN_SYSTEM.md` §16.1).

### 11.3. Error total

- Si fallan todas las consultas, se muestra un `Alert` de error con
  «Reintentar».
- No se muestran categorías vacías como si fueran un resultado definitivo.

### 11.4. Error parcial

- Los estados que respondieron se conservan y se clasifican.
- La categoría afectada se marca como **parcial**, no como vacía.
- Se muestra un aviso persistente: «Algunas elecciones no se pudieron cargar».
- El conteo parcial se presenta como «N o más» o con una etiqueta «Datos
  incompletos», nunca como un cero definitivo.
- «Reintentar» reintenta solo los estados fallidos.
- Un estado que falla no invalida las categorías que no dependen de él.

### 11.5. Categoría vacía

Cada categoría tiene un mensaje contextual:

- **Mis participaciones:** «Aún no has participado en ninguna elección» +
  explicación del secreto del voto + acción para ver elecciones disponibles.
- **Disponibles:** «No hay elecciones disponibles por ahora» + explicación de
  que aparecerán cuando se habiliten + enlace a la guía.
- **Finalizadas:** «No hay elecciones finalizadas sin tu participación» +
  explicación de que aquí se muestran las cerradas o publicadas en las que no
  votaste.

### 11.6. Ausencia total

- Solo se muestra el vacío global cuando todas las consultas terminaron
  correctamente y no hay elecciones en ninguna categoría.
- Si existen elecciones `PENDING`/`CANCELED` sin participación, se muestra una
  nota aclaratoria para no dar a entender que no existen elecciones.
- Si la instantánea es parcial, no se muestra el vacío global.

### 11.7. Cambio entre categorías

- La pestaña activa se conserva en la URL.
- Al cambiar de pestaña se reinicia la página visual y se mantienen los filtros.
- El panel recibe el foco de forma accesible.
- Los conteos y el contenido se actualizan sin recargar las consultas.

### 11.8. Datos de participación

- Si `hasVoted = true`, se muestra «Ya participaste» y la fecha si existe.
- Si `participationDate` falta, se muestra «Participación registrada» sin
  inventar una fecha.
- Si la participación es desconocida, se muestra un estado de advertencia y no
  se clasifica como disponible.

---

## 12. Preparación para la futura incorporación de `hasVoted`

La arquitectura propuesta permite incorporar el filtro sin rehacer la vista:

- Añadir `hasVoted?: boolean` a los filtros de consulta y a los query params del
  servicio, omitiéndolo mientras no esté disponible.
- El hook puede pasar de consultar todos los estados y clasificar en cliente a
  consultar conjuntos ya filtrados por el backend:
  - participaciones: todos los estados con `hasVoted = true`;
  - disponibles: `CREATED`/`ACTIVE` con `hasVoted = false`;
  - finalizadas: `CLOSED`/`PUBLISHED` con `hasVoted = false`.
- El selector puro se conserva como red de seguridad y para pruebas; la UI
  sigue consumiendo el mismo contrato de categorías.
- La presentación no cambia: recibe categorías, conteos, estados de carga y
  parcialidad.
- No se requiere un endpoint nuevo ni una reestructuración de componentes.
- Si el backend no devuelve `hasVoted`, el sistema trata la participación como
  desconocida en lugar de asumir `false`.

---

## 13. Archivos que probablemente deberán modificarse

### 13.1. Página y navegación

| Archivo                                        | Cambio previsto                                                       |
| ---------------------------------------------- | --------------------------------------------------------------------- |
| `src/pages/elector/ElectorHistoryPage.tsx`     | Título, subtítulo y `usePage`; composición de la nueva vista.         |
| `src/shared/components/layouts/elector-nav.ts` | Etiqueta «Historial de votaciones» → «Elecciones» o «Mis elecciones». |
| `src/routes/index.tsx`                         | Solo si se renombra la página; la ruta `/portal/history` se conserva. |

### 13.2. Módulo de elecciones —presentación

| Archivo                                                              | Cambio previsto                                 |
| -------------------------------------------------------------------- | ----------------------------------------------- |
| `src/modules/elections/components/ElectorHistoryView.tsx`            | Reemplazar por la vista de tres categorías.     |
| `src/modules/elections/components/ElectorHistoryCard.tsx`            | Generalizar para las tres categorías.           |
| `src/modules/elections/components/ElectorElectionCategoryPanel.tsx`  | Nuevo: encabezado, filtros, rejilla y estados.  |
| `src/modules/elections/components/ElectorParticipationIndicator.tsx` | Nuevo: indicador de participación reutilizable. |
| `src/modules/elections/components/index.ts`                          | Exportar los nuevos componentes y tipos.        |
| `src/modules/elections/index.ts`                                     | Actualizar exportaciones públicas.              |

### 13.3. Módulo de elecciones —datos y lógica

| Archivo                                                      | Cambio previsto                                                        |
| ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `src/modules/elections/hooks/useElectorElectionHistory.ts`   | Sustituir o extender por la instantánea por estados.                   |
| `src/modules/elections/hooks/useElectorElectionsOverview.ts` | Nuevo: consultas por estado, concurrencia, errores parciales.          |
| `src/modules/elections/lib/elector-elections.ts`             | Nuevo: deduplicación, clasificación, orden y conteos.                  |
| `src/modules/elections/election.constants.ts`                | Categorías, estados contribuyentes, textos y etiquetas.                |
| `src/modules/elections/types/election.types.ts`              | Tipos de categoría, estado de carga por estado y filtros.              |
| `src/modules/elections/services/election.service.ts`         | Reutilizar el servicio; opcionalmente exponer una consulta por estado. |
| `src/modules/elections/mappers/election.mapper.ts`           | Ajuste defensivo de `hasVoted` si se decide tratar su ausencia.        |
| `src/modules/elections/hooks/index.ts`                       | Exportar el nuevo hook y tipos.                                        |
| `src/modules/elections/services/index.ts`                    | Exportar cualquier helper nuevo.                                       |
| `src/modules/elections/mappers/index.ts`                     | Exportar cualquier tipo nuevo.                                         |

### 13.4. Sin cambios previstos

- `src/shared/components/ui/tabs.tsx`: se reutiliza tal cual.
- `src/shared/components/ui/data-table.tsx`: se reutiliza tal cual.
- `src/shared/config/constants.ts`: el endpoint ya existe.
- Rutas de detalle, voto y resultados: se reutilizan.
- No se crean endpoints ni se instalan dependencias.

---

## 14. Riesgos, dependencias y dudas pendientes

### 14.1. Riesgos

1. **Contrato del endpoint.** Si solo devuelve elecciones participadas, las
   categorías de disponibles y finalizadas no se pueden poblar. Es la principal
   dependencia bloqueante.
2. **Volumen de datos.** Consultar todos los estados y todas las páginas puede
   generar varias solicitudes. Se mitiga con `limit = 100`, concurrencia
   limitada y una sola carga por vista.
3. **Cambios de estado concurrentes.** Una elección puede moverse entre estados
   durante la carga. Se mitiga con deduplicación, token de generación,
   verificación de totales y estado parcial.
4. **Límite máximo real de `limit`.** No está confirmado en el repositorio. Si
   el backend rechaza 100, habrá que usar el máximo permitido.
5. **Participación desconocida.** Si `hasVoted` falta, no se debe asumir
   `false`. Requiere decisión defensiva en mapper/selector.
6. **Paginación local.** Es necesaria por la clasificación cruzada, pero debe
   explicarse en la UI para no confundirla con paginación del backend.
7. **Cambio de etiqueta de navegación.** «Elecciones» es más preciso que
   «Historial», pero altera un texto visible del portal. Es un cambio acotado y
   relacionado con esta vista.
8. **Sin runner de tests.** La verificación futura se limitará a lint, formato,
   build y comprobaciones manuales de teclado, foco y responsive.

### 14.2. Dependencias

- Confirmación de que `GET /api/v1/electors/{id}/elections` devuelve elecciones
  no participadas además de las participadas.
- Confirmación de que `hasVoted` siempre está presente en cada elemento.
- Confirmación del límite máximo de `limit`.
- Decisión de producto sobre `PENDING` y `CANCELED`.
- Decisión sobre la pestaña inicial y el texto de navegación.
- Disponibilidad de datos reales para validar los estados vacíos y parciales.

### 14.3. Dudas pendientes

1. **Alcance real del endpoint:** ¿devuelve todas las elecciones visibles para
   el votante o solo aquellas en las que participó? Si es lo segundo, esta tarea
   requiere un cambio de backend antes de implementar las categorías 2 y 3.
2. **`PENDING` y `CANCELED`:** ¿deben mostrarse en «Finalizadas» cuando no hubo
   participación, o quedar fuera de las tres categorías? La regla propuesta es
   dejarlas fuera y avisar de su existencia, salvo que producto indique lo
   contrario.
3. **Pestaña inicial:** ¿«Disponibles» por ser la acción principal o «Mis
   participaciones» por continuidad con el actual historial?
4. **Nombre visible:** ¿«Elecciones», «Mis elecciones» o mantener «Historial de
   votaciones» aunque la vista incluya elecciones disponibles?
5. **Filtros:** ¿se conservan solo código y fechas, o se necesita algún filtro
   adicional dentro de cada categoría?
6. **Orden de «Disponibles»:** ¿fecha de cierre ascendente o fecha de inicio?
   La propuesta es cierre ascendente.

---

## 15. Criterios de aceptación del plan

- [x] Vista actual, página, ruta, navegación y composición investigadas.
- [x] Servicio, hook, mapper, DTO y modelo de dominio identificados.
- [x] Contrato del endpoint y parámetros de paginación documentados.
- [x] Estados oficiales verificados en `docs/DESIGN_SYSTEM.md` y en el mapper.
- [x] Campo de participación identificado (`hasVoted`) y `participationDate`
      diferenciado.
- [x] Estrategia de consultas por estado y paginación completa definida.
- [x] Reglas de clasificación con prioridad de participación definidas.
- [x] Estrategia de deduplicación y combinación definida.
- [x] Propuesta visual basada en `impeccable` y en el sistema de diseño local.
- [x] Componentes reutilizables y responsabilidades nuevas identificados.
- [x] Estados de carga, error, parcial, vacío y ausencia total contemplados.
- [x] Preparación para el futuro filtro `hasVoted` documentada.
- [x] Archivos probablemente afectados identificados.
- [x] Riesgos, dependencias y dudas pendientes documentados.
- [x] Sin cambios de código ni implementación funcional en esta etapa.
