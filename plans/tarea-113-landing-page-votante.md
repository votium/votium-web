# Tarea 113 — Landing page del votante

> Planificación de la vista de inicio del portal del votante (`/portal`).
> Esta tarea **no implementa código**: solo documenta la investigación, la
> propuesta de organización y los cambios previstos.

---

## 1. Diagnóstico de la estructura actual

### 1.1. Portal del votante

- La landing actual es `src/pages/elector/ElectorLandingPage.tsx`. Hoy es un
  `PagePlaceholder` con el título «Elector landing» y un enlace provisional a la
  guía de usuario (`ROUTES.protected.elector.guide`).
- La ruta índice `/portal` está registrada en `src/routes/index.tsx` dentro de
  `ElectorLayout`, con `AuthGuard` para el rol `ELECTOR`.
- `ElectorLayout` ya aporta:
  - `<main id="main-content">` con `tabIndex={-1}`,
  - `SkipLink`,
  - navegación de escritorio y `ElectorDrawer` en móvil,
  - `UserMenu` con el nombre/correo del usuario autenticado.
- La navegación del votante (`src/shared/components/layouts/elector-nav.ts`)
  contiene: Inicio, Historial de votaciones, Guía de usuario y Resultados.
- El contenedor principal usa `max-w-5xl`, por lo que la landing debe
  organizarse dentro de ese ancho y con padding consistente.

### 1.2. Autenticación y usuario actual

- El usuario autenticado se obtiene con `useAuth()` (`src/shared/hooks/useAuth.ts`),
  que lee `user` y `status` desde `useAuthStore`.
- `AuthUser` (`src/shared/types/auth.types.ts`) expone:
  - `id` y `role` obligatorios,
  - `name` y `email` opcionales.
- `SessionRestorer` restaura la sesión del votante mediante
  `electorGetCurrentUser()` (`GET /api/v1/auth/electors/me`) y guarda el usuario
  en el store. No hace falta crear otra fuente de usuario.
- `UserMenu` ya usa `user.name ?? user.email ?? 'Usuario'`; la landing debe
  seguir la misma estrategia de fallback.

### 1.3. Módulo de elecciones y patrones existentes

- El módulo `src/modules/elections` ya contiene toda la lógica del votante:
  - detalle de elección (`ElectorElectionDetailView`, `ElectorElectionDetailCard`,
    `ElectorElectionActions`),
  - historial (`ElectorHistoryView`, `ElectorHistoryCard`),
  - tipos DTO/dominio, mapper, servicios y hooks.
- Los hooks del proyecto **no usan TanStack Query** (no está instalado). Siguen
  el patrón `useState` + `useEffect` + `normalizeError` + `reloadKey`, como
  `useElectionParticipation` y `useElectionDetail`.
- Los servicios usan `apiClient` y concentran los endpoints en
  `API_ENDPOINTS` (`src/shared/config/constants.ts`).
- Los estados de elección se resuelven con `ElectionStatusKey` y
  `ELECTION_STATUS_BADGE_META` (`src/modules/elections/election.constants.ts`).
- La regla actual para habilitar el voto está en
  `ElectorElectionActions.tsx`:
  `currentStatus === 'ACTIVE' && participation !== null && !participation.hasVoted`.
- La navegación al voto usa `ROUTES.protected.elector.electionVote`
  (`/portal/elections/:electionId/vote`).
- El detalle usa `ROUTES.protected.elector.election` (`/portal/elections/:id`).

### 1.4. Rutas y destinos existentes

| Destino            | Ruta                                 | Estado                                        |
| ------------------ | ------------------------------------ | --------------------------------------------- |
| Inicio del votante | `/portal`                            | Existe; hoy es placeholder                    |
| Detalle            | `/portal/elections/:id`              | Existe                                        |
| Votar              | `/portal/elections/:electionId/vote` | Existe                                        |
| Guía de usuario    | `/portal/guide`                      | Existe (`ElectorGuidePage`)                   |
| Historial          | `/portal/history`                    | Existe                                        |
| Reglamento         | Variable de entorno                  | URL externa vía `VITE_ELECTOR_REGULATION_URL` |

