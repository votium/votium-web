# Tarea 245 — Rediseño del detalle de elección del votante

> Planificación técnica y visual. **Esta etapa no implementa código ni modifica
> ningún archivo fuera de este plan.**

---

## 0. Resumen ejecutivo

La página actual cumple su función, pero su jerarquía está invertida: las
acciones aparecen antes de la identidad de la elección, el título visible es
genérico («Elección»), la información está concentrada en una sola tarjeta densa
y no existe una tarjeta dedicada al estado de participación. La propuesta
reorganiza la vista en seis bloques —navegación, encabezado de la elección,
participación, información general, candidaturas y condiciones— reutilizando los
componentes, hooks, servicios y reglas existentes.

El rediseño es exclusivamente visual y de organización. No requiere cambios de
contratos, endpoints, mappers, hooks, rutas ni reglas de negocio.

---

## 1. Diagnóstico de la implementación visual actual

### 1.1. Ubicación y flujo

- Ruta: `/portal/elections/:id` (`ROUTES.protected.elector.election`).
- Página: `src/pages/elector/ElectorElectionPage.tsx`.
- Vista: `ElectorElectionDetailView`.
- Datos:
  - `useElectionDetail(electionId)` → `getElectionDetail` →
    `GET /api/v1/elections/{id}`.
  - `useElectionParticipation(electorId, electionId)` →
    `getElectionParticipation` → `POST /api/v1/electors/{id}/has-voted` con
    body `{ electionId }`.
- Composición actual:

  `ElectorElectionPage` → `ElectorElectionDetailView` →
  `ElectorElectionActions` + `ElectorElectionDetailCard` +
  `ElectorElectionCandidacies`.

### 1.2. Composición visual actual

1. La página muestra un `h1` genérico «Elección».
2. `ElectorElectionActions` ocupa el primer bloque y se titula «Acciones».
   Contiene el aviso de verificación de participación, el error de participación,
   la confirmación de voto registrado, el aviso de votación no disponible y los
   botones «Votar», «Ver resultados», «Volver al inicio» y «Ver guía de usuario».
3. `ElectorElectionDetailCard` concentra en una sola tarjeta «Información de la
   elección»: nombre, código, estado, descripción, inicio, fin, voto en blanco y
   votantes registrados.
4. `ElectorElectionCandidacies` muestra «Candidaturas» con una rejilla de
   tarjetas que incluyen foto o avatar, nombre y posición.
5. No existe una sección de condiciones de votación.
6. La navegación de regreso y la guía están dentro del bloque de acciones, no en
   una barra superior.

### 1.3. Problemas de jerarquía y presentación

- La acción de votar compite con la identidad de la elección y con la navegación
  secundaria.
- El nombre de la elección no es el título principal de la página.
- El estado de la elección está dentro de una lista de datos, sin un tratamiento
  visual contextual.
- El estado de participación no tiene un bloque propio ni una jerarquía clara.
- La información general es una cuadrícula de definiciones dentro de una tarjeta
  grande, con poca separación entre datos principales y secundarios.
- La confirmación de participación, el aviso de elección cerrada y el acceso a
  resultados se presentan como mensajes sueltos dentro de «Acciones».
- Falta una sección discreta que explique las condiciones del proceso.
- La vista no aprovecha el patrón visual ya introducido en el listado de
  elecciones del votante (`ElectorHistoryPage`, `ElectorElectionCard`).

### 1.4. Lo que funciona y debe conservarse

- Carga con esqueleto accesible y error de detalle con reintento.
- Verificación de participación con estado de carga y error con reintento.
- La regla de voto permanece en `canVoteInElection`.
- La regla de resultados permanece en `isElectionResultsAvailable`.
- El aviso de participación registrada no revela el contenido del voto.
- La navegación existente a voto, resultados, inicio y guía.
- El estado vacío de candidaturas.
- El uso de `Badge`, `Alert`, `Note`, `Button`, `EmptyState` y `Skeleton`.
- El tratamiento de la foto del candidato con avatar de respaldo.

---

## 2. Estructura actual de la página y sus componentes

### 2.1. Capas implicadas

| Capa | Archivo | Responsabilidad actual |
| --- | --- | --- |
| Página | `src/pages/elector/ElectorElectionPage.tsx` | Resuelve `id` y `user`; título de página; monta la vista. |
| Vista | `src/modules/elections/components/ElectorElectionDetailView.tsx` | Carga detalle y participación; esqueleto; error; composición. |
| Acciones | `src/modules/elections/components/ElectorElectionActions.tsx` | Mensajes de participación y botones contextuales. |
| Información | `src/modules/elections/components/ElectorElectionDetailCard.tsx` | Tarjeta de datos generales. |
| Candidaturas | `src/modules/elections/components/ElectorElectionCandidacies.tsx` | Rejilla de candidaturas y estado vacío. |
| Hook detalle | `src/modules/elections/hooks/useElectionDetail.ts` | Estado, error, recarga y refresco del detalle. |
| Hook participación | `src/modules/elections/hooks/useElectionParticipation.ts` | Estado, error y recarga de `hasVoted`. |
| Servicio | `src/modules/elections/services/election.service.ts` | `getElectionDetail` y `getElectionParticipation`. |
| Mapper | `src/modules/elections/mappers/election.mapper.ts` | DTO → dominio; tolerancia de estados y campos opcionales. |
| Tipos | `src/modules/elections/types/election.types.ts` y `election.dto.ts` | Modelo de detalle, participación y DTO. |
| Constantes | `src/modules/elections/election.constants.ts` | Estados, etiquetas, badges y reglas de acción. |

### 2.2. Flujo de datos

1. Se carga el detalle completo de la elección.
2. En paralelo se consulta si el votante ya participó.
3. La vista espera al detalle; la participación puede seguir cargando o fallar.
4. Las acciones se calculan a partir de `currentStatus`, `hasVoted` y el estado
   de la consulta de participación.
5. No hay llamadas adicionales para candidaturas: se usan las incluidas en
   `ElectionDetail.candidacies`.

### 2.3. Condiciones actuales de las acciones

