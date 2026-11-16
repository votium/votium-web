# Tarea 242 — Mejorar la experiencia visual del flujo de votación del votante

> Planificación técnica y visual. **Esta etapa no implementa código ni modifica
> ningún archivo fuera de este plan.**

---

## 0. Resumen ejecutivo

El flujo real de votación del portal del votante está concentrado en
`src/pages/elector/BallotPage.tsx`, accesible desde
`/portal/elections/:electionId/vote`. La página actual es funcional pero
prácticamente no tiene presentación visual: usa clases `card` y
`card--selected` que no existen en la hoja de estilos, no tiene encabezado de
proceso, no muestra estados de carga/error con el sistema de diseño, no tiene
respaldo de fotografías y no tiene pantalla de éxito con navegación.

La propuesta reorganiza visualmente el flujo completo en seis etapas:
encabezado del proceso, selección de candidaturas, confirmación, procesamiento,
éxito y estados de error. Se reutilizan los hooks, servicios, reglas y
mecanismos anti-duplicado existentes. No se propone cambiar contratos de API,
endpoints, validaciones ni reglas de negocio.

**Hallazgo bloqueante:** la implementación actual **no tiene un mecanismo de
confirmación de intención de voto**. El botón «Votar» invoca directamente
`vote(selected)`. La referencia de diseño presupone un modal de confirmación.
Esto no puede resolverse como cambio puramente visual sin autorización expresa,
porque añade una transición y un paso de confirmación. Se documenta en §4.4, §8
y §18.

**Hallazgo secundario:** la pantalla de éxito actual no tiene ningún destino de
navegación. La referencia propone «Volver a mis elecciones». Añadir ese botón es
una navegación nueva, no la conservación de una existente. También requiere
decisión.

**Nota sobre la especificación:** el archivo `Pasted text(4).txt` no está
presente dentro de `votium-web`. La investigación se realizó con la
especificación transcrita en el encargo y con el código del repositorio. No se
consultó ningún recurso externo.

---

## 1. Diagnóstico del flujo actual

### 1.1. Rutas y composición

| Elemento | Implementación actual |
| --- | --- |
| Ruta principal de voto | `/portal/elections/:electionId/vote` (`ROUTES.protected.elector.electionVote`). |
| Página | `src/pages/elector/BallotPage.tsx`. |
| Entradas a la ruta | `ElectorElectionCard` («Votar»), `ElectorElectionParticipationCard` («Participar en la votación»). |
| Layout | `ElectorLayout`: `PageHeader` con logo, navegación del votante, menú de usuario y `<main id="main-content">` con `max-w-5xl`. |
| Ruta heredada | `/portal/process` también monta `BallotPage`, pero sin `electionId`; no forma parte del flujo real de una elección. `ElectorProcessPage` existe como placeholder y no está registrada en el router. No se modifica. |

### 1.2. Cadena de datos y lógica

1. `useBallot(electionId)` llama a `GET /api/v1/vote-processing/elections/{id}/ballot` con `publicApiClient`.
2. `useSignatureStatus(electionId)` llama a `GET .../{id}/signature/status` con `apiClient`.
3. `useVote(electionId)` expone `vote`, `step`, `busy`, `error` y `receipt`.
4. `runVote` ejecuta el flujo criptográfico y de emisión:
   - `PREPARING` → prepara/recupera la sesión de voto.
   - `SIGNING` → solicita y finaliza la firma ciega.
   - `WAITING` → espera aleatoria entre 20 y 90 segundos antes del envío anónimo.
   - `CASTING` → envía el voto y reintenta el mismo payload.
   - `DONE` → limpia la sesión, encola el reporte de participación y devuelve `{ txId }`.
5. `BallotPage` selecciona una candidatura con un único estado local `selected: string | null` y renderiza `CandidateCard`.

### 1.3. Contrato de la papeleta

`Ballot` y `BallotCandidate` (`src/modules/voting/types/voting.types.ts`):

| Campo | Tipo | Uso actual |
| --- | --- | --- |
| `Ballot.electionId` | `string` | Identificador de la elección. |
| `Ballot.name` | `string` | Nombre de la elección; hoy se muestra como `<h1>`. |
| `Ballot.status` | `string` | `runVote` exige `ACTIVE`; no se usa para presentación. |
| `Ballot.startDate` / `endDate` | `string` | No se muestran en la papeleta. |
| `Ballot.candidates` | `BallotCandidate[]` | Fuente de las tarjetas. |
| `BallotCandidate.candidateId` | `string` | Clave de React y valor enviado a `vote`. **No debe mostrarse.** |
| `BallotCandidate.name` | `string` | Nombre completo a mostrar. |
| `BallotCandidate.photoUrl` | `string \| null` | Fotografía; hoy se omite si es nula. |
| `BallotCandidate.position` | `string` | Único dato de posición disponible en la papeleta. |

**Semántica de `position`:** es un texto libre del contrato de la papeleta, no
el `positionNumber` numérico de `CandidacyDTO` del detalle de elección. La
tarjeta debe mostrar `candidate.position` como «posición a la que se postula»,
sin prefijarlo con «Posición N» ni inventar un número. El `positionNumber` del
detalle pertenece a otro endpoint y no está disponible aquí.

**Voto en blanco:** `Ballot` no incluye `blankVoteEnabled`, ni una candidatura
especial, ni un valor de selección para voto en blanco. El dato
`ElectionDetail.blankVoteEnabled` pertenece al detalle de la elección, no a la
papeleta de votación. Por tanto, **el flujo actual no permite voto en blanco** y
la propuesta no debe mostrarlo. Habilitarlo requeriría un cambio de contrato o
de lógica, fuera de alcance.

### 1.4. Presentación actual y problemas

- `CandidateCard` es un `<button role="radio">` con clases `card` /
  `card--selected`; `src/index.css` no define `.card` ni `.card--selected`, por
  lo que no hay estilo de tarjeta, selección, hover ni foco específico.
- No hay encabezado de proceso: solo un `<h1>` con el nombre de la elección.
- La selección no tiene indicador visual más allá de la eventual clase
  inexistente.
- No hay fotografía de respaldo: si `photoUrl` es `null`, no se renderiza nada.
  Si la URL falla en carga, el navegador deja un hueco roto.
- No hay estado vacío de candidaturas.
- El botón único dice «Votar», no «Continuar con mi voto», y no tiene icono,
  altura, ancho ni estado deshabilitado con contexto.
- No hay modal de confirmación.
- El procesamiento se muestra como un párrafo de texto, sin icono, spinner ni
  jerarquía.
- El éxito solo muestra «Voto registrado» y, si existe, el `txId`. No muestra
  nombre de elección, estado de participación ni acción de vuelta.
- Los estados sin papeleta son párrafos sueltos, sin título, icono, tono ni
  acción.
- El error de estado agrega el texto técnico «(ver consola)».
- No se usa `usePage` para actualizar el título del documento.

