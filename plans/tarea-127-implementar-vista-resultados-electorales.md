# Tarea 127 — Implementar la vista de resultados electorales

> Alcance: consulta y visualización de resultados de una elección en el portal
> del votante y en el portal administrativo, con gráfica Plotly, tabla
> accesible, métricas de participación y estados de carga/error/vacío/no
> disponible. Estado: implementado y verificado con `npm run lint` y
> `npm run build`.

---

## 1. Enfoque de implementación

1. **Una sola capa de datos compartida** en `modules/elections`:
   `getElectionResults(id)` + `useElectionResults(id, enabled)` + tipos y mapper
   de resultados. Ambos portales consumen exactamente el mismo contrato.
2. **Dos composiciones visuales** sobre esa capa:
   - `ElectorElectionResultsView`: lectura simple, jerarquía amplia y lenguaje
     del portal del votante.
   - `ManagementElectionResultsView`: lectura administrativa, mayor densidad,
     enlace de regreso al detalle y estructura de tarjetas del portal de gestión.
3. **La disponibilidad se decide antes de consultar resultados**: se reutiliza
   `useElectionDetail(id)` para conocer `currentStatus`. Solo si es `PUBLISHED`
   se habilita `useElectionResults`. En cualquier otro estado se muestra el
   estado informativo «Resultados no disponibles» sin llamar al endpoint de
   resultados.
4. **Una única regla de disponibilidad**: reutilizar
   `isElectionResultsAvailable(currentStatus)` (`election.constants.ts:152`) y
   no añadir reglas por rol ni por fechas.
5. **Gráfica + tabla**: Plotly se usa como refuerzo visual; la tabla semántica es
   la representación completa y accesible. La gráfica no será el único medio de
   interpretación.
6. **Sin refresco automático**: consulta al montar la vista y reintento manual.
   Sin polling, intervalos ni temporizadores.

---

## 2. Contrato e integración con el endpoint

### 2.1. Endpoint

`GET /api/v1/elections/{id}/results`

Respuesta conocida por el enunciado:

```json
{
  "electionId": "uuid",
  "total": 240,
  "electionStatus": "PUBLISHED",
  "candidacies": [
    {
      "candidateId": "uuid",
      "name": "John Doe",
      "votes": 120
    }
  ]
}
```

### 2.2. Estado del contrato en el repositorio

- **No existe** una definición de `GET /api/v1/elections/{id}/results` en
  `src/modules/elections/types/election.dto.ts`, servicios, mappers ni
  `API_ENDPOINTS` (`src/shared/config/constants.ts`).
- **No se encontró** un contrato OpenAPI/Swagger ni documentación de API dentro
  de `votium-web`.
- El único dato relacionado con electores habilitados que sí existe hoy es
  `ElectionDetail.registeredVoters` (`GET /api/v1/elections/{id}`), con
  `registeredVotersCount` en el endpoint de próximas elecciones. **No se asume**
  que el nuevo campo del endpoint de resultados use ninguno de esos nombres.
- El voto en blanco no aparece en la respuesta de resultados. Hoy solo existe
  `blankVoteEnabled` en el detalle de la elección; no hay una categoría de voto
  en blanco tipada.

### 2.3. Integración propuesta (pendiente de confirmación del contrato)

- Añadir `API_ENDPOINTS.elections.results = '/api/v1/elections/:id/results'` o
  construir la URL desde `API_ENDPOINTS.elections.root` como ya hace el servicio.
- Servicio:
  ```ts
  getElectionResults(id): Promise<ElectionResults>
  ```
  con `apiClient.get<ElectionResultsDTO>` y mapper a dominio.
- DTO propuesto (nombres confirmados por el enunciado):
  ```ts
  interface ElectionResultsCandidacyDTO {
    candidateId: string
    name: string
    votes: number
  }

  interface ElectionResultsDTO {
    electionId: string
    total: number
    electionStatus: string
    candidacies: ElectionResultsCandidacyDTO[]
    // Campo de electores habilitados: NOMBRE Y TIPO PENDIENTES.
  }
  ```