### 1.5. Componentes visuales reutilizables

- `Card`, `CardTitle`, `CardDescription`, `CardContent`.
- `Badge` con variantes semánticas y `dot`.
- `Alert` para errores y `Note` para información contextual.
- `EmptyState` para ausencia de datos.
- `Skeleton` y `SkeletonText` para carga.
- `Progress` para porcentajes (ya usado en el dashboard administrativo).
- `Button` y enlaces estilizados como botón.
- `PageHeader`/layout existentes; no se toca el layout.
- Iconos de `lucide-react` (`Vote`, `CalendarClock`, `BookOpen`,
  `ExternalLink`, `CheckCircle2`, etc.).

### 1.6. Observaciones de la investigación

- **No existe** un endpoint de resumen de próximas elecciones en el frontend ni
  una referencia a `/api/v1/electors/me/participation` o
  `/api/v1/electors/me/elections/upcoming`.
- **No existe** una URL de reglamento electoral en `src`, `docs`, `public`,
  `.env.example` ni en los planes existentes. El usuario indicó configurarla
  mediante variable de entorno, no hardcodearla.
- **Sí existe** la página de guía de usuario, por lo que el centro de ayuda puede
  apuntar a `/portal/guide` sin crear contenido nuevo.
- **La captura de referencia ya está disponible** en
  `public/ChatGPT Image Nov 15, 2026, 05_42_11 PM.png`. Muestra un tema oscuro;
  el portal actual no tiene modo oscuro implementado, así que se toma como
  referencia de jerarquía y composición, no de paleta.
- El endpoint de elecciones activas se confirmó como `ACTIVE` únicamente. El
  ejemplo con `CREATED` era ilustrativo y no representa el contrato real.

---

## 2. Propuesta de organización de la landing

### 2.1. Lectura de la captura y dirección visual

La skill `impeccable` se aplica en modo **Operate**: la persona votante entra a
resolver una tarea concreta, no a explorar. La pantalla debe ser clara, de baja
densidad y con una acción principal evidente.

Decisiones a partir de la captura:

- **Jerarquía:** saludo compacto → tarjeta de elección activa dominante →
  métricas secundarias en dos columnas → información de interés como lista de
  filas.
- **Primer viewport:** debe mostrar el saludo y la tarjeta de elección con la
  acción de participación; las métricas y la información quedan después.
- **Tarjeta protagonista:** estado en la esquina superior derecha, nombre grande,
  bloque de participación con separadores, cierre de votaciones y CTA primario a
  ancho completo.
- **Métricas:** números grandes con `tabular-nums`, icono y descripción corta.
- **Información de interés:** filas clicables de ancho completo, con icono,
  título, subtítulo y chevron.
- **Tema:** la captura es oscura, pero el portal solo tiene tema claro y no hay
  tokens de modo oscuro. Se implementa con las superficies, bordes y colores
  existentes; no se copia el fondo negro ni el azul brillante del CTA. El botón
  usa la variante primaria del sistema.
- **Vocabulario:** se usa «Elecciones activas» y el estado «Activa», coherentes
  con la app y `ELECTION_STATUS_BADGE_META`, aunque la captura diga «Elecciones
  actuales» y «En curso».
- **Copy:** no se inventan datos como periodos académicos; solo se usan campos
  del contrato (`name`, `description`, `electionCode`, fechas y estado).

### 2.2. Estructura semántica

```text
ElectorLandingPage
└── ElectorLandingView
    ├── ElectorWelcome               (h1 «¡Hola, …!» + subtítulo)
    ├── ElectorActiveElectionsSection (h2 «Elecciones activas»)
    │   ├── ElectorActiveElectionCard (h3 por elección)
    │   ├── EmptyState (sin elecciones)
    │   └── Alert + Reintentar (error)
    ├── ElectorMetricsSection
    │   ├── ElectorUpcomingElectionsMetric (h3 «Próximas elecciones»)
    │   └── ElectorParticipationMetric (h3 «Tu participación»)
    └── ElectorInformationOfInterest (h2 «Información de interés»)
        ├── Reglamento electoral (enlace externo vía variable de entorno)
        └── Centro de ayuda (enlace interno a /portal/guide)
```