### 1.5. Selección exclusiva y navegación

- La exclusividad ya está garantizada por `selected === candidate.candidateId`
  sobre un único string. No se modifica.
- `disabled={busy}` deshabilita todas las tarjetas mientras se emite el voto.
- La navegación del layout permanece disponible durante el proceso; solo se
  advierte el cierre de pestaña con `beforeunload`.
- La selección no se persiste: al recargar, el votante debe volver a elegir. En
  estado `SIGNATURE_DELIVERED` con sesión recuperable se muestra el aviso
  «Tienes un voto en curso. Elige de nuevo tu candidato para continuar.» y se
  conserva el mecanismo de sesión.

### 1.6. Prevención de solicitudes duplicadas

Se conserva íntegramente:

- `running` en `useVote` impide invocar `runVote` dos veces de forma concurrente.
- `busy` deshabilita la acción y las tarjetas durante el proceso.
- `beforeunload` advierte si se intenta cerrar la pestaña durante el proceso.
- `loadSession` / `saveSession` conservan el mensaje cegado, la firma y el
  `nullifier`; un reintento reutiliza el mismo payload.
- `runVote` reintenta el mismo `nullifier` y trata `NULLIFIER_USED` como voto ya
  aplicado.
- `queueReport` / `scheduleReports` gestionan el reporte posterior de
  participación.

Ningún cambio visual debe habilitar el botón mientras `busy` sea verdadero,
duplicar el render del botón ni disparar `vote` desde otro lugar.

### 1.7. Privacidad actual

- La pantalla de éxito actual no muestra el candidato seleccionado.
- El comprobante `txId` se presenta como identificador sin contenido del voto.
- El flujo no muestra el candidato en los estados de participación ya
  registrada.
- **Riesgo existente fuera de alcance:** `vote-flow.ts` contiene `console.log`
  de mensajes criptográficos y de la firma final. No forma parte del rediseño
  visual, pero debe reportarse como deuda de privacidad y no ampliarse.

---

## 2. Inventario de etapas y funcionalidades existentes

| # | Etapa | Disparador actual | Presentación actual | Comportamiento que debe conservarse |
| --- | --- | --- | --- | --- |
| 1 | Carga inicial | Montaje de `BallotPage` | `<p>Cargando…</p>` | Orden de comprobaciones y espera de `ballot` + `status`. |
| 2 | Error de papeleta | `useBallot.error` | `<p role="alert">` con el mensaje | No continuar; no habilitar voto. |
| 3 | Error de estado | `useSignatureStatus.error` | `<p role="alert">` + «(ver consola)» | No continuar; no habilitar voto. |
| 4 | Selección | `CAN_REQUEST` o `SIGNATURE_DELIVERED` recuperable | `<h1>`, radiogroup de botones, botón «Votar» | Selección exclusiva; botón deshabilitado sin selección; envío único. |
| 5 | Aviso de voto en curso | `SIGNATURE_DELIVERED` + sesión recuperable | Párrafo informativo | Mantener el mismo mensaje y la reutilización de sesión. |
| 6 | Procesamiento | `busy === true` | Texto `aria-live` con el paso | No permitir duplicados; no cerrar la pestaña sin aviso. |
| 7 | Error de emisión | `useVote.error` | `<p role="alert">` | Volver a `IDLE`; conservar selección; permitir el reintento actual. |
| 8 | Éxito | `receipt !== null` | «Voto registrado» + `txId` | No mostrar candidato; no mostrar contenido del voto. |
| 9 | No habilitado | `NOT_ELIGIBLE` | Párrafo | Sin voto. |
| 10 | Elección no activa | `ELECTION_NOT_ACTIVE` | Párrafo | Sin voto. |
| 11 | Ya votó / reportado | `ALREADY_VOTED`, `VOTE_REPORTED` | Párrafo | Sin voto; conducir a participación registrada. |
| 12 | Solicitud en curso | `TOKEN_PENDING` | Párrafo con hora de reintento | Sin voto; conservar `retryAfter`. |
| 13 | Firma entregada sin sesión | `SIGNATURE_DELIVERED` no recuperable | Párrafo condicionado a `hasPendingReport` | Sin voto; distinguir reporte pendiente de papeleta emitida en otra sesión. |
| 14 | Candidaturas vacías | `ballot.candidates.length === 0` | Radiogroup vacío + botón deshabilitado | No hay acción de voto; requiere estado vacío visual. |

---

## 3. Comparación entre la especificación y la implementación real

| Aspecto | Especificación | Implementación actual | Decisión |
| --- | --- | --- | --- |
| Encabezado de proceso | Logo/nombre, elección, «PROCESO DE VOTACIÓN», indicador activo, descripción | Solo `<h1>` con nombre | Añadir encabezado dentro de la página; el logo ya existe en `PageHeader`. |
| Selección | Tarjetas uniformes con foto, nombre y posición | Botones sin estilo, foto opcional sin respaldo | Rediseñar tarjeta y respaldo. |
| Voto en blanco | Mostrar si está habilitado | No existe en la papeleta | Omitir; no inventar. |
| Botón principal | «Continuar con mi voto», deshabilitado sin selección, no emite directamente | «Votar», emite directamente | Cambiar copy y estilo; el comportamiento de emisión directa se conserva salvo autorización del modal. |
| Confirmación | Modal con resumen y confirmación explícita | No existe | **Dependencia bloqueante.** Se propone en §8, condicionada a autorización. |
| Procesamiento | Carga, icono, mensajes progresivos reales, sin porcentajes | Texto por paso | Rediseñar con los pasos reales; no añadir pasos ni porcentajes. |
| Éxito | Verde, confirmación, tarjeta, comprobante, volver | Texto y `txId` | Rediseñar; el nombre de elección está disponible, la fecha no. La vuelta requiere decisión. |
| Errores | Mensajes comprensibles, sin códigos técnicos | Párrafos y «(ver consola)» | Rediseñar copy y contenedores; conservar condiciones. |
| Paleta | Azul `#3157C8`, verde `#16A36A` | Tokens `primary-500` (`#1E3A5F`), `success-600` (`#16A34A`) | Usar los tokens existentes; no introducir hex nuevos. |
| Navegación de éxito | «Volver a mis elecciones» | Sin navegación | **Dependencia.** Proponer `/portal/history`; confirmar antes de implementar. |
| Estado «Finalizada» | La especificación habla de finalizada | El contrato usa `CLOSED`/`PUBLISHED` | No aplica a la papeleta; no inventar estados. |

La maqueta de referencia y el repositorio no comparten todos los elementos. Se
prioriza el contrato y el comportamiento reales; las diferencias se documentan
en §18.

---

## 4. Propuesta de organización visual por etapa

### 4.1. Marco general

- Se mantiene el layout global `ElectorLayout`, el logo de `PageHeader`, la
  navegación del votante y el ancho máximo existente (`max-w-5xl`).