- Dominio propuesto:
  ```ts
  interface ElectionCandidacyResult {
    candidateId: string
    name: string
    votes: number
    percentage: number | null
  }

  interface ElectionResults {
    electionId: string
    totalVotes: number
    electionStatus: ElectionStatusKey
    eligibleVoters: number | null
    participationPercentage: number | null
    candidacies: ElectionCandidacyResult[]
  }
  ```
- El mapper debe ser defensivo ante `candidacies` ausente, `votes` no numérico
  o valores negativos, sin inventar datos.

### 2.4. Regla de bloqueo

No implementar el cálculo de participación hasta que se confirme el nombre y
tipo exactos del nuevo campo. Se puede implementar el resto de la vista
(votos, porcentajes de candidaturas, estado, gráfica y tabla) una vez confirmado
el contrato general, pero la métrica de participación queda bloqueada.

---

## 3. Archivos, componentes, servicios, tipos y rutas afectados

### 3.1. Módulo `src/modules/elections/`

| Archivo                                        | Cambio previsto                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `types/election.dto.ts`                        | `ElectionResultsCandidacyDTO`, `ElectionResultsDTO` y campo de electores habilitados cuando el contrato esté confirmado. |
| `types/election.types.ts`                      | `ElectionCandidacyResult`, `ElectionResults` y tipos auxiliares de estado de la vista.                                   |
| `types/index.ts`                               | Re-exportar los tipos nuevos.                                                                                            |
| `mappers/election.mapper.ts`                   | `toElectionResults(dto)`; resuelve `electionStatus` con `toStatusKey` y conserva el orden de candidaturas del backend.   |
| `lib/election-results.ts`                      | Cálculo puro de porcentajes y participación, con guardas de división por cero y valores no finitos.                      |
| `services/election.service.ts`                 | `getElectionResults(id)`.                                                                                                |
| `services/index.ts`                            | Re-exportar el servicio.                                                                                                 |
| `hooks/useElectionResults.ts`                  | Fetch por `id` y `enabled`; estados `results/isLoading/error`, `reload`; reseteo al cambiar de elección.                 |
| `hooks/index.ts`                               | Re-exportar el hook.                                                                                                     |
| `election.constants.ts`                        | Textos de resultados, etiquetas de métricas y colores de gráfica derivados de tokens; posible helper de formato.         |
| `components/ElectionResultsSummary.tsx`        | Métricas compartidas: total de votos, electores habilitados, participación y estado.                                     |
| `components/ElectionResultsChart.tsx`          | Envoltorio React de Plotly, gráfica de barras horizontal.                                                                |
| `components/ElectionResultsTable.tsx`          | Tabla semántica equivalente: candidatura, votos y porcentaje.                                                            |
| `components/ElectionResultsSkeleton.tsx`       | Carga accesible para resumen, gráfica y tabla.                                                                           |
| `components/ElectionResultsSection.tsx`        | Composición interna compartida de resultados disponibles (resumen + gráfica + tabla + notas).                            |
| `components/ElectorElectionResultsView.tsx`    | Interfaz del portal del votante.                                                                                         |
| `components/ManagementElectionResultsView.tsx` | Interfaz del portal administrativo.                                                                                      |
| `components/index.ts`                          | Exportar componentes y tipos nuevos.                                                                                     |
| `index.ts`                                     | Actualizar barrel público.                                                                                               |

### 3.2. Rutas y páginas

| Archivo                                        | Cambio previsto                                                                                                                                                                |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `src/shared/config/constants.ts`               | Añadir `ROUTES.protected.management.electionResults = '/management/elections/:id/results'` y, si se opta por endpoint dedicado, la entrada correspondiente en `API_ENDPOINTS`. |
| `src/routes/index.tsx`                         | Registrar la página administrativa bajo `ManagementLayout`; reutilizar la ruta existente del votante.                                                                          |
| `src/pages/elector/ElectorResultsPage.tsx`     | Sustituir el placeholder. Con `:id` renderiza la vista de una elección; sin `:id` (ruta `/portal/results`) renderiza el índice de resultados publicados.                       |
| `src/pages/management/ElectionResultsPage.tsx` | Nueva página de composición para `/management/elections/:id/results`.                                                                                                          |

### 3.3. Puntos de acceso