- **Votar:** `canVoteInElection(currentStatus, hasVoted)`:
  `currentStatus === 'ACTIVE' && !hasVoted`, y la participación debe haber
  cargado correctamente.
- **Ver resultados:** `isElectionResultsAvailable(currentStatus)`:
  únicamente `currentStatus === 'PUBLISHED'`.
- **Volver al inicio:** navega a `/portal`.
- **Ver guía de usuario:** navega a `/portal/guide`.
- **Participación cargando:** se oculta «Votar» y se muestra un aviso.
- **Error de participación:** se oculta «Votar», se muestra error y reintento.
- **Ya votó:** no se muestra «Votar»; se muestra confirmación.
- **Votación no disponible:** se muestran mensajes según `PENDING`, `CREATED`,
  `CLOSED`, `PUBLISHED` o `CANCELLED`.
- **Estado desconocido:** el mapper lo normaliza a `PENDING`; no se permite
  votar ni se muestran resultados.

> Estas condiciones son la fuente de verdad y **no se modifican**. El rediseño
> solo cambia dónde y cómo se presentan.

---

## 3. Inventario de información y funcionalidades que deben conservarse

| Elemento | Origen actual | Ubicación propuesta | Condición |
| --- | --- | --- | --- |
| Regresar al portal | Botón «Volver al inicio» | Barra superior izquierda | Siempre visible |
| Guía de usuario | Botón «Ver guía de usuario» | Barra superior derecha | Siempre visible |
| Nombre de la elección | Tarjeta de información | Título principal del encabezado | Siempre |
| Código de elección | Tarjeta de información | Etiqueta secundaria del encabezado | Si existe |
| Descripción | Tarjeta de información | Encabezado de la elección | Si existe |
| Estado actual | Badge dentro de la tarjeta | Badge del encabezado | Siempre |
| Fecha y hora de inicio | Tarjeta de información | Tarjeta «Inicio de votaciones» | Si existe |
| Fecha y hora de fin | Tarjeta de información | Tarjeta «Cierre de votaciones» | Si existe |
| Voto en blanco | Tarjeta de información | «Condiciones de votación» | Siempre |
| Votantes registrados | Tarjeta de información | Tarjeta «Electores registrados» | Siempre, según contrato actual |
| Candidaturas | Sección de candidaturas | Sección «Candidaturas» | Siempre; vacío si no hay |
| Foto del candidato | Tarjeta de candidatura | Tarjeta de candidatura | Si existe; si no, avatar |
| Nombre del candidato | Tarjeta de candidatura | Tarjeta de candidatura | Siempre |
| Posición de candidatura | Badge de la tarjeta | Indicador discreto de la tarjeta | Siempre |
| Votar | Botón de acciones | Tarjeta de participación | `ACTIVE` y `!hasVoted` |
| Ver resultados | Botón de acciones | Tarjeta de resultados | `PUBLISHED` |
| Verificación de participación | Aviso de acciones | Tarjeta de participación | Mientras carga |
| Error de participación | Alerta de acciones | Tarjeta de participación | Si falla |
| Voto ya registrado | Alerta de acciones | Tarjeta de participación | `hasVoted === true` |
| Votación no disponible | Aviso de acciones | Tarjeta de participación | Estados no votables |
| Error de detalle | Alerta de la vista | Bloque de error de la vista | Si falla el detalle |
| Reintento de detalle | Botón de la vista | Bloque de error de la vista | Si falla el detalle |
| Estado vacío de candidaturas | `EmptyState` | Sección «Candidaturas» | Sin candidaturas |

### 3.1. Rutas que no cambian

- Detalle: `/portal/elections/:id`.
- Voto: `/portal/elections/:electionId/vote`.
- Resultados: `/portal/elections/:id/results`.
- Inicio: `/portal`.
- Guía: `/portal/guide`.

### 3.2. Restricciones funcionales que se mantienen

- No se muestra «Votar» si el votante ya participó.
- No se habilita la selección de candidatos desde el detalle.
- No se muestran botones de voto dentro de las tarjetas de candidatura.
- No se muestra el contenido del voto emitido.
- No se inventan acciones para estados no contemplados.
- Los resultados solo se ofrecen en `PUBLISHED`.

---

## 4. Comparación entre implementación actual y especificación de diseño

### 4.1. Diferencias principales

| Aspecto | Implementación actual | Especificación | Decisión propuesta |
| --- | --- | --- | --- |
| Encabezado | `h1` genérico «Elección» | Encabezado con etiqueta de contexto, estado, título, descripción y código | Adoptar encabezado de identidad; el nombre pasa a ser `h1`. |
| Navegación | Dentro de «Acciones» | Barra superior con «Volver» y «Guía de usuario» | Mover los mismos destinos a una barra superior. |
| Participación | Mensajes sueltos en «Acciones» | Tarjeta destacada por escenario | Crear una tarjeta de participación contextual. |
| Información general | Una tarjeta con lista de datos | Cuatro tarjetas o cuadrícula | Reorganizar en cuatro tarjetas informativas. |
| Candidaturas | Rejilla básica | Tarjetas uniformes, foto, nombre, posición | Mantener datos y uniformar presentación. |
| Condiciones | No existe sección | Sección discreta «Condiciones de votación» | Añadir sección con datos disponibles. |
| Resultados | Botón cuando `PUBLISHED` | Tarjeta «Resultados disponibles» con acción | Integrar el botón en una tarjeta de resultados. |
| Paleta | Tokens propios (`primary` azul marino, `accent` terracota, semánticos) | Azul `#3157C8`, verde `#16A36A`, grises fríos | Reutilizar tokens existentes; no introducir hex nuevos. |
| Tipografía | Inter del sistema | Inter o Geist | Mantener Inter. |
| Estados | Etiquetas oficiales | Etiquetas descriptivas | Conservar etiqueta oficial y añadir descriptor contextual. |

### 4.2. Estados oficiales frente a la especificación

El flujo oficial documentado es:

`PENDING → CREATED → ACTIVE → CLOSED → PUBLISHED`

Además existe `CANCELLED` (con alias tolerado `CANCELED`). **No existe
`FINALIZED` en el contrato actual.** La especificación lo menciona como
«Elección finalizada»; en Votium ese papel corresponde a `CLOSED`, y
`PUBLISHED` representa la publicación oficial de resultados.