- El contenido de la papeleta se organiza en una columna centrada con un
  encabezado a ancho completo, la selección en cuadrícula y la acción principal
  al final.
- No se añaden menús administrativos, barras laterales nuevas ni elementos
  decorativos.
- Si producto exige ocultar la navegación global para lograr un flujo
  «sin distracciones», se requeriría un layout específico para la ruta de voto.
  Eso altera la navegación existente y **no se propone sin autorización**.

### 4.2. A. Encabezado del proceso

Orden visual:

1. Etiqueta pequeña con icono de urna: **«PROCESO DE VOTACIÓN»**.
2. Nombre de la elección como `h1`, con `break-words` y ancho de lectura
   limitado.
3. Indicador discreto de proceso activo: punto + texto «Proceso activo» cuando
   el estado de firma permita votar (`CAN_REQUEST` o `SIGNATURE_DELIVERED`
   recuperable). No usar solo color.
4. Descripción: «Selecciona la candidatura de tu preferencia y revisa tu
   elección antes de emitir tu voto».
5. No mostrar código de elección, fechas, candidaturas totales ni datos
   administrativos.

El logotipo/nombre de Votium lo aporta el `PageHeader` global. No se duplica en
el encabezado interno. El texto de la descripción presupone una revisión previa
a la emisión; si no se autoriza el modal, la segunda cláusula debe ajustarse o
mantenerse como referencia de producto.

Superficie: contenedor blanco con borde `neutral-200`, radio 12–16 px, padding
generoso y sin sombra. El azul se limita a la etiqueta y al indicador.

### 4.3. B. Selección de candidaturas

- Título `h2`: «Selecciona tu candidato».
- Descripción: «Revisa las candidaturas disponibles y selecciona una sola
  opción para continuar».
- Si existe sesión recuperable, mostrar el aviso actual como `Note` informativo
  antes de la cuadrícula.
- Cuadrícula de tarjetas uniformes (ver §5).
- Estado vacío si no hay candidaturas: contenedor con icono, título «Esta
  elección no tiene candidaturas disponibles» y descripción; sin botón de voto.
- Zona de acción al final:
  - Botón primario «Continuar con mi voto» con icono de flecha.
  - Ancho completo en móvil; ancho cómodo alineado a la derecha en escritorio.
  - Deshabilitado si no hay selección o si `busy`.
  - Texto auxiliar cuando está deshabilitado por falta de selección:
    «Selecciona una candidatura para continuar».
- En el escenario actual, el botón emite el voto directamente. En el escenario
  autorizado con modal, abre la confirmación y no emite (§8).

### 4.4. C. Confirmación de la intención de voto

**Estado real:** no existe confirmación. Este apartado describe la propuesta de
la referencia y queda condicionado a autorización expresa, porque añade un paso
y modifica la transición actual («selección → emisión» pasaría a «selección →
confirmación → emisión»).

En el escenario autorizado:

- Modal `role="alertdialog"`, título «Confirma tu intención de voto».
- Icono de verificación/advertencia en un círculo azul tenue.
- Descripción introductoria breve.
- Resumen de la elección: nombre.
- Resumen de la opción: nombre y posición de la candidatura. Sin identificadores
  internos, sin fotografía obligatoria y sin datos adicionales.
- Mensaje destacado: «Una vez emitido, tu voto no se puede modificar».
- Información de secreto del voto: el candidato no se mostrará en el comprobante
  ni en el estado de participación.
- Botón secundario «Revisar mi selección»: cierra el modal y conserva la
  selección.
- Botón principal «Confirmar y emitir voto»: llama al `vote(selected)` actual.
- Sin temporizadores, sin cuenta atrás y sin confirmación automática.
- Mientras `busy`, bloquear cierre por Escape, backdrop y botón de cerrar; el
  modal pasa a la pantalla de procesamiento o permanece con estado de carga sin
  permitir una segunda emisión.
- Foco inicial en el título; al cerrar, devolver el foco al botón «Continuar con
  mi voto».

Sin autorización, el flujo conserva la emisión directa y no se implementa este
modal; en ese caso, la copy del botón debería reflejar con precisión que emite
el voto.

### 4.5. D. Procesamiento del voto

- Reemplaza visualmente la selección mientras `busy` sea verdadero.
- Contenedor centrado, ancho máximo de lectura, borde neutro y sin sombra.
- Icono de seguridad/urna junto a un `Spinner` existente.
- Título: «Procesando tu voto».
- Descripción: «Estamos procesando tu solicitud. No cierres esta ventana».
- Un único mensaje de estado, derivado de `step`, con `role="status"` y
  `aria-live="polite"`:
  - `PREPARING`: «Preparando solicitud de votación…».
  - `SIGNING`: «Verificando la solicitud…».
  - `WAITING`: «Protegiendo tu anonimato… no cierres esta ventana».
  - `CASTING`: «Procesando el registro de tu voto…».
- No mostrar una lista de pasos como completados: los cambios de `step` son
  avances del cliente, no confirmaciones del backend. Solo se muestra el paso
  actual.
- No mostrar porcentajes, barras de progreso ni duraciones estimadas.
- No añadir pasos nuevos. `DONE` no se presenta como procesamiento; pasa al
  éxito.
- El aviso de cierre de pestaña (`beforeunload`) se conserva.
- Respetar movimiento reducido: el `Spinner` ya consulta
  `useReducedMotion`; no añadir animaciones coreografiadas.

### 4.6. E. Votación exitosa

- Pantalla persistente, no solo un toast.
- Icono de verificación en círculo verde (`success-50` / `success-600`).
- Título `h1` o `h2` con foco programático: «¡Tu voto ha sido registrado!».
- Descripción de confirmación sin revelar el candidato.
- Tarjeta de confirmación:
  - Nombre de la elección: `ballot.name`.
  - Estado: «Participación registrada».
  - Identificador de comprobante: `receipt.txId` solo si no está vacío.
  - Fecha y hora: **no disponibles en el contrato actual**; se omiten. No usar
    la hora del cliente como si fuera confirmación del backend.
- Mensaje secundario: «Puedes volver a tus elecciones para consultar tu
  participación».
- Botón «Volver a mis elecciones»: destino propuesto `/portal/history`
  (`ROUTES.protected.elector.history`). **Es una navegación nueva**, no una
  existente; requiere confirmación.
- Prohibido mostrar nombre, foto, posición o cualquier dato del candidato
  seleccionado, así como cualquier combinación que relacione identidad con
  contenido del voto.
- Si `receipt.txId` está vacío (caso `NULLIFIER_USED`), mostrar el éxito sin
  comprobante, sin inventar un identificador.
- Los estados `ALREADY_VOTED`, `VOTE_REPORTED` y
  `SIGNATURE_DELIVERED` con reporte pendiente deben usar la misma familia visual
  de participación registrada, con copy propio y sin candidato. No deben volver
  a la selección.