| Punto de acceso                      | Estado actual                                                                           | Cambio previsto                                                                                                                                                                     |
| ------------------------------------ | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Detalle de elección del votante      | `ElectorElectionParticipationCard` enlaza a resultados solo si `PUBLISHED`.             | Sin cambio de regla; ya apunta a `/portal/elections/:id/results`.                                                                                                                   |
| Historial del votante                | `ElectorElectionCard` muestra «Consultar resultados» para `PUBLISHED`.                  | Sin cambio; sigue enlazando a la ruta existente.                                                                                                                                    |
| Navegación del votante «Resultados»  | Apunta a `/portal/results`, hoy placeholder.                                            | Implementar índice de elecciones publicadas con enlaces a cada resultado.                                                                                                           |
| Detalle de elección administrativo   | `ElectionDetailActions` muestra «Ver resultados» deshabilitado en `CLOSED`/`PUBLISHED`. | Habilitar navegación a la nueva ruta; la vista aplica la regla `PUBLISHED`. Se propone conservar la visibilidad actual en `CLOSED`/`PUBLISHED` para no alterar el patrón existente. |
| Listado administrativo de elecciones | Solo navega al detalle.                                                                 | Sin acción nueva por fila; se evita duplicar accesos.                                                                                                                               |

---

## 4. Diferencias entre portal del votante y portal administrativo

### 4.1. Portal del votante

- Mantener la identidad actual: hero con `primary-50`, título del proceso,
  `Badge` de estado oficial, tarjetas con radios amplios y acciones de 44 px.
- Estructura propuesta:
  1. Navegación superior: «Volver a elecciones» y «Guía de usuario».
  2. Cabecera `h1` con nombre de la elección + badge de estado.
  3. Resumen de participación en tarjetas legibles (votos emitidos,
     participación, estado).
  4. Sección «Distribución de votos» con gráfica y tabla.
  5. Nota explicativa sobre el cálculo de porcentajes y voto en blanco.
- Lenguaje directo y no técnico. Sin tablas densas ni columnas adicionales.
- La vista debe ser comprensible sin usar la gráfica: la tabla queda visible,
  no oculta en un acordeón.

### 4.2. Portal administrativo

- Mantener los patrones de gestión: `section` con `h1`, enlace de regreso a
  `/management/elections/:id`, `Card` con cabeceras `h2`, tabla más densa y
  `tabular-nums`.
- Estructura propuesta:
  1. Enlace «Volver a la elección».
  2. `h1` «Resultados electorales» + badge de estado.
  3. Tarjeta de resumen con total de votos, electores habilitados,
     participación y estado.
  4. Tarjeta con gráfica Plotly.
  5. Tarjeta con tabla de resultados.
- No se introducen reglas de negocio distintas: ambos portales consultan el
  mismo endpoint y aplican la misma condición `PUBLISHED`.

---

## 5. Gráficas con Plotly y tabla accesible

### 5.1. Dependencia

- Plotly **no está instalado** (`npm ls plotly.js react-plotly.js
plotly.js-dist-min` no devuelve paquetes; no aparece en `package.json` ni en
  `package-lock.json`).
- No existen componentes de gráficas previos en el repositorio, por lo que no
  hay convención local que reutilizar.
- Propuesta a confirmar antes de instalar:
  - `plotly.js-basic-dist-min` (bundle reducido, incluye barras) como
    dependencia de producción.
  - `@types/plotly.js` como dependencia de desarrollo si los tipos no vienen
    incluidos.
  - Envoltorio propio con `import()` dinámico y `Plotly.react`, en lugar de
    `react-plotly.js`, para evitar un wrapper adicional y mantener control sobre
    el ciclo de vida, el resize y la accesibilidad.
- No instalar ninguna dependencia hasta recibir autorización.

### 5.2. Gráfica propuesta

- Barras horizontales, una por candidatura, ordenadas de mayor a menor por
  votos; empates conservan el orden del backend.
- Todas las barras usan el mismo color primario del sistema. No se asigna un
  color distinto por candidatura para no sugerir preferencia (principio de
  neutralidad del sistema de diseño).
- Ejes:
  - Categoría: nombre de la candidatura.
  - Valor: cantidad de votos.