| Estado real | Etiqueta oficial actual | Variante actual | Texto contextual propuesto | Decisión |
| --- | --- | --- | --- | --- |
| `PENDING` | Pendiente | `warning` | «Pendiente de inicio» | Mantener badge oficial; no votable. |
| `CREATED` | Creada | `info` | «En preparación» | Mantener badge oficial; no votable. |
| `ACTIVE` | Activa | `accent` con punto | «Elección en curso» | Mantener badge oficial; sí votable si no participó. |
| `CLOSED` | Cerrada | `neutral` | «Elección finalizada» | Mantener badge oficial; sin resultados. |
| `PUBLISHED` | Publicada | `success` | «Resultados publicados» | Mantener badge oficial; resultados disponibles. |
| `CANCELLED` | Cancelada | `error` | «Elección cancelada» | Mantener badge oficial; sin acciones. |

**Criterio de reconciliación:** se conserva `ELECTION_STATUS_BADGE_META` como
único vocabulario de estado para no introducir un segundo sistema de colores
incompatible con el listado y el panel administrativo. El texto descriptivo de
la especificación se usa como subtítulo o descriptor contextual, no como
reemplazo de la etiqueta oficial. Si producto exige literalmente el verde para
`ACTIVE` y el azul para `PUBLISHED` en esta página, habría que decidir entre
modificar el mapa compartido (afecta a otras vistas) o crear un mapa local de
presentación; se deja como decisión pendiente.

### 4.3. Reconciliación de la paleta

La especificación propone valores concretos que no coinciden con los tokens
oficiales. Se prioriza el sistema visual existente:

| Referencia de la especificación | Token existente | Uso propuesto |
| --- | --- | --- |
| Azul principal `#3157C8` | `primary-500` (`#1E3A5F`) | Acciones principales, enlaces y énfasis institucional. |
| Azul oscuro `#172554` | `primary-700` / `primary-900` | Título principal y textos de máxima jerarquía. |
| Azul claro `#EEF3FF` | `primary-50` / `info-50` | Fondos muy tenues de participación y resultados. |
| Verde de confirmación `#16A36A` | `success-600` (`#16A34A`) | Participación registrada y confirmaciones. |
| Verde claro `#ECFDF5` | `success-50` | Fondo de la tarjeta de voto registrado. |
| Gris secundario `#64748B` | `neutral-500` / `neutral-600` | Textos secundarios y metadatos. |
| Gris de bordes `#E2E8F0` | `neutral-200` | Bordes de tarjetas y separadores. |
| Fondo general `#F8FAFC` | `neutral-50` | Fondo del portal y superficies secundarias. |

No se incorporan fuentes, colores, dependencias ni variables CSS nuevas. Inter
ya está instalada y es la tipografía oficial.

### 4.4. Reconciliación de navegación

La especificación pide «Volver a elecciones». La implementación actual navega a
`/portal` («Inicio»), no a `/portal/history` («Elecciones»). Como la tarea
prohíbe alterar destinos actuales, la propuesta conserva `/portal`. Queda como
decisión de producto si se mantiene la etiqueta «Volver al inicio» o se adopta
«Volver a elecciones»; esta última sería inexacta mientras el destino siga
siendo el inicio. Cambiar el destino a `/portal/history` requeriría autorización
explícita porque modifica el comportamiento actual.

### 4.5. Datos de la especificación frente al contrato real

| Dato solicitado | Disponibilidad real | Tratamiento |
| --- | --- | --- |
| Fecha y hora de participación | No está en `ElectionParticipation` del detalle; solo existe `participationDate` en el listado de historial. | No mostrar en esta tarea. No añadir llamadas nuevas. |
| Fotografía del candidato | `ElectionDetailCandidacy.imageUrl` opcional. | Mostrar si existe; avatar de respaldo si no. |
| Identificación o posición | `ElectionDetailCandidacy.positionNumber`. | Mostrar como «Posición N». |
| Cantidad de electores registrados | `ElectionDetail.registeredVoters` (opcional en DTO; el mapper usa `0` como fallback). | Mostrar el valor actual; documentar la ambigüedad entre ausente y cero. |
| Modalidad de participación | No existe en el contrato. | Omitir. No inventar «presencial» ni «electrónica». |
| Otras condiciones electorales | No existen en el contrato. | Omitir salvo `blankVoteEnabled` y el periodo, que sí están disponibles. |
| Cantidad total de candidaturas | No hay campo específico, pero `candidacies` está incluido en el detalle. | Derivar de `election.candidacies.length`; no crear endpoint. |
| Resultados | No hay datos de resultados en el detalle; solo existe la ruta. | Mantener el enlace a la ruta existente; no mostrar gráficos ni cifras. |
| Estado `FINALIZED` | No existe; el estado final es `CLOSED` y la publicación es `PUBLISHED`. | Mapear conceptualmente «finalizada» a `CLOSED`. |
| Partido, programa o biografía | No existen en `CandidacyDTO`. | No mostrar. |
| Fecha de creación / historial de estados | `createdAt` y `statusHistory` existen, pero no se muestran en la vista actual del votante. | No añadir; no forman parte de la información actual. |

---

## 5. Propuesta de nueva jerarquía y distribución visual

### 5.1. Orden vertical

```text
Página de detalle
├── Barra superior
│   ├── Volver (izquierda)
│   └── Guía de usuario (derecha)
├── Encabezado de la elección
│   ├── Etiqueta de contexto con icono de urna
│   ├── Badge de estado + descriptor contextual
│   ├── Nombre de la elección (h1)
│   ├── Descripción
│   └── Código de elección
├── Tarjeta de participación y acción principal
├── Información de la elección
│   ├── Inicio de votaciones
│   ├── Cierre de votaciones
│   ├── Candidaturas registradas
│   └── Electores registrados
├── Candidaturas
│   ├── Título + descripción + cantidad
│   └── Rejilla de tarjetas uniformes
└── Condiciones de votación
```

### 5.2. Principios de composición