### 4.7. F. Estados de error

Todos los estados no seleccionables comparten una tarjeta de estado:

- Icono en tile, título, descripción y, cuando exista un mecanismo ya
  disponible, acción de reintento.
- Tono neutro para estados informativos, tono de error para fallos reales y
  tono de éxito para participación registrada.
- Sin códigos HTTP, códigos internos, excepciones, nombres de endpoints ni
  «ver consola».
- El foco se mueve al título del estado cuando la pantalla sustituye a la
  selección.
- No se añaden comprobaciones de negocio nuevas.

---

## 5. Propuesta de presentación de las tarjetas de candidatos

### 5.1. Datos permitidos

Cada tarjeta muestra **exclusivamente**:

1. Nombre completo: `candidate.name`.
2. Fotografía: `candidate.photoUrl` con respaldo.
3. Posición a la que se postula: `candidate.position`.

No se muestran `candidateId`, `electionId`, `nullifier`, `positionNumber`,
iniciales, estadísticas, partido, biografía, propuestas, número de lista ni
ningún otro dato. La restricción se aplica a la tarjeta de selección. El resumen
del modal de confirmación solo añade el nombre de la elección y repite nombre y
posición de la opción seleccionada.

### 5.2. Anatomía uniforme

- Tarjeta vertical con fotografía en la parte superior y bloque de texto debajo.
- Contenedor de fotografía con proporción fija y común para todas las tarjetas
  (propuesta: 4:5), `object-cover`, sin deformación.
- Nombre con jerarquía principal, `break-words`, sin truncado que oculte
  información.
- Posición como texto secundario, no como badge de color variable.
- Misma altura, mismo padding, mismo radio, mismo tamaño de foto, misma
  tipografía y mismos colores para todas las candidaturas.
- Fondo blanco, borde `neutral-200`, radio 12–16 px y sin sombra. Se elige borde
  o elevación, no ambos.
- Sin efectos individuales, gradientes, colores por candidatura ni elementos
  decorativos.

### 5.3. Estados visuales

| Estado | Tratamiento |
| --- | --- |
| Reposo | Borde `neutral-200`, fondo blanco, texto neutro. |
| Hover | Borde `primary-300` o fondo `neutral-50`; sin desplazamiento ni sombra nueva. |
| Focus visible | Anillo de 2 px con `ring-primary-500` y offset; visible en teclado. |
| Seleccionada | Borde principal de 2 px, fondo `primary-50` muy tenue, check en círculo en la esquina superior. Reservar el espacio del borde para no provocar salto. |
| No seleccionada | Apariencia neutral; no atenuar para no introducir sesgo. |
| Deshabilitada | `opacity-60`, `cursor-not-allowed`, sin hover; usada solo mientras `busy`. |

El indicador de selección no depende solo del color: incluye check visible y el
estado `aria-checked` ya existente.

### 5.4. Cantidad elevada de candidaturas

- Cuadrícula adaptable: una columna en móvil, dos en tablet y tres en escritorio;
  valorar una cuarta columna solo si el ancho real lo permite sin comprimir el
  nombre ni la foto.
- Dimensiones uniformes y separación consistente (`gap` de 16–24 px).
- No introducir paginación, filtros, búsqueda ni ordenamiento nuevo: no forman
  parte del flujo actual y podrían alterar la neutralidad.
- Conservar el orden de `ballot.candidates` enviado por el backend; no
  reordenar alfabéticamente ni por posición.
- Fotografías con carga diferida y decodificación asíncrona para listas largas.
- Evitar animaciones de entrada por tarjeta.

---

## 6. Estrategia visual para el respaldo de fotografías

### 6.1. Situación actual

- La papeleta usa `photoUrl` directamente y solo renderiza `<img>` si el valor
  es truthy.
- El detalle de elección (`ElectorElectionCandidacies`) usa un avatar con icono
  `User` cuando no hay `imageUrl`, pero no cubre errores de carga ni es una
  imagen predeterminada.
- En `public/` solo existen logotipos y favicon; **no existe una imagen
  predeterminada de candidato reutilizable**.
- No hay un componente compartido de avatar de candidato.

### 6.2. Casos y respuesta

| Caso | Detección | Resultado visual |
| --- | --- | --- |
| 1. Fotografía inexistente | `photoUrl` es `null`, vacío o solo espacios. | Imagen predeterminada. |
| 2. Fotografía inválida / URL no resoluble | El navegador dispara `error` al cargar. | Imagen predeterminada. |
| 3. Error durante la carga | `onError` de la imagen. | Imagen predeterminada. |
| 4. La imagen predeterminada también falla | `onError` del respaldo. | Último recurso: icono `User` neutro sobre fondo `neutral-100`, sin icono de imagen rota. |

La URL inválida no se valida con lógica de negocio; se trata como error de
carga de la imagen. No se debe provocar un bucle de `onError`: el componente
cambia una sola vez a la imagen predeterminada y, si esta falla, pasa al icono.

### 6.3. Recurso propuesto

Se propone incorporar, en la fase de implementación, una imagen neutra de
candidato en:

`public/images/candidate-placeholder.webp`

Requisitos:

- Silueta genérica de persona, sin rasgos de género, partido, edad o etnia.
- Fondo neutro coherente con `neutral-100`/`neutral-200`.
- Recorte uniforme compatible con la proporción 4:5.
- Sin texto, logotipos ni elementos que puedan leerse como preferencia.
- Peso reducido y formato WebP o SVG accesible como imagen.

No se crea el archivo en esta etapa. Si producto prefiere un SVG inline o un
componente compartido, se decide antes de implementar. La alternativa de solo
icono `User` no cumple literalmente la referencia de «imagen predeterminada»
para los casos 1–3, aunque puede quedar como último recurso.

### 6.4. Reglas de accesibilidad de la imagen

- Fotografía real: `alt` con el nombre del candidato, por ejemplo «Fotografía de
  [nombre]».
- Imagen predeterminada: `alt=""` y `aria-hidden` si el nombre ya está visible,
  para no duplicar la lectura.
- Icono de último recurso: decorativo (`aria-hidden`).
- La tarjeta conserva su nombre accesible mediante el texto visible.

---

## 7. Propuesta de presentación de la selección y del voto en blanco

### 7.1. Selección

- Se conserva el estado `selected` y la comparación por `candidateId`.
- Un solo clic selecciona; volver a pulsar la misma tarjeta no cambia el
  mecanismo actual (sigue seleccionada).
- No se añade deselección por segundo clic si no existe hoy.
- Todas las tarjetas son focusables y accionables por teclado con el
  comportamiento actual de botones.
- El grupo mantiene `role="radiogroup"` y cada tarjeta `role="radio"` +
  `aria-checked`.
- El indicador de selección incluye check y estado anunciado; no solo color.
- La selección se deshabilita por completo durante `busy`.