- Etiquetas de datos con votos y porcentaje cuando el espacio lo permita;
  en móvil se prioriza la legibilidad y se apoya en la tabla.
- `layout.autosize = true`, `config.responsive = true`,
  `displayModeBar = false`; `ResizeObserver` o equivalente para redimensionar.
- Colores y tipografía de Plotly derivados de los tokens CSS del proyecto
  (leer variables CSS en tiempo de ejecución o mantener constantes únicas
  alineadas con `index.css`), nunca valores aislados dispersos.
- La gráfica se oculta a tecnologías de asistencia (`aria-hidden="true"` en el
  contenedor Plotly) y se acompaña de un `<figcaption>` textual con el resumen.
  La tabla es la representación accesible completa.

### 5.3. Tabla equivalente

- `<table>` semántica con `<caption>` visible o `sr-only` y encabezados
  `<th scope="col">`.
- Columnas mínimas:
  - Candidatura.
  - Votos.
  - Porcentaje.
- Números con `font-variant-numeric: tabular-nums` y formato `es-ES`.
- Nombres largos con `break-words`; contenedor `min-w-0`.
- Sin scroll horizontal innecesario: tres columnas caben en móvil; si se añade
  alguna columna, usar solo scroll controlado con contenedor enfocable.
- La tabla no incluye una fila de «voto en blanco» mientras el contrato no
  represente esa categoría. El total y su posible inclusión de votos en blanco
  se explican en una nota.

---

## 6. Cálculos

### 6.1. Reglas

- `total` = total de votos emitidos. Incluye votos en blanco cuando existan.
- Porcentaje de candidatura:
  `(votes / total) * 100`.
- Participación:
  `(total / eligibleVoters) * 100`.

### 6.2. Guardas

- Si `total <= 0` o no es finito:
  - Porcentajes de candidaturas: `null` → mostrar «—» o «Sin votos».
  - Participación: `0 %` si `eligibleVoters > 0`; `null` si no hay padrón.
- Si `eligibleVoters` es `null`, `undefined`, `0` o no finito:
  - Participación: `null` → «No disponible»; no inventar electores.
- Ignorar votos negativos o no numéricos en el mapper defensivo; no sumar
  candidaturas para fabricar un total.
- No forzar que los porcentajes sumen 100 %.
- No recalcular el total a partir de candidaturas: el total oficial es `total`.

### 6.3. Formato

- Votos y electores: `Intl.NumberFormat('es-ES')`, sin decimales.
- Porcentajes: `Intl.NumberFormat('es-ES', { minimumFractionDigits: 1,
maximumFractionDigits: 1 })`, con sufijo `%` separado del número.
- Valores desconocidos: «—» y texto alternativo accesible.

---

## 7. Estados de la interfaz

| Estado                       | Comportamiento                                                                                                                                                                |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Carga del detalle            | Skeleton accesible (`role="status"` + texto `sr-only`) de la estructura de la página.                                                                                         |
| Elección no publicada        | `Alert`/tarjeta informativa: «Resultados no disponibles», explicando que se publicarán cuando la elección alcance el estado Publicada. No se llama al endpoint de resultados. |
| Carga de resultados          | Skeleton de resumen, gráfica y tabla; sin mezclar resultados de una elección anterior.                                                                                        |
| Resultados disponibles       | Resumen + gráfica + tabla + nota de cálculo.                                                                                                                                  |
| Sin candidaturas o sin votos | `EmptyState` en la sección de resultados con explicación; se conservan las métricas que sí existan (p. ej. participación si el total es 0 y el padrón existe).                |
| Error de detalle             | `Alert variant="error"` + botón «Reintentar»; sin gráfica ni tabla.                                                                                                           |
| Error de resultados          | `Alert variant="error"` + «Reintentar» que vuelve a consultar solo resultados.                                                                                                |
| Cambio de elección           | `key={id}` en la página/vista y reseteo del hook; nunca se muestran datos de la elección anterior.                                                                            |

---

## 8. Accesibilidad y responsive

- Un solo `h1` por página; secciones con `h2` y sin saltos de nivel.
- `usePage` con título adecuado («Resultados» en votante, «Resultados
  electorales» en gestión).