- Un solo `h1`: el saludo de bienvenida.
- Las secciones usan `h2`; las tarjetas de elección y las métricas usan `h3`.
- No se añaden landmarks adicionales: el `<main>` lo aporta `ElectorLayout`.

### 2.3. Distribución responsive propuesta

- **Móvil:** columna única. Bienvenida → elecciones activas → métricas →
  información de interés.
- **Tablet (`sm`):** la tarjeta de elección sigue a ancho completo; las dos
  métricas pasan a dos columnas, como en la captura.
- **Escritorio:** se mantiene la composición apilada dentro de `max-w-5xl`; no se
  divide en una rejilla de 3 columnas para no reducir el protagonismo de la
  tarjeta. Las métricas conservan dos columnas y la información de interés ocupa
  el ancho completo.
- Si hay varias elecciones activas, se apilan con `space-y-4`; cada una conserva
  el mismo patrón de tarjeta.
- Espaciado con la escala existente (`space-y-6`/`space-y-8`, `gap-4`/`gap-6`),
  sin valores arbitrarios.
- Las tarjetas usan borde y superficie del sistema, no sombras decorativas.

### 2.4. Bienvenida personalizada

- Texto principal: `¡Hola, {displayName}!`
- Texto secundario: `Bienvenido a tu espacio de votación universitaria.`
- `displayName = user?.name ?? user?.email ?? 'votante'`.
- No se divide el nombre ni se asume un campo `firstName`: el backend solo
  garantiza `name` como cadena opcional.
- Si el nombre es muy largo, se permite el ajuste de línea sin truncar el saludo.

### 2.5. Tarjeta de elección activa

Composición tomada de la captura:

- `Card` a ancho completo, con padding `p-5 sm:p-6`.
- Cabecera: título de la elección a la izquierda y `Badge` de estado a la
  derecha. El título es un enlace al detalle.
- Bajo el título: `description` (máximo dos líneas) y, si aporta, `electionCode`
  como texto secundario.
- Bloque de participación separado por bordes: icono, etiqueta «Estado de
  participación» y valor «Pendiente de votar» o «Ya participaste».
- Línea de cierre: «Cierre de votaciones: {fecha larga}».
- CTA primario a ancho completo: «Participar en la votación»; navega a
  `/portal/elections/:electionId/vote`.
- Si `hasVoted === true`, no se muestra CTA; el enlace del título sigue
  permitiendo ver el detalle.
- `formatLongDateTime` se añade a `src/shared/utils/formatters.ts` con
  `Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeStyle: 'short' })`;
  `formatDateTime` no cambia.

Contenido propuesto, usando solo campos del contrato:

| Elemento              | Fuente                                         |
| --------------------- | ---------------------------------------------- |
| Nombre                | `name`                                         |
| Código (secundario)   | `electionCode`                                 |
| Descripción           | `description` (máximo 2 líneas)                |
| Estado de la elección | `currentStatus` + `ELECTION_STATUS_BADGE_META` |
| Estado del votante    | `hasVoted`                                     |
| Cierre de votaciones  | `endDate` + `endTime` con `formatLongDateTime` |
| Acción principal      | «Participar en la votación», si aplica         |
| Acción secundaria     | Título enlazado al detalle                     |

Reglas de presentación:

- El endpoint devuelve únicamente elecciones `ACTIVE`; el estado visible será
  «Activa». Se mantiene el render defensivo de otros estados por si el contrato
  cambia, pero no se diseña la pantalla alrededor de `CREATED`.
- `hasVoted === true` → «Ya participaste»; sin CTA.
- `hasVoted === false` y `currentStatus === 'ACTIVE'` → «Pendiente de votar» y
  CTA «Participar en la votación».
- La habilitación reutiliza la regla existente
  `currentStatus === 'ACTIVE' && hasVoted === false`; no se inventa otra.
- No se realiza una petición `has-voted` por tarjeta: el nuevo endpoint ya
  entrega `hasVoted`.
- No se ordenan las elecciones en cliente salvo que el backend lo indique; se
  respeta el orden de la respuesta.