- **Un solo foco por pantalla:** la tarjeta de participación es el bloque de
  mayor protagonismo cuando el votante puede votar.
- **Identidad primero:** el nombre y el estado de la elección se leen antes que
  las acciones.
- **Acciones junto a su contexto:** votar vive en la tarjeta de participación;
  resultados viven en la tarjeta de resultados; volver y guía viven en la barra
  superior.
- **Sin duplicación:** nombre, descripción, estado y código se muestran una sola
  vez, en el encabezado. Las fechas y conteos viven en la cuadrícula
  informativa. El voto en blanco vive en condiciones.
- **Superficies contenidas:** tarjetas blancas con borde `neutral-200`, radio
  medio y sombra muy suave o nula. Sin gradientes decorativos, sin bloques
  grandes de color y sin ilustraciones ornamentales.
- **Una sola acción primaria:** como máximo un botón primario visible por
  contexto. Los botones secundarios no compiten con él.

### 5.3. Proporciones y estructura

- Contenedor: el ancho máximo actual del portal del votante (`max-w-5xl`), sin
  introducir un nuevo layout global.
- Encabezado: una columna con texto; en escritorio el badge puede alinearse a la
  derecha del bloque de título. En móvil se apila.
- Participación: ancho completo.
- Información: una columna en móvil, dos en tablet y cuatro en escritorio.
- Candidaturas: una columna en móvil, dos en tablet y tres en escritorio.
- Condiciones: una sola tarjeta o lista de filas con iconos pequeños, de menor
  altura y contraste que la información principal.

---

## 6. Aplicación de los criterios de la skill `impeccable`

### 6.1. Localización y lectura

La skill está disponible dentro del repositorio autorizado:

- `.agents/skills/impeccable/SKILL.md`
- `.agents/skills/impeccable/reference/operate.md`
- `.agents/skills/impeccable/reference/adapt.md`
- `.agents/skills/impeccable/reference/shape.md`

No existe `PRODUCT.md` ni `DESIGN.md` en el repositorio. Por la restricción de
aislamiento no se ejecutó el launcher `scripts/impeccable context` —podría
descargar un binario y la tarea prohíbe salir del repositorio—; se siguió la ruta
de lectura directa y el contexto visual local de `docs/DESIGN_SYSTEM.md` y de
los componentes reales.

### 6.2. Modo de la superficie

La página es **Operate**: el votante entra a resolver una tarea concreta
(consultar, decidir y navegar), no a explorar una pieza de marca. La ambición se
expresa como precisión, contención y familiaridad, no como novedad visual.

### 6.3. Criterios aplicados

| Criterio de `impeccable` | Aplicación en esta página |
| --- | --- |
| Familiaridad ganada | Barra superior, tarjetas, badges y botones convencionales; no se inventan affordances para acciones estándar. |
| Color restringido | Azul primario para acciones y resultados; verde solo para participación registrada; gris para procesos finalizados; sin acentos decorativos. |
| Una sola familia tipográfica | Inter, con escala fija y jerarquía por tamaño, peso y espaciado; números tabulares en fechas, conteos y posiciones. |
| Layout estructural | La adaptación responsive cambia columnas y apilado; no se limita a reducir tamaños ni a ocultar acciones. |
| Estados completos | Cada tarjeta y botón contempla reposo, hover, foco, activo, deshabilitado y carga; esqueletos para la carga inicial. |
| Movimiento funcional | Transiciones de 150–200 ms para hover, foco y cambios de estado; sin secuencias de carga coreografiadas. |
| `Harden` | Descripciones largas, muchas candidaturas, ausencia de foto, datos opcionales ausentes, estados no votables y errores parciales. |
| `Adapt` | Móvil primero, objetivos táctiles de 44 × 44 px en acciones principales, sin dependencia de hover. |
| Accesibilidad | Estado nunca solo por color; foco visible; semántica de enlaces y botones; `aria-live` solo donde aporta; jerarquía de encabezados. |
| Copy institucional | Mensajes breves, neutrales y tranquilizadores; nunca se describe el contenido del voto ni se promete un resultado. |

### 6.4. Lo que se evita

- Tarjetas excesivamente recargadas o sombras profundas.
- Gradientes, blobs o ilustraciones decorativas.
- Convertir la página en un panel de métricas.
- Botones de voto dentro de cada candidatura.
- Mensajes que sugieran que el voto es público o que se puede consultar su
  contenido.
- Animaciones de entrada de página o efectos que retrasen la lectura.

---

## 7. Propuesta de presentación de cada estado de elección y participación

### 7.1. Precedencia de presentación

La tarjeta de participación se resuelve en este orden, sin alterar las reglas de
negocio:

1. Detalle cargando → esqueleto de página.
2. Detalle con error → alerta + reintento.
3. Participación cargando → aviso de verificación; no se muestra «Votar». Si el
   estado es `PUBLISHED`, se conserva la acción de resultados, porque la lógica
   actual no depende de la participación.
4. Participación con error → alerta + reintento; no se muestra «Votar». Si el
   estado es `PUBLISHED`, se conserva la acción de resultados.
5. `hasVoted === true` → confirmación de participación; nunca se muestra
   «Votar». Si el estado es `PUBLISHED`, se añade la acción de resultados.
6. `hasVoted === false` y `ACTIVE` → escenario A.
7. `hasVoted === false` y `PUBLISHED` → escenario D.
8. `hasVoted === false` y `CLOSED` → escenario C.
9. `hasVoted === false` y `CREATED` o `PENDING` → aviso de votación no
   disponible.
10. `hasVoted === false` y `CANCELLED` → aviso de elección cancelada.

La fecha no se usa para inferir el estado. `currentStatus` es la única fuente de
verdad.

### 7.2. Matriz de estados y participación