- La tabla es la alternativa completa a la gráfica; la gráfica no es el único
  medio de interpretación.
- `<figure>` + `<figcaption>` para la gráfica; tabla con `<caption>` y `th`.
- Estado, métricas y porcentajes con texto explícito; el color nunca es el
  único indicador.
- Carga con `role="status"`; errores con `role="alert"` (proporcionado por
  `Alert`); mensajes de vacío con `EmptyState`.
- Foco visible con `ring-primary-500`; botones «Reintentar» y enlaces
  navegables con teclado.
- Contraste según `docs/DESIGN_SYSTEM.md` §20.1; usar solo tokens existentes.
- Responsive:
  - Métricas: 1 columna en móvil, 2 en tablet, 4 en escritorio.
  - Gráfica: altura mínima estable y `autosize`; sin desbordamiento.
  - Tabla: ancho fluido, nombres con `break-words`, sin scroll horizontal
    innecesario; si se requiere, contenedor con scroll controlado y foco.
  - Objetivos táctiles ≥ 44 px en acciones principales.
- Verificar la checklist de 10 puntos de `docs/DESIGN_SYSTEM.md` §20.15.

---

## 9. Puntos concretos de implementación futura

1. **Tipos/DTO**: definir solo los campos confirmados; dejar el campo de
   electores habilitados como dependencia explícita hasta confirmación.
2. **Servicio**: `getElectionResults(id)` con `apiClient`, sin `publicApiClient`.
3. **Hook**: patrón de `useElectionDetail` (`useState` + `useEffect` + guarda
   `active` + `normalizeError` descartando `causedByCancel`), con `enabled` para
   no consultar antes de `PUBLISHED`.
4. **Disponibilidad**: reutilizar `isElectionResultsAvailable`, no duplicar la
   comparación de estado.
5. **Página del votante**: resolver `:id`; si no hay `id`, mostrar índice de
   elecciones publicadas reutilizando `useElectorElectionsOverview` y filtrando
   `isElectionResultsAvailable`.
6. **Página administrativa**: nueva página con `useParams`, `usePage`, enlace de
   regreso y `ManagementElectionResultsView`.
7. **Acción administrativa**: sustituir el `aria-disabled` y el tooltip de
   versión futura por navegación real con `routeTo`; retirar
   `ELECTION_RESULTS_TOOLTIP` si deja de usarse.
8. **Gráfica**: cargar Plotly de forma dinámica dentro de un `useEffect`, con
   limpieza (`Plotly.purge`) al desmontar y ante cambios de datos.
9. **Sin polling**: no usar `setInterval`, `setTimeout` recurrente ni
   `refetchOnWindowFocus` (no aplica: el proyecto no usa TanStack Query).
10. **Verificación**: `npm run format`, `npm run lint`, `npm run build` y
    revisión manual de estados, teclado, lector de pantalla y anchos 320/375/768/1024.

---

## 10. Dependencias, riesgos y decisiones pendientes

### 10.1. Dependencias bloqueantes

1. **Contrato del endpoint de resultados**: falta el nombre y tipo exactos del
   campo de electores habilitados. Sin ello no se implementa la participación.
2. **Representación del voto en blanco**: no está en el contrato actual. Debe
   confirmarse si llega como candidatura especial, campo aparte o solo incluido
   en `total`.
3. **Plotly**: no está instalado. Debe autorizarse la dependencia concreta
   (`plotly.js-basic-dist-min` + `@types/plotly.js`, o alternativa indicada).
4. **Tarea 26**: no se encontró en `plans/` ni en el historial de git de este
   repositorio; no hay convenciones de gráficas que revisar.
5. **Tarea 27**: no se encontró en el repositorio. Solo se aplica la decisión de
   esta tarea: sin actualización periódica.

### 10.2. Riesgos