**Limitación de accesibilidad existente:** usar `<button role="radio">` no
implementa la navegación nativa con flechas de un radiogroup real. Cambiar a
inputs nativos o a roving tabindex modificaría el mecanismo actual. Se conserva
como deuda documentada; el rediseño visual no la empeora.

### 7.2. Voto en blanco

- No se muestra porque la papeleta no lo ofrece.
- No se simula con una tarjeta falsa ni con un `candidateId` inventado.
- Si en el futuro el contrato incluye una opción de voto en blanco, deberá
  presentarse con la misma anatomía, tamaño de foto, jerarquía y estados que las
  candidaturas, y con una imagen/icono neutro. Esa implementación requerirá una
  tarea funcional y de contrato aparte.

---

## 8. Propuesta de rediseño del modal de confirmación

### 8.1. Dependencia de alcance

La propuesta visual del modal es la siguiente, pero **no puede implementarse
como cambio exclusivamente visual** sin autorización, porque hoy no existe paso
de confirmación. El código actual emite el voto al pulsar «Votar». Se ofrecen
dos caminos:

1. **Autorizar el paso de confirmación:** el botón «Continuar con mi voto» abre
   el modal; solo «Confirmar y emitir voto» llama a `vote(selected)`. Se conserva
   toda la lógica de `vote`, pero cambia la transición de la UI.
2. **Mantener el flujo actual:** el botón sigue emitiendo directamente; se
   rediseña su presentación y se documenta que la referencia de confirmación no
   se cumple.

La recomendación de UX es la opción 1, porque la acción es irreversible y el
sistema de diseño exige confirmación explícita para acciones críticas. La
decisión corresponde al usuario.

### 8.2. Composición del modal

- Reutilizar `Modal` con `role="alertdialog"` y tamaño `lg` o `xl`; ya aporta
  `<dialog>`, foco atrapado, cierre con Escape, backdrop y restauración de foco.
- Título: «Confirma tu intención de voto».
- Cabecera interna con icono de verificación o advertencia en círculo azul
  tenue, sin convertir el modal en una alerta roja.
- Descripción introductoria: «Revisa la información antes de emitir tu voto».
- Bloque «Elección»: nombre de la elección.
- Bloque «Tu selección»: nombre del candidato y posición. Sin ID, sin foto
  obligatoria y sin datos adicionales.
- Bloque destacado: «Una vez emitido, tu voto no se puede modificar».
- Bloque de privacidad: «Tu voto es secreto. El candidato seleccionado no se
  mostrará en el comprobante ni en el estado de participación».
- Footer: botón secundario «Revisar mi selección» y botón primario «Confirmar y
  emitir voto».
- No incluir un tercer botón, enlaces administrativos ni información de la
  elección no necesaria.
- En móvil, el contenido se apila, el footer ocupa el ancho y el modal mantiene
  márgenes cómodos sin desbordamiento.

### 8.3. Comportamiento

- Abrir el modal no emite el voto.
- «Revisar mi selección», la X, Escape y el backdrop cierran sin perder la
  selección, salvo mientras `busy`.
- «Confirmar y emitir voto» ejecuta el mismo `vote(selected)` actual.
- Mientras `busy`, deshabilitar ambos botones y bloquear el cierre para evitar
  duplicados y salidas accidentales.
- No usar temporizadores, cuenta atrás ni auto-confirmación.
- El foco inicial va al título; el botón de confirmación es alcanzable por
  teclado; al cerrar, el foco vuelve al botón que abrió el modal.
- Si la emisión falla, cerrar el modal, volver a la selección con la selección
  conservada y mostrar el error inline; no dejar el modal en un estado ambiguo.

---

## 9. Propuesta de presentación del procesamiento

- Pantalla o bloque que sustituye a la selección cuando `busy` es verdadero.
- Fondo blanco, borde neutro, icono de seguridad/urna y `Spinner`.
- Título: «Procesando tu voto».
- Descripción base: «Estamos procesando tu solicitud. No cierres esta ventana».
- Mensaje de estado único, real, según `step`; no una lista de pasos
  completados.
- `role="status"` + `aria-live="polite"` solo en el mensaje de estado, no en
  cada animación.
- Sin porcentajes, sin barra de progreso, sin tiempos estimados y sin mensajes
  de éxito anticipados.
- El estado `WAITING` debe explicar de forma breve que se protege el anonimato y
  que la espera puede tomar unos instantes; no debe prometer una duración exacta.
- Si el error ocurre, volver a la selección con la opción conservada y un
  `Alert` de error comprensible.
- Mantener el aviso de cierre de pestaña.
- No bloquear la navegación global mediante cambios de layout; no forma parte
  del rediseño y alteraría el comportamiento actual. Solo se bloquean las
  acciones de voto.

---

## 10. Propuesta de presentación del éxito y de los errores

### 10.1. Éxito

Ver §4.6. La pantalla debe ser un estado persistente de la página, no un toast
transitorio. El único dato del voto que puede aparecer es el `txId` como
comprobante; nunca el candidato.

### 10.2. Matriz de errores y estados

| Caso | Disparador | Título propuesto | Copy propuesto | Acción |
| --- | --- | --- | --- | --- |
| Error de conexión / papeleta | `ballotError` | «No pudimos cargar la votación» | «Revisa tu conexión e inténtalo de nuevo». | Sin botón nuevo si no existe un reintento de papeleta; indicar recargar. |
| Error de verificación | `status.error` | «No pudimos verificar tu participación» | «No fue posible comprobar si puedes votar. Inténtalo de nuevo». | Reutilizar `status.refresh` solo si se autoriza mostrar el reintento. |
| No habilitado | `NOT_ELIGIBLE` | «No estás habilitado para esta elección» | «Tu participación no está incluida en el padrón de este proceso». | Sin voto. |
| Elección no disponible | `ELECTION_NOT_ACTIVE` | «La votación no está disponible» | «Este proceso electoral no está abierto para recibir votos». | Sin voto. |
| Solicitud en curso | `TOKEN_PENDING` | «Hay una solicitud en curso» | «Intenta de nuevo a las [hora]». | Sin voto; conservar `retryAfter`. |
| Firma ya entregada, reporte pendiente | `SIGNATURE_DELIVERED` + `hasPendingReport` | «Estamos confirmando tu participación» | «Tu voto ya fue emitido. Estamos terminando de registrar tu participación». | Sin voto; misma familia de éxito. |
| Firma ya entregada, sin sesión | `SIGNATURE_DELIVERED` + sin reporte | «Tu papeleta ya fue emitida» | «La papeleta se emitió desde otra sesión. Contacta al administrador si necesitas ayuda». | Sin voto. |
| Ya votó / reportado | `ALREADY_VOTED`, `VOTE_REPORTED` | «Tu participación ya está registrada» | «Ya registraste tu voto en esta elección». | Sin voto; estado de participación registrada. |
| Error al procesar | `useVote.error` | «No se pudo procesar tu voto» | Mensaje existente de `errorMessage`, sin códigos ni jerga técnica. | Volver a la selección; conservar la opción; el botón actual permite reintentar. |
| Resultado incierto | `VOTE_UNCONFIRMED` | «No pudimos confirmar tu voto» | «La operación quedó en un estado incierto. No emitas un voto nuevo sin comprobar antes si la anterior fue registrada». | Mantener el mecanismo actual; no inventar un botón de “votar otra vez”. |
| Sin candidaturas | `candidates.length === 0` | «Esta elección no tiene candidaturas disponibles» | «No hay opciones para seleccionar en este momento». | Sin botón de voto. |