- `participantsCount`, `registeredVotersCount` y `participationPercentage`
  forman parte del contrato, pero **no se muestran**: la captura no los incluye y
  el requisito solo pide estado de participación y cierre.
- Si `description` o `electionCode` vienen vacíos, se omite el bloque
  correspondiente sin dejar espacios vacíos.

### 2.6. Métrica de próximas elecciones

- Tarjeta con icono `CalendarClock`, número y descripción «Programadas».
- El número sale exclusivamente de `upcomingElectionsSummary`.
- No se calcula desde las elecciones activas ni desde el historial.
- No hay petición HTTP ni estado de carga/error para esta tarjeta.
- Formato: dos dígitos (`02`) y `tabular-nums`; la captura confirma este
  tratamiento.

### 2.7. Métrica de participación

- Hook independiente que consulta `GET /api/v1/electors/me/participation`.
- Tarjeta con icono `Vote`/`BarChart3`, número formateado a dos dígitos y
  descripción «Elecciones completadas».
- El número visible es `participatedElections`.
- `activeElections` y `participation` se conservan en el modelo, pero no se
  muestran por defecto. `participation` es un porcentaje y no debe usarse como
  cantidad de elecciones.
- El componente `Progress` no se usa: la captura solo muestra el número y el
  requisito pide la cantidad de elecciones completadas.

### 2.8. Información de interés

Sección con dos filas enlazadas, de ancho completo, con icono, título, subtítulo
y `ChevronRight`:

1. **Reglamento electoral**
   - URL externa configurada mediante `VITE_ELECTOR_REGULATION_URL`.
   - Se expone como `electorRegulationUrl` en `src/shared/config/env.config.ts`
     y se declara en `.env.example` y `src/shared/config/env.d.ts`.
   - Si la variable tiene valor: enlace externo con `target="_blank"`,
     `rel="noreferrer noopener"` y aviso accesible de que abre en otra pestaña.
   - Si la variable está vacía: fila no interactiva con texto «Enlace no
     disponible»; nunca se renderiza un enlace muerto ni una URL inventada.
   - Subtítulo: «Consulta las normas de votación» (tono de la captura, sin
     inventar contenido normativo).

2. **Centro de ayuda**
   - Enlace interno a `/portal/guide`.
   - Reutiliza `ElectorGuidePage`, que ya explica los pasos para votar.
   - Subtítulo: «Guía paso a paso para votar»; es literal respecto al contenido
     existente y evita prometer un FAQ que no existe.
   - No se crea una ruta ni contenido nuevo.

---

## 3. Componentes existentes que se reutilizan

| Necesidad                  | Recurso existente                                                            |
| -------------------------- | ---------------------------------------------------------------------------- |
| Usuario autenticado        | `useAuth()` y `AuthUser`                                                     |
| Layout, header, navegación | `ElectorLayout`, `PageHeader`, `ElectorDrawer`                               |
| Título de página y foco    | `usePage()`                                                                  |
| Superficie de tarjetas     | `Card`, `CardTitle`, `CardDescription`                                       |
| Estado de elección         | `Badge` + `ELECTION_STATUS_BADGE_META`                                       |
| Errores                    | `Alert` + `Button` («Reintentar»)                                            |
| Vacío                      | `EmptyState`                                                                 |
| Carga                      | `Skeleton`, `SkeletonText`                                                   |
| Fechas                     | `formatDateTime`; `formatLongDateTime` (nuevo) para el cierre                |
| Navegación parametrizada   | `ROUTES` y `routeTo`                                                         |
| URL externa                | `envConfig.electorRegulationUrl` (`VITE_ELECTOR_REGULATION_URL`)             |
| Iconografía                | `lucide-react`                                                               |
| Regla de voto              | Condición existente de `ElectorElectionActions`                              |
| Guía de usuario            | `ROUTES.protected.elector.guide` / `ElectorGuidePage`                        |
| Patrón de hook de consulta | `useElectionParticipation`, `useElectionDetail`, `useDashboardQuery`         |
| Patrón de tarjeta métrica  | `DashboardSummary.StatCard` (referencia visual, no importable entre módulos) |