| Riesgo                                    | Mitigación                                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Inventar el nombre del campo de electores | No implementar participación hasta confirmación; documentar tipos pendientes.                      |
| Duplicar voto en blanco como candidatura  | No crear categorías; usar exactamente `candidacies` del contrato.                                  |
| Porcentajes que no suman 100 %            | Explicitar que el total incluye votos en blanco y calcular siempre sobre `total`.                  |
| División por cero                         | Guardas en `lib/election-results.ts`; mostrar «—» o «No disponible».                               |
| Mostrar datos de otra elección            | `key={id}` + reset del hook + guarda `active`.                                                     |
| Bundle grande de Plotly                   | Import dinámico y bundle `basic-dist-min`; cargar solo en la vista de resultados.                  |
| Plotly no accesible                       | Tabla semántica equivalente siempre visible; gráfica apoyada en `figcaption`.                      |
| Dependencia no aprobada                   | No instalar hasta confirmación; el plan queda bloqueado en ese punto.                              |
| Reglas de negocio alteradas               | Reutilizar `isElectionResultsAvailable`; no añadir condiciones por rol, fecha ni estado adicional. |

### 10.3. Dudas pendientes que requieren confirmación

1. **Campo de electores habilitados**: ¿cuál es el nombre y tipo exactos que
   añadirá el backend en `GET /api/v1/elections/{id}/results`? Opciones
   detectadas en el ecosistema actual: `registeredVoters`,
   `registeredVotersCount`, `eligibleVoters`, `totalEligibleVoters` u otro.
   No se asume ninguno.
   Objeto completo con el nuevo campo:
   `{
  "electionId": "uuid",
  "total": 240,
  "registeredVoters": 1250,
  "electionStatus": "PUBLISHED",
  "candidacies": [
 {
"candidateId": "uuid",
"name": "John Doe",
"votes": 120
 }
  ]
}`

2. **Voto en blanco**: ¿cómo se representará en la respuesta? ¿Candidatura
   especial, propiedad independiente o solo incluido en `total`? ¿Debe aparecer
   en la tabla?
   Se va a representar como un candidato mas. {candidateId: "blank-vote", name: "Voto en blanco", vote: 2}
3. **Participación sin padrón**: si el backend devuelve `0` electores
   habilitados o el campo no llega, ¿se muestra «0 %», «No disponible» u se
   omite la métrica?
   Se muestra no disponible
4. **Autorización de Plotly**: ¿se autoriza instalar
   `plotly.js-basic-dist-min` y `@types/plotly.js`? ¿Se prefiere otro paquete
   compatible? Si instal plotly.
5. **Ruta `/portal/results` sin `id`**: ¿se implementa como índice de elecciones
   publicadas, se redirige al historial con la pestaña «Finalizadas» o se
   conserva otro comportamiento? La propuesta es el índice de publicadas. Cambiar para que se envie el id por la url.
6. **Acción administrativa en `CLOSED`**: ¿se mantiene visible y navega a la
   vista informativa, o solo se muestra en `PUBLISHED`? La propuesta conserva la
   visibilidad actual `CLOSED`/`PUBLISHED`. Solo se muestra en published
7. **Referencias de Tareas 26 y 27**: no existen en `votium-web`. ¿Se confirma
   que no aplican o se aportará su contenido antes de implementar? No aplican.

---

## 11. Criterios de aceptación del plan

- [x] Revisado `AGENTS.md` (no existe en el repositorio) y la documentación
      disponible (`docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`).
- [x] Analizada la arquitectura y convenciones de ambos portales.
- [x] Identificadas las rutas y puntos de acceso actuales.
- [x] Revisados servicios, tipos, mappers, hooks y reglas existentes.
- [x] Verificada la ausencia de Tareas 26 y 27 en `plans/` y en el historial.
- [x] Verificado que el contrato de resultados no está documentado en el
      repositorio.
- [x] Instalado `plotly.js-basic-dist-min` y `@types/plotly.js`.
- [x] Identificada la representación actual del voto en blanco: solo
      `blankVoteEnabled`; el resultado lo entrega como una candidatura más.
- [x] Documentados enfoque, archivos, diferencias de portal, cálculos, estados,
      accesibilidad, responsive, dependencias, riesgos y dudas.
- [x] Implementados tipos, mapper, servicio, hook, gráfica, tabla, métricas,
      vistas de ambos portales, rutas y acción administrativa.
- [x] Verificado con `npm run lint` (sin errores) y `npm run build`.