| Estado | `hasVoted` | Tarjeta principal | Acción | Notas |
| --- | --- | --- | --- | --- |
| `ACTIVE` | `false` | A: «¡Tu participación cuenta!» | «Participar en la votación» | Fecha de cierre visible. |
| `ACTIVE` | `true` | B: «¡Tu participación ha sido registrada!» | Ninguna | Sin voto ni resultados. |
| `PUBLISHED` | `false` | D: «Resultados disponibles» | «Ver resultados» | Ruta existente. |
| `PUBLISHED` | `true` | B + D: confirmación verde + resultados | «Ver resultados» | Se conservan ambos mensajes. |
| `CLOSED` | `false` | C: «El proceso electoral ha finalizado» | Ninguna | Resultados pendientes. |
| `CLOSED` | `true` | B + nota de finalización | Ninguna | Confirmación de voto registrado. |
| `CREATED` | `false` | Aviso: «La votación aún no está disponible» | Ninguna | No votable. |
| `CREATED` | `true` | B + nota de preparación | Ninguna | Se conserva la confirmación actual. |
| `PENDING` | `false` | Aviso: «La votación aún no está disponible» | Ninguna | No votable. |
| `PENDING` | `true` | B + nota de preparación | Ninguna | Se conserva la confirmación actual. |
| `CANCELLED` | `false` | Aviso: «Esta elección fue cancelada» | Ninguna | Sin resultados. |
| `CANCELLED` | `true` | B + nota de cancelación | Ninguna | Se conserva la confirmación actual. |
| Cualquiera | cargando | Aviso de verificación | Resultados solo si `PUBLISHED` | Sin «Votar». |
| Cualquiera | error | Alerta de error + reintento | Resultados solo si `PUBLISHED` | Sin «Votar». |

### 7.3. Escenario A — elección activa y votante pendiente

- Fondo azul muy claro (`primary-50`) o blanco; borde azul tenue.
- Icono de urna en un tile pequeño.
- Título: «¡Tu participación cuenta!».
- Descripción: «Esta elección se encuentra habilitada. Revisa las candidaturas y
  participa antes de que finalice el periodo de votación».
- Indicador de cierre con fecha y hora: «Cierre de votaciones: …».
- Botón primario: «Participar en la votación», con icono de flecha.
- Destino: el mismo `ROUTES.protected.elector.electionVote` mediante
  `routeTo`, sin cambios.
- No se muestran tarjetas de candidatura con acciones de voto.

### 7.4. Escenario B — elección activa y votante que ya participó

- Fondo verde muy tenue (`success-50`), borde verde claro.
- Icono de verificación dentro de un círculo verde.
- Título: «¡Tu participación ha sido registrada!».
- Descripción: «Has participado correctamente en este proceso electoral. Gracias
  por formar parte de esta elección».
- No se muestra «Votar».
- No se habilita ningún acceso a la selección de candidatos.
- No se muestra contenido del voto.
- La fecha de participación se mostrará solo si en el futuro el contrato la
  expone en el detalle; hoy no está disponible.

### 7.5. Escenario C — elección finalizada sin resultados publicados

- Fondo gris azulado muy claro (`neutral-50`), borde `neutral-200`.
- Icono de calendario con marca de verificación.
- Título: «El proceso electoral ha finalizado».
- Descripción: «El periodo de votación ha concluido. Los resultados estarán
  disponibles cuando sean publicados oficialmente».
- Sin acción de voto.
- Sin acción de resultados mientras el estado no sea `PUBLISHED`.
- Se aplica a `CLOSED` sin participación.

### 7.6. Escenario D — resultados publicados

- Fondo azul muy tenue (`primary-50`), borde azul tenue.
- Icono de gráfico o documento.
- Título: «Resultados disponibles».
- Descripción: «Los resultados oficiales de este proceso electoral ya han sido
  publicados. Consulta la información correspondiente a esta elección».
- Acción: «Ver resultados», con flecha, hacia
  `ROUTES.protected.elector.electionResults` mediante `routeTo`.
- La acción se muestra solo si `isElectionResultsAvailable(currentStatus)` es
  verdadero.
- Si además `hasVoted === true`, se conserva la confirmación de participación
  dentro del mismo bloque, sin ocultar el acceso a resultados.
- No se muestran cifras, gráficos ni contenido de resultados en el detalle: no
  existe contrato para ello y la ruta actual es un placeholder.

### 7.7. Estados adicionales que deben conservarse

- `PENDING` y `CREATED`: aviso de que la votación aún no está disponible.
- `CANCELLED`: aviso de elección cancelada.
- Cualquier combinación con `hasVoted === true`: la confirmación de participación
  tiene prioridad visual, sin habilitar voto.
- Cualquier error de participación: se mantiene el reintento y no se habilita el
  voto.
- La acción de resultados sigue siendo independiente de la participación, tal
  como sucede hoy.

---

## 8. Propuesta de reorganización de la información general

Se propone una sección «Información de la elección» con cuatro tarjetas
pequeñas, semánticamente agrupadas:

| Tarjeta | Icono | Etiqueta | Valor | Fuente |
| --- | --- | --- | --- | --- |
| Inicio | Calendario | «Inicio de votaciones» | Fecha + hora | `startDate` + `startTime` |
| Cierre | Reloj | «Cierre de votaciones» | Fecha + hora | `endDate` + `endTime` |
| Candidaturas | Usuarios | «Candidaturas registradas» | Cantidad | `candidacies.length` |
| Electores | Usuarios / identificación | «Electores registrados» | Cantidad | `registeredVoters` |

Reglas:

- Cada tarjeta tiene fondo blanco, borde `neutral-200`, radio medio y una
  separación interna consistente.
- El valor principal destaca ligeramente sobre la etiqueta; la etiqueta usa un
  tamaño de metadato.
- Las fechas se formatean con el helper local existente para evitar desfases de
  zona horaria. Si la fecha es inválida, se muestra «Fecha no disponible» sin
  romper la cuadrícula.
- Los números usan `tabular-nums`.
- No se añaden gráficos, porcentajes ni estadísticas.
- No se duplican nombre, descripción, estado ni código: esos datos viven en el
  encabezado.
- `registeredVoters` se mantiene visible porque ya forma parte de la información
  actual. Se documenta que el mapper usa `0` como fallback y que no es posible
  distinguir «sin dato» de «cero» sin cambiar el contrato.
- La cuadrícula pasa de una a dos columnas en tablet y a cuatro en escritorio.

---

## 9. Propuesta de presentación de candidaturas y resultados

### 9.1. Sección de candidaturas