---

## 4. Componentes y funcionalidades nuevas

| Archivo propuesto                                                     | Responsabilidad                                                    |
| --------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `src/modules/elections/components/ElectorLandingView.tsx`             | Composición y rejilla responsive de la landing.                    |
| `src/modules/elections/components/ElectorWelcome.tsx`                 | Saludo personalizado y subtítulo.                                  |
| `src/modules/elections/components/ElectorActiveElectionsSection.tsx`  | Sección, hook, estados de carga/error/vacío y listado de tarjetas. |
| `src/modules/elections/components/ElectorActiveElectionCard.tsx`      | Tarjeta de elección con estado, participación, cierre y acciones.  |
| `src/modules/elections/components/ElectorMetricCard.tsx`              | Tarjeta presentacional de métrica (icono, número, descripción).    |
| `src/modules/elections/components/ElectorUpcomingElectionsMetric.tsx` | Métrica estática de próximas elecciones.                           |
| `src/modules/elections/components/ElectorParticipationMetric.tsx`     | Métrica de participación con su propio loading/error/reintento.    |
| `src/modules/elections/components/ElectorInformationOfInterest.tsx`   | Sección de reglamento y centro de ayuda.                           |
| `src/modules/elections/hooks/useElectorUpcomingElections.ts`          | Consulta de elecciones activas disponibles.                        |
| `src/modules/elections/hooks/useElectorParticipationSummary.ts`       | Consulta del resumen de participación.                             |
| `src/modules/elections/elector-landing.constants.ts`                  | Mock `upcomingElectionsSummary` y metadatos de la landing.         |

Notas:

- `ElectorMetricCard` es un componente presentacional local. No se extrae el
  `StatCard` privado del dashboard para no ampliar el alcance con un refactor
  global; si se decide unificar, la evolución natural sería moverlo a
  `shared/components/ui`.
- La lógica de habilitación del voto debería centralizarse en un helper de
  `election.constants.ts` (por ejemplo, `canVoteInElection(currentStatus,
hasVoted)`) y reutilizarse en `ElectorElectionActions` y en la landing. Es un
  cambio pequeño y evita duplicar la regla de negocio.

---

## 5. Integración prevista con los endpoints

### 5.1. `GET /api/v1/electors/me/elections/upcoming`

- Añadir a `API_ENDPOINTS.electors`:
  `upcomingElections: '/api/v1/electors/me/elections/upcoming'`.
- La respuesta esperada es un **array plano** (sin envelope).
- DTO propuesto:

```ts
export interface ElectorUpcomingElectionDTO {
  id: string
  electionCode: string
  name: string
  description: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  currentStatus: string
  blankVoteEnabled: boolean
  createdAt: string
  participantsCount: number
  registeredVotersCount: number
  participationPercentage: number
  hasVoted: boolean
}
```

- Modelo de dominio propuesto:

```ts
export interface ElectorUpcomingElection {
  id: string
  electionCode: string
  name: string
  description: string
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  currentStatus: ElectionStatusKey
  blankVoteEnabled: boolean
  createdAt: Date
  participantsCount: number
  registeredVotersCount: number
  participationPercentage: number
  hasVoted: boolean
}
```

- Mapper: `toElectorUpcomingElection` y `toElectorUpcomingElectionList`.
  - Resolver `currentStatus` con `electionMapper.toStatusKey`.
  - Convertir `createdAt` a `Date`.
  - Mantener `startDate`/`endDate` y horas como strings, igual que el historial.
  - Aplicar valores por defecto defensivos (`0`, `false`, `''`) solo para
    campos numéricos/booleanos opcionales si el backend los omite.
- Servicio: `getElectorUpcomingElections(): Promise<ElectorUpcomingElection[]>`
  usando `apiClient.get<ElectorUpcomingElectionDTO[]>(...)`.
- Hook: `useElectorUpcomingElections()` con `isLoading`, `error`, `reload` y
  protección contra respuestas tardías.
- La sección se alimenta exclusivamente de este endpoint. No se filtra por
  fecha en cliente.