Reglas:

- No exponer códigos HTTP, excepciones, `error.code`, endpoints ni «ver consola».
- No convertir un estado informativo en error rojo.
- No prometer una causa que el sistema no conoce.
- El estado de «ya votó» conduce visualmente a participación registrada, nunca a
  la selección.
- Cuando el resultado es incierto, no se debe habilitar un camino que emita un
  voto nuevo sin la comprobación correspondiente. El flujo actual reutiliza el
  mismo `nullifier` y la misma sesión; la propuesta visual debe explicarlo sin
  revelar detalles técnicos y sin cambiar la lógica.

---

## 11. Criterios de neutralidad electoral

La neutralidad se verifica con estas reglas:

1. Todas las candidaturas usan el mismo componente, dimensiones, padding, radio,
   tamaño de fotografía, tipografía y paleta.
2. La única diferencia visual permitida es el estado de selección: borde azul
   principal, fondo azul muy tenue, check y transición discreta.
3. No se asignan colores, sombras, badges, iconos ni acentos por candidatura.
4. No se muestran partidos, listas, números de orden, identificadores internos ni
   estadísticas.
5. No se reordena la lista enviada por el backend ni se destaca la primera
   tarjeta.
6. No se usan etiquetas como «recomendado», «favorito», «popular» ni similares.
7. La opción de voto en blanco, si existiera, tendría exactamente la misma
   jerarquía; hoy no existe y no se simula.
8. La foto faltante recibe el mismo respaldo neutro en todas las tarjetas.
9. La acción primaria es única y no cambia según la candidatura.
10. Prueba de neutralidad: si se reemplazan los nombres y las fotos, todas las
    tarjetas deben seguir siendo visualmente indistinguibles salvo por su
    contenido.

---

## 12. Aplicación de los estándares de la skill `impeccable`

### 12.1. Localización y alcance

La skill está disponible dentro del repositorio autorizado:

- `.agents/skills/impeccable/SKILL.md`
- `.agents/skills/impeccable/reference/operate.md`
- `.agents/skills/impeccable/reference/adapt.md`
- `.agents/skills/impeccable/reference/harden.md`
- `.agents/skills/impeccable/reference/clarify.md`