- Título `h2`: «Candidaturas».
- Descripción breve: «Conoce a los candidatos que participan en este proceso
  electoral».
- Cantidad junto al título: derivada de `election.candidacies.length`; se puede
  mostrar como texto («N candidaturas») o badge discreto.
- Rejilla:
  - una columna en móvil;
  - dos columnas en tablet;
  - tres columnas en escritorio.
- Tarjeta uniforme para todas las candidaturas:
  - foto cuadrada o circular de tamaño fijo;
  - avatar predeterminado con silueta `User` si no hay `imageUrl`;
  - nombre completo con `break-words` y sin truncado agresivo;
  - indicador de posición `Posición N` en badge discreto;
  - misma altura, mismo padding, misma jerarquía y mismo tamaño de foto para
    todas las candidaturas.
- La foto usa `alt` con el nombre del candidato. El avatar de respaldo es
  decorativo (`aria-hidden`).
- No se muestran partido, programa, biografía ni botones de voto individuales:
  esos datos no existen en el contrato y la selección pertenece al flujo de
  votación existente.
- Estado vacío: se conserva el `EmptyState` actual con el texto de ausencia de
  candidaturas, sin dejar un hueco desorganizado.

### 9.2. Resultados

- No se implementa una vista de resultados en esta tarea.
- El acceso se limita a la acción «Ver resultados» de la tarjeta D, con la ruta
  existente.
- La condición sigue siendo `currentStatus === 'PUBLISHED'`.
- No se muestran datos de resultados, gráficos ni estadísticas en el detalle.
- La página de resultados actual sigue siendo el destino provisional existente;
  no se modifica su contenido ni su contrato.

---

## 10. Información adicional y condiciones electorales

Se propone una sección discreta «Condiciones de votación», de menor
protagonismo que la información general:

| Condición | Disponibilidad | Presentación |
| --- | --- | --- |
| Periodo habilitado para votar | `startDate`/`startTime` y `endDate`/`endTime` | Frase breve con inicio y cierre, o referencia a las tarjetas de información. |
| Voto en blanco | `blankVoteEnabled` | «Habilitado» si es `true`; «No habilitado» si es `false`. |
| Modalidad de participación | No disponible | Omitir. No inventar. |
| Otras condiciones | No disponibles | Omitir. No inventar. |

Reglas:

- Iconos pequeños y textos breves.
- No usar el mismo tamaño ni el mismo peso visual que la tarjeta de
  participación.
- Si `blankVoteEnabled` es `false`, no se presenta la opción como disponible; se
  indica explícitamente que no está habilitada, conservando la información que
  hoy muestra la tarjeta de detalle.
- Si no hay condiciones adicionales, la sección sigue siendo útil con el periodo
  y el voto en blanco; no se deja una sección vacía.
- No se añade un aviso de privacidad nuevo salvo que producto lo solicite; la
  confirmación de voto registrado ya comunica que no se revela el contenido.

---

## 11. Propuesta responsive

### 11.1. Escritorio (>= 1024 px)

- Barra superior con «Volver» a la izquierda y «Guía de usuario» a la derecha.
- Encabezado con título y badge; el texto ocupa un ancho legible de 65–75
  caracteres.
- Tarjeta de participación a ancho completo.
- Información general en cuatro columnas.
- Candidaturas en tres columnas.
- Condiciones en una tarjeta de ancho completo o dos columnas internas.
- El contenedor conserva el ancho máximo actual; no se estira a pantallas
  grandes.

### 11.2. Tablet (640–1023 px)

- Barra superior en una fila; si el texto no cabe, los botones se envuelven sin
  ocultarse.
- Encabezado apilado.
- Participación a ancho completo.
- Información en dos columnas.
- Candidaturas en dos columnas.
- Condiciones apiladas o en dos columnas.

### 11.3. Móvil (< 640 px)

- Barra superior con ambos botones visibles; «Volver» y «Guía de usuario» pueden
  ocupar todo el ancho o envolverse.
- Título principal de 28–30 px, con `break-words`.
- Descripción con altura de línea cómoda y sin desbordamiento.
- Tarjeta de participación a ancho completo.
- Información en una columna, o dos solo si el contenido cabe sin comprimirse.
- Candidaturas en una sola columna.
- Botones de acción con altura mínima de 44 px y ancho completo cuando sean
  primarios.
- Código de elección con `break-all` y tipografía monoespaciada.
- Nombres de candidatos con `break-words`; no se usa truncado que oculte
  información esencial.
- Sin desplazamiento horizontal.

### 11.4. Reglas transversales

- Usar los breakpoints existentes de Tailwind (`sm`, `md`, `lg`).
- No ocultar la guía, el botón de volver, el voto ni los resultados por falta de
  espacio.
- No depender de hover para acceder a información o acciones.
- Respetar `prefers-reduced-motion` ya configurado globalmente.

---

## 12. Componentes existentes que pueden reutilizarse

| Recurso | Uso propuesto |
| --- | --- |
| `Card` | Contenedores de participación, información, candidaturas y condiciones. |
| `Badge` | Estado oficial, posición de candidatura y conteos discretos. |
| `Button` | Acciones primarias y secundarias; reintentos. |
| `Alert` | Error de detalle y error de participación. |
| `Note` | Verificación de participación, avisos de estado no votable y condiciones. |
| `EmptyState` | Ausencia de candidaturas. |
| `Skeleton` / `SkeletonText` | Esqueleto del encabezado, participación, información y candidaturas. |
| `formatDateTime` | Fechas y horas de inicio/cierre y participaciones futuras. |
| `formatLongDateTime` | Fecha de cierre destacada en la tarjeta A, si se desea formato largo. |
| `routeTo` | Construcción de rutas de voto y resultados. |
| `ROUTES` | Destinos existentes, sin cambios. |
| `ELECTION_STATUS_BADGE_META` | Etiqueta, variante y punto del estado oficial. |
| `ELECTION_STATUS_LABELS` | Texto de estado cuando se necesite una etiqueta plana. |
| `canVoteInElection` | Regla única para mostrar «Votar». |
| `isElectionResultsAvailable` | Regla única para mostrar resultados. |
| `ElectorParticipationIndicator` | Referencia para el tratamiento visual de participación; no se usa directamente con `ElectionDetail` sin adaptación. |
| `ElectorActiveElectionCard` | Referencia de jerarquía para estado de participación y fecha de cierre. |
| `ElectorElectionCard` | Referencia de anatomía de tarjeta y acciones del listado. |
| `ElectorMetricCard` | Referencia para tiles de icono y tono; no se reutiliza directamente para fechas. |
| `cn` | Composición de clases condicionales. |