- El contrato confirmado devuelve solo elecciones `ACTIVE` en las que el votante
  puede participar. `currentStatus` se mapea a `ElectionStatusKey` por robustez,
  pero la UI no depende de `CREATED`.

### 5.2. `GET /api/v1/electors/me/participation`

- Añadir a `API_ENDPOINTS.electors`:
  `participation: '/api/v1/electors/me/participation'`.
- Respuesta esperada, objeto plano:

```json
{
  "participatedElections": 3,
  "activeElections": 5,
  "participation": 60
}
```

- DTO y dominio:

```ts
export interface ElectorParticipationSummaryDTO {
  participatedElections: number
  activeElections: number
  participation: number
}

export interface ElectorParticipationSummary {
  participatedElections: number
  activeElections: number
  participation: number
}
```

- Mapper: `toElectorParticipationSummary`.
- Servicio: `getElectorParticipationSummary()`.
- Hook: `useElectorParticipationSummary()` con estados independientes.
- La tarjeta muestra `participatedElections`; no usa `participation` como
  cantidad.

### 5.3. Independencia de bloques

- La sección de elecciones activas y la tarjeta de participación tienen hooks y
  estados separados.
- Un error en `participation` no desmonta ni oculta la lista de elecciones, y
  viceversa.
- La bienvenida, la métrica estática y la información de interés no dependen de
  ninguna petición y se renderizan siempre.

---

## 6. Objeto estático de próximas elecciones

### 6.1. Estructura propuesta

```ts
// src/modules/elections/elector-landing.constants.ts

export interface UpcomingElectionsSummary {
  upcomingElectionsCount: number
}

/**
 * Dato temporal: el endpoint de resumen de próximas elecciones aún no existe.
 * Sustituir este objeto por el resultado del servicio cuando esté disponible.
 * No derivar este valor del endpoint de elecciones activas.
 */
export const upcomingElectionsSummary: UpcomingElectionsSummary = {
  upcomingElectionsCount: 2,
}
```

### 6.2. Ubicación y reemplazo futuro

- Se centraliza en `src/modules/elections/elector-landing.constants.ts` para que
  sea fácilmente localizable y reemplazable.
- La tarjeta recibe el valor por props o lo importa directamente; el resto de la
  landing no conoce el mock.
- Cuando exista el endpoint real, se añadirá el DTO, servicio y hook
  correspondientes y se sustituirá únicamente la fuente del valor.
- No se calcula a partir de `useElectorUpcomingElections`, porque las elecciones
  activas y las próximas programadas son conceptos distintos.

---

## 7. Tratamiento de estados de interfaz

| Bloque                 | Carga                                                       | Error                                                    | Vacío                                                       | Datos                |
| ---------------------- | ----------------------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------- | -------------------- |
| Bienvenida             | No aplica                                                   | No aplica                                                | Fallback de nombre                                          | `useAuth()`          |
| Elecciones activas     | Skeletons de tarjetas + `role="status"` con texto accesible | `Alert` + botón «Reintentar»; solo afecta a esta sección | `EmptyState` «No hay elecciones activas» + acceso a la guía | Tarjetas             |
| Próximas elecciones    | No aplica                                                   | No aplica                                                | No aplica                                                   | Objeto estático      |
| Participación          | Skeleton de la tarjeta + texto accesible                    | `Alert`/mensaje dentro de la tarjeta + «Reintentar»      | No aplica (la respuesta siempre trae contadores)            | Número + descripción |
| Información de interés | No aplica                                                   | No aplica                                                | Reglamento no configurado (sin enlace)                      | Enlaces              |

Reglas adicionales:

- Distinguir «sin elecciones activas» de «error al cargar elecciones».
- No usar un spinner global para toda la página.
- Mantener los datos ya cargados durante un reintento cuando sea posible; si se
  usa `reload`, se puede mostrar el skeleton solo en la sección afectada.
- Los errores de red y de sesión se normalizan con `normalizeError`; para 403/404
  se pueden usar los mensajes existentes de `ERROR_MESSAGES`.
- Accesibilidad:
  - textos de carga con `role="status"` y `sr-only`,
  - errores con `role="alert"`,
  - iconos decorativos con `aria-hidden="true"`,
  - un único `h1` y jerarquía sin saltos,
  - enlaces con nombre accesible y foco visible,
  - acciones principales con tamaño de toque adecuado.