No se ejecutó el launcher `scripts/impeccable context` porque la tarea prohíbe
salir del repositorio y el launcher puede requerir un binario externo. Se siguió
la ruta de lectura directa indicada por la propia skill. No existe `AGENTS.md`
en la raíz, `PRODUCT.md` ni `DESIGN.md`; las convenciones se tomaron de
`docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, de los planes previos de las
tareas 244 y 245 y de los componentes reales.

### 12.2. Modo de la superficie

La papeleta es **Operate**: el votante entra a completar una tarea concreta. La
ambición se expresa como precisión, familiaridad y contención, no como novedad
visual. La interfaz debe desaparecer en la tarea.

### 12.3. Criterios aplicados

| Criterio de `impeccable` | Aplicación |
| --- | --- |
| Familiaridad ganada | Tarjetas, botón primario, modal y estados convencionales; no se inventan affordances. |
| Product slop test | Nada de botones decorativos, tipografía display, controles raros ni movimiento gratuito. |
| Color restringido | Azul primario solo para acción y selección; verde solo para éxito; neutros para el resto. Sin color por candidatura. |
| Una familia tipográfica | Inter; escala fija; jerarquía por tamaño, peso y espaciado; `tabular-nums` en horas y comprobantes. |
| Layout estructural | La adaptación cambia columnas y apilado; no se limita a reducir tamaños. |
| Estados completos | Reposo, hover, focus, active, disabled, loading, error, empty y success en cada control relevante. |
| Movimiento funcional | Transiciones de 150–250 ms para selección y foco; sin secuencias de entrada; respeto por `prefers-reduced-motion`. |
| `Harden` | Nombres largos, muchas candidaturas, fotos ausentes o rotas, listas vacías, red caída y errores de emisión. |
| `Adapt` | Móvil primero, objetivos de 44 px, sin dependencia de hover, modal con scroll interno. |
| `Clarify` | Copy honesta sobre el procesamiento, sin progreso inventado; errores accionables sin jerga técnica. |
| Craft floor | Sin tarjetas anidadas, sin sombra + borde como elevación duplicada, sin `border-left` de color, radios de tarjeta de 12–16 px. |
| Modales | La skill los considera último recurso; aquí se justifican porque la emisión del voto es una acción irreversible que exige foco protegido y confirmación explícita. |

### 12.4. Conflictos resueltos

- La referencia pide un modal; la skill desaconseja modales genéricos. Se acepta
  porque la acción es crítica y el modal tiene una función concreta de
  confirmación, no de navegación.
- La referencia propone colores concretos; se usan los tokens existentes para no
  crear un segundo sistema visual.
- La referencia pide navegación sin distracciones; se mantiene el layout actual
  para no alterar navegación. Si se requiere ocultar menús, es una decisión de
  producto y layout, no un ajuste visual aislado.

---

## 13. Propuesta responsive y de accesibilidad

### 13.1. Responsive

| Contexto | Comportamiento |
| --- | --- |
| Escritorio (≥ 1024 px) | Contenido centrado; encabezado a ancho completo; cuadrícula de 3 columnas; botón primario alineado a la derecha; modal de tamaño `lg`/`xl`. |
| Tablet (640–1023 px) | Cuadrícula de 2 columnas; encabezado apilado si el nombre es largo; botón al ancho disponible. |
| Móvil (< 640 px) | Una columna; fotografía y texto legibles; botón primario a ancho completo; modal con márgenes, footer apilado y cuerpo con scroll; sin desbordamiento horizontal. |
| 320 px / zoom 200 % | Nombres con `break-words`, `min-w-0` en contenedores flex/grid, sin truncar información esencial. |

Reglas:

- Usar los breakpoints existentes de Tailwind (`sm`, `md`, `lg`).
- No ocultar información esencial en móvil.
- No depender de hover para seleccionar ni para entender el estado.
- El modal no debe exceder el alto de la ventana; el cuerpo hace scroll y el
  footer permanece accesible.
- No introducir scroll horizontal en ninguna etapa.

### 13.2. Accesibilidad

- Jerarquía de encabezados: un `h1` para el nombre de la elección o para la
  pregunta principal, `h2` para «Selecciona tu candidato» y para las secciones
  de estado.
- Selección: conservar `role="radiogroup"` y `role="radio"`; estado
  `aria-checked`; nombre accesible formado por nombre y posición; check visible
  además del color.
- Focus visible en tarjetas y botones con anillo de 2 px y offset.
- Objetivos táctiles: botón principal de al menos 44 px de alto; tarjetas
  amplias; cierre del modal de 44 × 44 px.
- Modal: foco atrapado por `useFocusTrap`, foco inicial en el título, Escape y
  backdrop cierran solo si no está `busy`, restauración del foco al disparador.
- Procesamiento: `role="status"` y `aria-live="polite"` en un único mensaje; no
  anunciar animaciones.
- Éxito: mover el foco al encabezado y mantener el mensaje en el DOM; no depender
  de un toast.
- Errores: `role="alert"` o `role="status"` según corresponda; asociar el texto
  al contexto; no anunciar ruido en cada render.
- Imágenes: `alt` con el nombre cuando la foto es informativa; `alt=""` en el
  respaldo decorativo.
- Movimiento reducido: el proyecto ya reduce transiciones globalmente; no usar
  movimiento como único portador de estado.
- Contraste: usar las combinaciones existentes de tokens; verificar texto
  blanco sobre `primary-500`, texto neutro sobre fondos tenues y el check sobre
  el círculo de selección.
- No modificar el comportamiento de navegación para lograr estos criterios.

**Deuda de accesibilidad documentada:** el radiogroup actual no soporta
navegación con flechas. Corregirlo requiere cambiar el mecanismo de selección o
implementar un patrón roving tabindex; no se incluye en un rediseño puramente
visual.

---

## 14. Componentes existentes que pueden reutilizarse

| Recurso | Uso propuesto |
| --- | --- |
| `Button` (`shared/components/ui/button.tsx`) | Acción principal, secundaria, estados hover/active/focus/disabled/loading. |
| `Modal` (`shared/components/ui/modal.tsx`) | Confirmación con `<dialog>`, foco atrapado, Escape, backdrop y restauración de foco. |
| `ConfirmDialog` | Alternativa si no se necesita cabecera rica; se prefiere `Modal` para el bloque de resumen y el icono. |
| `Alert` | Error de procesamiento y errores de carga contextuales. |
| `Note` | Aviso de sesión recuperable, privacidad y mensajes informativos. |
| `EmptyState` | Ausencia de candidaturas. |
| `Spinner` | Procesamiento; ya respeta movimiento reducido. |
| `Badge` | Estado de participación y, si se autoriza, etiqueta de proceso. |
| `Card` | Solo si aporta contenedor; evitar anidar tarjetas. |
| `AppLogo` / `PageHeader` | Logotipo existente en el layout. |
| `cn` | Composición condicional de clases. |
| `formatDateTime` / `formatLongDateTime` | Hora de `retryAfter` cuando sea válida; no para inventar fecha de éxito. |
| `useReducedMotion` | Ya usado por `Spinner`; no duplicar lógica. |
| `useFocusTrap` | Ya integrado en `Modal`; no reimplementar. |
| `ElectorElectionCandidacies` | Precedente visual del avatar de respaldo; su icono `User` puede inspirar el último recurso, pero el módulo `voting` no debe importar el módulo `elections`. |
| `docs/DESIGN_SYSTEM.md` | Fuente de tokens, estados, accesibilidad y neutralidad. |

---

## 15. Archivos que probablemente deberán modificarse

### 15.1. Archivos existentes

| Archivo | Cambio previsto |
| --- | --- |
| `src/pages/elector/BallotPage.tsx` | Composición visual de las etapas; conservar el orden de comprobaciones y toda la lógica de estado. |
| `src/modules/voting/components/CandidateCard.tsx` | Nueva anatomía, selección, focus, estados y fotografía con respaldo. |
| `src/modules/voting/components/index.ts` | Barrel nuevo o ampliado para los componentes de presentación del flujo. |
| `src/modules/voting/lib/errors.ts` | Solo si se aprueba una revisión de copy; no cambiar la detección ni los códigos. |

### 15.2. Componentes nuevos probables

| Archivo | Responsabilidad |
| --- | --- |
| `src/modules/voting/components/BallotHeader.tsx` | Etiqueta de proceso, nombre de elección, descripción e indicador activo. |
| `src/modules/voting/components/BallotSelection.tsx` | Título, descripción, cuadrícula y estado vacío. |
| `src/modules/voting/components/CandidatePhoto.tsx` | Imagen con respaldo en cascada y control de errores. |
| `src/modules/voting/components/VoteConfirmationDialog.tsx` | Modal de confirmación, condicionado a autorización. |
| `src/modules/voting/components/VoteProcessing.tsx` | Mensaje de procesamiento y estado por paso real. |
| `src/modules/voting/components/VoteSuccess.tsx` | Confirmación persistente de participación y comprobante. |
| `src/modules/voting/components/VoteStateCard.tsx` | Tarjeta reutilizable para estados informativos, de error y de participación. |
| `src/modules/voting/components/vote.constants.ts` | Copys de presentación y mapas de estado; no reglas de negocio. |
| `public/images/candidate-placeholder.webp` | Imagen predeterminada; se incorpora en implementación, no ahora. |

La extracción de presentación no debe mover hooks, servicios, mappers,
validaciones ni el estado de selección fuera de donde ya están. La lógica sigue
en `BallotPage`, `useVote`, `useBallot` y `useSignatureStatus`.

### 15.3. Archivos que no deben modificarse

- `src/modules/voting/hooks/useBallot.ts`
- `src/modules/voting/hooks/useSignatureStatus.ts`
- `src/modules/voting/hooks/useVote.ts`
- `src/modules/voting/lib/vote-flow.ts`
- `src/modules/voting/lib/vote-storage.ts`
- `src/modules/voting/lib/report-scheduler.ts`
- `src/modules/voting/lib/blind-rsa.ts`
- `src/modules/voting/services/voting.service.ts`
- `src/modules/voting/types/voting.types.ts` (salvo que se apruebe un campo nuevo, lo que sería cambio de contrato)
- `src/shared/config/constants.ts` (no se crean rutas)
- `src/routes/index.tsx`
- `src/shared/components/layouts/ElectorLayout.tsx` (salvo decisión explícita de layout sin navegación)
- `src/shared/components/ui/*` (salvo reutilización sin cambios)
- `src/index.css` (no se requieren estilos globales nuevos)
- `package.json` (no se instalan dependencias)

---

## 16. Riesgos y consideraciones de privacidad

| Riesgo | Impacto | Mitigación propuesta |
| --- | --- | --- |
| No existe confirmación actual | La referencia no puede cumplirse como cambio visual puro. | Decidir si se autoriza el modal; documentar el escenario alternativo. |
| No existe navegación de éxito | Añadir «Volver a mis elecciones» cambia comportamiento. | Confirmar destino (`/portal/history`) antes de implementar. |
| Voto en blanco no disponible en la papeleta | Mostrarlo sería inventar una opción. | Omitir; requerir cambio de contrato si producto lo necesita. |
| `position` es un texto libre | Podría no ser la «posición» esperada por la referencia. | Usar el campo tal cual; validar semántica con backend antes de implementar. |
| Fotografía ausente o rota | Huecos visuales y estados rotos. | Respaldo en cascada + asset neutro + último recurso con icono. |
| Muchas candidaturas | Lista larga y carga pesada. | Cuadrícula responsive, carga diferida, sin animaciones por tarjeta. |
| Duplicado de voto | Riesgo electoral crítico. | Conservar `running`, `busy`, sesión, mismo `nullifier` y `beforeunload`; el rediseño no añade disparadores. |
| Privacidad del voto | Mostrar el candidato en éxito o participación. | Prohibición explícita; éxito solo con elección, estado y comprobante. |
| `txId` vacío | Comprobante vacío o roto. | Renderizar el bloque solo si el valor no está vacío. |
| Fecha de confirmación no disponible | Inventar una hora engañosa. | Omitir hasta que el backend la exponga. |
| Errores técnicos | Exponer códigos o «ver consola». | Copy para estudiantes; sin detalles internos. |
| Resultado incierto | Reintento sin verificación. | No crear un botón alternativo; conservar la sesión y el mecanismo actual. |
| Navegación global visible | Distracción respecto de la referencia. | Mantener el layout actual; ocultar menús requiere decisión y cambio de layout. |
| `console.log` en `vote-flow.ts` | Exposición de material criptográfico en consola. | Documentar como deuda fuera del alcance; no ampliar. |
| Radiogroup no nativo | Navegación con flechas ausente. | Documentar; no cambiar el mecanismo en esta tarea. |

Consideraciones de privacidad adicionales:

- La pantalla de éxito nunca debe mostrar el candidato, su foto, su posición ni
  un resumen del voto.
- El comprobante no debe incluir información del sentido del voto.
- No se deben añadir parámetros de URL, almacenamiento local o logs con el
  candidato seleccionado.
- El resumen del modal es previo a la emisión y solo existe para revisión; no se
  persiste.
- No se debe usar la fecha del cliente como “fecha de confirmación” electoral.

---

## 17. Confirmación de que no se requieren cambios en lógica, contratos ni reglas de negocio

El rediseño visual propuesto **no requiere**:

- Cambiar endpoints, payloads, DTOs ni tipos de contrato.
- Cambiar `runVote`, `useVote`, `useBallot`, `useSignatureStatus`, los servicios,
  el almacenamiento de sesión ni el planificador de reportes.
- Cambiar las reglas de elegibilidad, estado de elección, firma, emisión,
  anonimato, voto en blanco o prevención de duplicados.
- Cambiar rutas, guards, `ROUTES` ni `API_ENDPOINTS`.
- Añadir dependencias, migraciones ni variables de entorno.
- Cambiar los estados de negocio existentes.

**Excepción de alcance:** el modal de confirmación y el botón de vuelta al
listado no existen hoy. Si se exige cumplir la referencia literalmente, ambos
introducen comportamiento nuevo (un paso de confirmación y un destino de
navegación). Deben autorizarse explícitamente antes de implementarse. Sin esa
autorización, el plan se limita al rediseño de lo existente y deja esas dos
piezas documentadas como pendientes.

---

## 18. Dudas y dependencias pendientes

1. **Especificación adjunta ausente.** `Pasted text(4).txt` no está en el
   repositorio. Se usó el texto del encargo. ¿Existe una versión dentro de
   `votium-web` que deba incorporarse al plan?
2. **Modal de confirmación.** ¿Se autoriza añadir el paso de confirmación? Es la
   única forma de cumplir la referencia y el sistema de diseño para una acción
   irreversible, pero modifica la transición actual.
3. **Destino de «Volver a mis elecciones».** ¿`/portal/history` es el destino
   correcto? Hoy la pantalla de éxito no navega a ningún sitio.
4. **Voto en blanco.** La papeleta no lo incluye. ¿Se confirma que no debe
   mostrarse y que no se ampliará el contrato en esta tarea?
5. **Semántica de `BallotCandidate.position`.** ¿Es el cargo o la posición a la
   que se postula? Se propone mostrarlo tal cual, sin número ni prefijo.
6. **Imagen predeterminada.** ¿Se autoriza crear
   `public/images/candidate-placeholder.webp` en implementación? ¿O se prefiere
   un SVG/componente compartido?
7. **Navegación durante el voto.** ¿Se mantiene el layout global con menú, o se
   requiere una vista sin navegación? Lo segundo cambia el layout y la
   navegación existentes.
8. **Reintentos de error.** ¿Se autoriza exponer `status.refresh` como botón
   «Reintentar»? Para `useBallot` no existe un reintento actual; no se propone
   inventarlo.
9. **Fecha y hora de confirmación.** No están disponibles. ¿Se omite hasta que
   el backend las exponga, o producto confirma que se use una marca local?
10. **Mensajes de error.** ¿Se mantiene el copy centralizado de
    `lib/errors.ts`, o se revisa la redacción en la capa de presentación? La
    detección y los códigos no cambian.
11. **Estado de participación ya registrada.** ¿Se muestra como éxito verde con
    «Tu participación ya está registrada» también para `ALREADY_VOTED` y
    `VOTE_REPORTED`? Es la lectura coherente con la referencia.
12. **Fotografías externas.** Si `photoUrl` apunta a un dominio sin CORS o con
    URLs caducadas, el respaldo por `onError` es la única protección visual; no
    se propone validar dominios ni hacer proxy.

---

## 19. Criterios de aceptación del plan

- [x] Se investigó el flujo completo y se identificaron todas las etapas y
      estados reales.
- [x] Se contrastó la especificación con el código y se documentaron las
      diferencias.
- [x] Se consultó la skill `impeccable` dentro del repositorio y se aplicaron sus
      criterios.
- [x] Se definió una propuesta visual para encabezado, selección, confirmación,
      procesamiento, éxito y errores.
- [x] Se contempló el respaldo de fotografías para imagen ausente, inválida y
      error de carga.
- [x] Se garantizó la neutralidad visual y la restricción de datos de las
      tarjetas.
- [x] Se contemplaron escritorio, tablet y móvil, además de accesibilidad.
- [x] Se identificaron componentes reutilizables, archivos afectados y riesgos.
- [x] Se confirmó que el rediseño no requiere cambios de lógica, contratos ni
      reglas de negocio, con las dos excepciones de alcance documentadas.
- [x] El plan se guardó en `plans/tarea-242-mejorar-flujo-votacion-votante.md` y
      no se modificó ningún otro archivo.