No se reutilizan `DataTable`, `Tabs` ni `Pagination`: no aportan valor a esta
página y añadirían complejidad innecesaria.

---

## 13. Archivos que probablemente deberán modificarse

### 13.1. Archivos existentes

| Archivo | Cambio previsto |
| --- | --- |
| `src/pages/elector/ElectorElectionPage.tsx` | Composición de la vista; el `h1` genérico se sustituye por el encabezado de la elección; se conserva el caso sin `id`/`user`. |
| `src/modules/elections/components/ElectorElectionDetailView.tsx` | Nueva composición, esqueleto alineado con la nueva jerarquía y separación entre error de detalle y error de participación. |
| `src/modules/elections/components/ElectorElectionDetailCard.tsx` | Reorganización en cuadrícula informativa o sustitución por el componente de información general. |
| `src/modules/elections/components/ElectorElectionActions.tsx` | Separación entre navegación superior y tarjeta de participación; conservación exacta de las condiciones de acción. |
| `src/modules/elections/components/ElectorElectionCandidacies.tsx` | Tarjetas uniformes, conteo y ajustes responsive. |
| `src/modules/elections/election.constants.ts` | Textos de presentación del detalle, descriptores de estado y condiciones, si se centralizan aquí. No se tocan las reglas de negocio. |
| `src/modules/elections/components/index.ts` | Exportación de los componentes nuevos o reorganizados. |
| `src/modules/elections/index.ts` | Exportaciones públicas del módulo, si cambian. |

### 13.2. Componentes nuevos probables

| Archivo | Responsabilidad |
| --- | --- |
| `ElectorElectionDetailHeader.tsx` | Etiqueta de contexto, estado, título, descripción y código. |
| `ElectorElectionParticipationCard.tsx` | Resolver visualmente los escenarios A/B/C/D y los estados adicionales. |
| `ElectorElectionInfoGrid.tsx` | Cuatro tarjetas de información general. |
| `ElectorElectionConditions.tsx` | Condiciones de votación disponibles. |
| `ElectorElectionDetailSkeleton.tsx` | Esqueleto específico de la nueva jerarquía, si no se mantiene dentro de la vista. |
| `elector-election-detail.constants.ts` | Copys, iconos y metadatos de presentación del detalle, si no se añaden a `election.constants.ts`. |

La decisión entre crear un archivo de constantes separado o ampliar
`election.constants.ts` debe tomarse al implementar, evitando duplicar
vocabulario y manteniendo el módulo cohesionado.

### 13.3. Archivos que no deben modificarse

- `src/modules/elections/hooks/useElectionDetail.ts`
- `src/modules/elections/hooks/useElectionParticipation.ts`
- `src/modules/elections/services/election.service.ts`
- `src/modules/elections/mappers/election.mapper.ts`
- `src/modules/elections/types/election.types.ts`
- `src/modules/elections/types/election.dto.ts`
- `src/routes/index.tsx`
- `src/shared/config/constants.ts` (salvo que ya exista el destino; no se crean rutas)
- `src/shared/components/ui/*`
- `src/index.css`
- `package.json`

---

## 14. Datos no disponibles y limitaciones encontradas

1. **Fecha y hora de participación:** no están en la respuesta de
   `POST /electors/{id}/has-voted` ni en `ElectionDetail`. Solo el listado de
   historial incluye `participationDate`. No se mostrará en esta tarea.
2. **Modalidad de participación:** no existe en el contrato. No se inventará.
3. **Otras condiciones electorales:** no existen más allá de `blankVoteEnabled`,
   las fechas y el estado.
4. **Resultados:** no hay datos de resultados en el detalle; solo la ruta
   existente. El detalle no mostrará gráficos ni cifras.
5. **Estado `FINALIZED`:** no existe. Se interpreta «finalizada» como `CLOSED`.
6. **Cantidad de electores registrados:** `registeredVoters` es opcional en el
   DTO y el mapper usa `0` como fallback; no se puede distinguir ausencia de
   cero sin cambiar el contrato.
7. **Fotografías de candidatos:** `imageUrl` es opcional; la vista debe usar el
   avatar de respaldo.
8. **Posición de candidatura:** disponible como `positionNumber`; no hay otro
   identificador visible.
9. **Partido, programa o biografía:** no están en `CandidacyDTO`; no se
   muestran.
10. **Cantidad total de candidaturas:** se deriva de `candidacies.length`; no
    hay campo de conteo independiente. Si en el futuro el endpoint devolviera
    candidaturas paginadas, el conteo podría ser parcial.
11. **Estado desconocido:** el mapper actual normaliza valores desconocidos a
    `PENDING`; la UI no recibe un estado arbitrario. Si se cambia el mapper en
    el futuro, la vista debe tratar el desconocido de forma neutral y no
    votable.
12. **Historial de estados:** existe en el modelo, pero no se muestra en la
    vista actual del votante; no se añade para no ampliar el alcance.

---

## 15. Riesgos, dependencias y consideraciones de accesibilidad

### 15.1. Riesgos