---

## 8. Rutas y destinos de navegación

| Acción                  | Destino                              | Tipo    |
| ----------------------- | ------------------------------------ | ------- |
| Ver detalle de elección | `/portal/elections/:id`              | Interno |
| Votar                   | `/portal/elections/:electionId/vote` | Interno |
| Centro de ayuda         | `/portal/guide`                      | Interno |
| Reglamento electoral    | `VITE_ELECTOR_REGULATION_URL`        | Externo |
| Historial (opcional)    | `/portal/history`                    | Interno |

- «Participar en la votación» se muestra solo si se cumple la misma regla que en
  el detalle: `currentStatus === 'ACTIVE'` y `hasVoted === false`, con la
  participación ya disponible en la respuesta del endpoint.
- No se añaden rutas nuevas ni se modifican las existentes.
- El enlace al reglamento usa la variable de entorno; si no está configurada no
  se renderiza una URL inventada ni un enlace muerto.

---

## 9. Archivos que probablemente deberán modificarse

### Nuevos

- `src/modules/elections/elector-landing.constants.ts`
- `src/modules/elections/hooks/useElectorUpcomingElections.ts`
- `src/modules/elections/hooks/useElectorParticipationSummary.ts`
- `src/modules/elections/components/ElectorLandingView.tsx`
- `src/modules/elections/components/ElectorWelcome.tsx`
- `src/modules/elections/components/ElectorActiveElectionsSection.tsx`
- `src/modules/elections/components/ElectorActiveElectionCard.tsx`
- `src/modules/elections/components/ElectorMetricCard.tsx`
- `src/modules/elections/components/ElectorUpcomingElectionsMetric.tsx`
- `src/modules/elections/components/ElectorParticipationMetric.tsx`
- `src/modules/elections/components/ElectorInformationOfInterest.tsx`

### Modificados

- `src/pages/elector/ElectorLandingPage.tsx` — sustituir el placeholder por la
  composición real, conservando `usePage` y el acceso a la guía.
- `src/shared/config/constants.ts` — añadir los dos endpoints.
- `src/shared/config/env.config.ts` — exponer `electorRegulationUrl`.
- `src/shared/config/env.d.ts` — declarar `VITE_ELECTOR_REGULATION_URL`.
- `.env.example` — documentar `VITE_ELECTOR_REGULATION_URL` (sin valor real).
- `src/shared/utils/formatters.ts` — añadir `formatLongDateTime` para el cierre
  de votaciones con fecha larga, sin alterar `formatDateTime`.
- `src/modules/elections/types/election.dto.ts` — DTOs nuevos.
- `src/modules/elections/types/election.types.ts` — modelos de dominio nuevos.
- `src/modules/elections/types/index.ts` — exports.
- `src/modules/elections/mappers/election.mapper.ts` — mappers nuevos.
- `src/modules/elections/services/election.service.ts` — servicios nuevos.
- `src/modules/elections/services/index.ts` — exports.
- `src/modules/elections/hooks/index.ts` — exports.
- `src/modules/elections/components/index.ts` — exports.
- `src/modules/elections/index.ts` — exports.
- `src/modules/elections/election.constants.ts` — helper de habilitación de voto
  y, si se decide, textos de la landing.
- `src/modules/elections/components/ElectorElectionActions.tsx` — usar el helper
  extraído, sin cambiar el comportamiento.

No se prevén cambios en `src/routes/index.tsx`, `ElectorLayout` ni
`elector-nav.ts`: la landing mantiene la ruta y la navegación actuales.

---

## 10. Riesgos, dependencias y supuestos

### Supuestos confirmados por el usuario y la captura

1. **URL del reglamento.** Se configura con `VITE_ELECTOR_REGULATION_URL`; no se
   hardcodea ni se inventa.
2. **Captura de referencia.** Está en
   `public/ChatGPT Image Nov 15, 2026, 05_42_11 PM.png`. Es oscura y se usa para
   jerarquía y composición; la implementación respeta el tema claro existente.