| Riesgo | Impacto | Mitigación |
| --- | --- | --- |
| Alterar sin querer las condiciones de voto o resultados | Alto | Reutilizar `canVoteInElection` e `isElectionResultsAvailable`; no reimplementar reglas. |
| Duplicar el vocabulario de estados | Medio | Usar `ELECTION_STATUS_BADGE_META` como base y un descriptor contextual, no un segundo sistema de colores. |
| Introducir colores fuera del sistema | Medio | Usar solo tokens existentes; no añadir hex, fuentes ni dependencias. |
| Etiqueta «Volver a elecciones» con destino `/portal` | Medio | Documentar la discrepancia; conservar el destino actual o confirmar el cambio con producto. |
| `registeredVoters` ausente mostrado como `0` | Bajo | Documentar la limitación; no inferir que la elección no tiene electores. |
| Imágenes de candidatos rotas o lentas | Bajo | Avatar de respaldo; `alt` correcto; carga diferida si se considera necesario. |
| Muchas candidaturas | Bajo | Rejilla fluida y una columna en móvil; sin paginación nueva. |
| Descripciones largas o códigos extensos | Bajo | `break-words`, `break-all`, ancho de lectura y altura de línea cómoda. |
| Resultados en página placeholder | Medio | Mantener el enlace solo con `PUBLISHED`; no prometer contenido de resultados en el detalle. |
| Sin runner de tests | Bajo | Verificación con formato, lint, build y revisión manual de la matriz de estados. |

### 15.2. Dependencias y decisiones pendientes

- Confirmación de producto sobre la etiqueta y el destino de «Volver».
- Confirmación sobre el uso literal de los colores de estado de la
  especificación o la conservación de los badges oficiales.
- Confirmación sobre el tratamiento de `registeredVoters = 0`.
- Confirmación sobre si existe una modalidad de participación que deba mostrarse
  como texto institucional fijo (no está en el contrato).
- Confirmación sobre si se autoriza una consulta adicional para la fecha de
  participación; por defecto no se hará.
- Confirmación sobre el contenido futuro de la página de resultados; fuera del
  alcance de esta tarea.

### 15.3. Accesibilidad

- Un solo `h1` por página: el nombre de la elección cuando el detalle está
  cargado; «Elección» como fallback en carga/error.
- Encabezados de sección `h2` para participación, información, candidaturas y
  condiciones; sin saltos de nivel.
- Barra superior dentro de un `<nav>` con nombre accesible.
- Enlaces para navegar y botones para acciones; no usar `div` interactivos.
- Foco visible con `ring-primary-500`; no eliminar `outline` sin alternativa.
- `role="status"` para carga y confirmación de participación; `role="alert"`
  para errores.
- Estado comunicado con texto + icono + color, nunca solo color.
- Fotos con `alt`; avatares decorativos ocultos a tecnologías de asistencia.
- Objetivos táctiles de 44 × 44 px en acciones principales; mínimo 24 px en
  controles densos.
- Textos largos con `break-words` y contenedores `min-w-0`.
- Respeto de `prefers-reduced-motion` ya configurado.
- Etiqueta de cantidad de candidaturas y posición legible por lectores de
  pantalla.

### 15.4. Verificación futura

- `npm run format`
- `npm run lint`
- `npm run build`
- Revisión manual de la matriz de estados con datos reales o mockeados.
- Revisión en anchos 320, 375, 768 y 1024 px.
- Recorrido completo con teclado y foco visible.
- Revisión de textos largos, sin descripción, sin foto, sin candidaturas,
  muchas candidaturas y resultados publicados.
- Comprobación de que «Votar» no aparece después de votar y de que
  «Ver resultados» solo aparece en `PUBLISHED`.

---

## 16. Confirmación de que no se requieren cambios en contratos ni reglas de negocio

- No se modifican endpoints ni query params.
- No se modifican DTOs, mappers, servicios ni hooks.
- No se añaden llamadas HTTP nuevas.
- No se modifican las reglas:
  - voto: `currentStatus === 'ACTIVE' && !hasVoted`;
  - resultados: `currentStatus === 'PUBLISHED'`.
- No se modifican rutas ni destinos existentes.
- No se modifica la autenticación, autorización ni el layout global.
- No se altera el flujo de votación ni la página de resultados.
- No se elimina información ni acciones actuales.
- Los únicos datos nuevos son derivados de campos ya presentes
  (`candidacies.length`).
- La implementación futura será exclusivamente de presentación y composición.

---

## 17. Criterios de aceptación del plan

- [x] Página, ruta, componentes, hooks, servicios, mapper y tipos investigados.
- [x] Funcionalidades y datos actuales inventariados.
- [x] Especificación visual comparada con la implementación real.
- [x] Skill `impeccable` localizada y referencias aplicables leídas.
- [x] Jerarquía y distribución propuestas.
- [x] Escenarios A, B, C y D contemplados, además de estados adicionales.
- [x] Información general reorganizada.
- [x] Candidaturas y resultados contemplados sin alterar el flujo de voto.
- [x] Condiciones de votación contempladas.
- [x] Diseño responsive definido para escritorio, tablet y móvil.
- [x] Componentes reutilizables y archivos probablemente afectados
      identificados.
- [x] Datos ausentes y limitaciones documentados.
- [x] Riesgos, dependencias y accesibilidad considerados.
- [x] Confirmado que no se requieren cambios de contrato ni de reglas de
      negocio.
- [x] Documento guardado en `plans/tarea-245-redisenar-detalle-eleccion-votante.md`.
- [x] Sin cambios de código ni implementación del rediseño.

---

## 18. Dudas que requieren confirmación del usuario

1. **Destino de «Volver»:** ¿se mantiene `/portal` (destino actual) o se
   autoriza cambiarlo a `/portal/history` para que la etiqueta «Volver a
   elecciones» sea literal? La propuesta conserva `/portal`.
2. **Badges de estado:** ¿se conservan las etiquetas y variantes oficiales con
   un descriptor contextual, o se adopta el mapeo literal de la especificación
   (verde para `ACTIVE`, azul para `PUBLISHED`) aunque difiera del listado?
3. **`registeredVoters = 0`:** ¿se muestra `0`, se muestra «No disponible» o se
   oculta la tarjeta? La propuesta conserva el valor actual.
4. **Modalidad de participación:** al no existir en el contrato, ¿se omite
   (propuesta) o producto confirma un texto institucional fijo?
5. **Fecha de participación:** al no estar disponible en el detalle, ¿se omite
   (propuesta) o se autoriza una consulta adicional al historial?
6. **Página de resultados:** se mantiene el enlace a la ruta placeholder actual.
   ¿Se confirma que no debe mostrarse ningún resumen de resultados en el
   detalle?