3. **`currentStatus`.** El endpoint devuelve solo `ACTIVE`; el ejemplo `CREATED`
   era incorrecto. La UI se diseña para elecciones activas.
4. **Formato de métricas.** La captura confirma dos dígitos (`02`, `01`) y
   `tabular-nums`.
5. **Centro de ayuda.** Se reutiliza `/portal/guide` (`ElectorGuidePage`).
6. **Datos adicionales.** La captura no muestra porcentajes ni conteos de
   participantes; no se incluyen en la tarjeta.

No quedan dudas bloqueantes del plan. Solo falta el valor real de la variable de
entorno en cada despliegue para que el enlace al reglamento se muestre activo.

### Riesgos técnicos

- El endpoint de resumen de próximas elecciones no existe: el mock debe quedar
  claramente aislado para evitar que se confunda con datos reales.
- El contrato de los nuevos endpoints aún no está implementado en el frontend;
  pequeños cambios de nombres o de envelope obligarían a ajustar DTO, mapper y
  servicio.
- `hasVoted` evita una petición por tarjeta, pero si el backend no lo devuelve
  siempre habría que reconsiderar la estrategia; no se debe asumir un valor por
  defecto distinto de `false`.
- La extracción del helper de habilitación de voto toca un componente existente;
  debe ser un cambio aditivo y sin alterar el comportamiento actual.
- El uso de fechas `YYYY-MM-DD` + `HH:mm:ss` debe seguir el patrón local de
  `new Date(\`${date}T${time}\`)` para evitar desfases.
- Si `VITE_ELECTOR_REGULATION_URL` no está configurada, el enlace debe quedar
  como fila no interactiva; no romper el render ni exponer valores por defecto.
- La captura es oscura y el portal no tiene modo oscuro. Forzar colores oscuros
  rompería la coherencia; se adapta la composición al tema claro.
- El endpoint puede devolver más de una elección activa. La composición apilada
  debe soportarlo sin asumir una sola tarjeta.
- No hay runner de tests en el proyecto; la verificación se limitará a
  `npm run format`, `npm run lint` y `npm run build`, además de comprobaciones
  manuales de teclado, foco y responsive.

### Dependencias

- Valor de `VITE_ELECTOR_REGULATION_URL` en cada entorno.
- Contrato implementado de `GET /api/v1/electors/me/elections/upcoming` y
  `GET /api/v1/electors/me/participation`.
- Validación visual final con la captura, ya incorporada como referencia.

---

## 11. Criterios de aceptación del plan

- [x] Estructura actual del portal y landing investigadas.
- [x] Patrones y componentes reutilizables identificados.
- [x] Integración de ambos endpoints documentada.
- [x] Objeto estático de próximas elecciones definido y ubicado.
- [x] Destinos de navegación identificados.
- [x] Estados de carga, error y vacío contemplados por bloque.
- [x] Archivos afectados identificados.
- [x] Captura de referencia revisada y traducida a decisiones de diseño.
- [x] URL del reglamento resuelta mediante variable de entorno.
- [x] Contrato `ACTIVE` y formato de métricas confirmados.
- [x] Supuestos, dependencias y riesgos documentados.
- [x] Documento guardado en `plans/tarea-113-landing-page-votante.md`.
- [x] Sin implementación ni modificación de código funcional.

---

## 12. Verificación prevista para la implementación

1. `npm run format`
2. `npm run lint`
3. `npm run build`
4. Comprobación manual:
   - `/portal` saluda con el nombre del usuario autenticado;
   - las elecciones activas respetan el orden del backend;
   - «Votar» solo aparece cuando la regla existente lo permite;
   - un error de participación no oculta las elecciones;
   - un error de elecciones no oculta las métricas;
   - el estado vacío se muestra sin elecciones;
   - la navegación a detalle y guía funciona;
   - el reglamento abre en pestaña nueva si la variable está configurada y no
     renderiza enlace muerto si falta;
   - varias elecciones activas se apilan correctamente;
   - la UI mantiene el tema claro aunque la referencia sea oscura;
   - teclado, foco visible y responsive en móvil/tablet/escritorio.
