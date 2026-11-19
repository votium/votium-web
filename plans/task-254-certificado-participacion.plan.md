# Task 254 — Certificado de participación electoral

> Plan de implementación basado en `specs/ts-254-certificado-participacion-electoral-web.spec.md`.
> Solo planificación: este documento no implementa código.

## Summary

Añadir en la pantalla de éxito del voto (`VoteSuccess`) un botón secundario
“Descargar certificado”. Al pulsarlo, se consulta
`GET /api/v1/electors/me/elections/{electionId}/certificate` con el `apiClient`
existente, se valida la respuesta, se dibuja un certificado A4 (2480×3508 px) en
un `<canvas>` y se descarga como PNG con el nombre
`certificado-votium-{voterCode}.png`.

El certificado usa los tokens de color y la tipografía del aplicativo, el logo
`public/votium.png` y la fecha/hora de `America/Bogota`. El footer muestra el
código de verificación en texto; no incluye QR ni URL de verificación.

No se persisten datos del votante, no se registran en consola y el documento no
revela el sentido del voto.

## Contexto y supuestos

- No existen `AGENTS.md` ni `NAMING_CONVENTIONS.md` en el repositorio. Se siguen
  `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md` y las convenciones observadas
  en el módulo `voting`.
- El módulo `voting` no tiene barrels para `services/`, `hooks/`, `types/` ni
  `schemas/`; las importaciones son directas. Solo existe
  `components/index.ts`. El plan respeta esa estructura y evita crear barrels
  especulativos.
- El repositorio está actualizado a `origin/develop` (84307c9).
- No hay runner de pruebas automatizadas. La verificación es estática
  (`format`, `lint`, `build`) y manual.
- No se añaden dependencias ni variables de entorno: el certificado no usa QR.
- Los colores se leen en runtime de las CSS variables del tema. Los valores
  actuales se usan solo como fallback.
- **Riesgo funcional a validar en QA manual:** `runVote` programa el
  reporte de participación (`POST .../voted`) entre 2 y 10 minutos después del
  voto (`report-scheduler.ts`). Si el endpoint del certificado depende de ese
  reporte, el botón podría recibir `403/404` justo después de votar. No se
  resuelve de forma preventiva: se mantiene el riesgo y se valida emitiendo un
  voto real durante las pruebas manuales. Si ocurre, definir reintento o un
  mensaje de “participación en confirmación” sin romper el anonimato.
- La única persistencia involucrada es la ya existente del reporte diferido
  (`userId` + `electionId` en `localStorage`). Este plan no la modifica ni guarda
  datos del certificado en ningún almacenamiento.

## Affected Layers

| Capa                   | Cambio                                                                                          |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `shared/config`        | Endpoint base y constantes del certificado.                                                      |
| `shared`               | Sin cambios funcionales en `apiClient`, `notify`, `Button` ni `download`.                        |
| `modules/voting`       | Nuevo servicio, schema, hook, librería de render y componente de botón.                          |
| `modules/voting/types` | Nuevo tipo de dominio `ParticipationCertificate`.                                                |
| `pages/elector`        | `BallotPage` pasa `electionId` a `VoteSuccess`.                                                  |
| `styles`               | Importación de los itálicos de Inter necesarios.                                                 |
| Backend / rutas / auth | Sin cambios. El `401` sigue delegado al interceptor global.                                      |

## Required Changes

### 1. Dependencias y configuración

1. No añadir dependencias nuevas. El render usa Canvas 2D nativo.
2. No añadir variables de entorno. La URL pública solo era necesaria para el QR.
3. No modificar `package.json`, `package-lock.json`, `.env.example`, `env.d.ts`,
   `env.config.ts`, `Dockerfile` ni el workflow de CI.
4. No escribir URLs de verificación en el código.

### 2. Constantes

En `src/shared/config/constants.ts`:

1. Añadir a `API_ENDPOINTS.electors`:
   - `meElections: '/api/v1/electors/me/elections'`.
2. Añadir constantes del certificado:
   - prefijo de archivo `certificado-votium`.
3. No duplicar la URL base del API.

### 3. Tipo y validación de la respuesta

1. Añadir `ParticipationCertificate` en
   `src/modules/voting/types/voting.types.ts` con los 5 campos del contrato:
   `electionName`, `votingDate`, `voterName`, `voterCode`, `verificationCode`.
2. Crear `src/modules/voting/schemas/certificate.schema.ts` con Zod:
   - objeto con los 5 campos;
   - strings no vacíos;
   - `votingDate` debe ser una fecha parseable;
   - tipo inferido alineado con el tipo de dominio.
3. La validación se ejecuta en el servicio antes de devolver los datos. Una
   respuesta incompleta o inválida se trata como error de generación.
4. No se valida el formato interno de `voterCode` ni de `verificationCode`.

### 4. Servicio de consulta

Crear `src/modules/voting/services/certificate.service.ts`:

1. Función `getParticipationCertificate(electionId: string)`.
2. Construir la URL con
   `${API_ENDPOINTS.electors.meElections}/${electionId}/certificate`.
3. Usar `apiClient` (cookie HttpOnly, sin headers manuales).
4. Validar la respuesta con el schema y devolver el objeto tipado.
5. No registrar la respuesta ni datos del votante.
6. Propagar el `ApiError` normalizado por el interceptor.

### 5. Librería de render del certificado

Crear `src/modules/voting/lib/certificate/` con responsabilidades separadas.

#### 5.1 `theme.ts`

1. Leer las CSS variables del tema desde
   `getComputedStyle(document.documentElement)`:
   - `--color-primary-500`;
   - `--color-accent-500`;
   - `--color-neutral-900`;
   - `--color-neutral-600`;
   - `--color-neutral-200`.
2. Resolver fallbacks a los valores actuales si una variable falta.
3. Exponer fondo blanco y strings de fuente:
   - Inter 400/500/600/700;
   - Inter itálica 400/600;
   - monoespaciada del sistema para el código de verificación.

#### 5.2 `certificate-text.ts`

1. Formatear `votingDate` a `America/Bogota` con `Intl.DateTimeFormat('es-CO')`:
   - fecha larga (`17 de noviembre de 2026`);
   - hora de 12 horas (`10:04 a. m.`).
2. Rechazar fechas inválidas.
3. Medir y ajustar el nombre del votante:
   - una línea;
   - tamaño inicial 250, mínimo 120;
   - truncar con elipsis si aún no cabe.
4. Repartir el nombre de la elección en máximo 2 líneas:
   - tamaño inicial 100, mínimo 72;
   - truncar la segunda línea si es necesario.
5. Medir el título “Certificado de participación” a 150 px: si excede el ancho
   útil, reducirlo solo lo necesario para que quepa en una línea.
6. Agrupar `verificationCode` en bloques de 4 caracteres y repartirlo en líneas
   de 16 caracteres. Para el ejemplo de 32 caracteres deben salir 2 líneas.
7. Helpers puros y testeables manualmente; sin acceso al DOM salvo el contexto
   de canvas recibido.

#### 5.3 `certificate-renderer.ts`

1. Exponer `generateParticipationCertificatePng(data, options)` y devolver un
   `Blob` PNG.
2. Crear el canvas de 2480×3508 px.
3. Esperar `document.fonts.ready` y cargar explícitamente los pesos usados
   (incluidos los itálicos).
4. Cargar `public/votium.png` y esperar su decodificación; si falla, rechazar la
   generación.
5. Dibujar en este orden:
   - fondo blanco;
   - marca de agua al 7 % de opacidad, 2200 px, esquina inferior derecha,
     recortada por el borde;
   - franja primaria de 70 px + filo de acento de 8 px;
   - cabecera, título, nombre, barra, elección, fecha/hora y nota;
   - footer blanco con divisor y textos del código de verificación.
   La marca de agua debe teñirse con el color de acento (no dibujar el logo azul
   original): dibujar el logo en un canvas auxiliar, aplicar
   `globalCompositeOperation = 'source-in'` con el acento y luego volcar ese
   canvas al principal con `globalAlpha = 0.07`.
6. Respetar márgenes izquierdo 260 px y derecho 240 px.
7. Convertir con `canvas.toBlob(..., 'image/png')`; si devuelve `null`, lanzar
   error.
8. No persistir datos ni exponerlos fuera de la función.

#### 5.4 `index.ts`

Exportar únicamente la función pública del renderer y los tipos de opciones
necesarios. No exponer helpers internos.

### 6. Hook de descarga

Crear `src/modules/voting/hooks/useCertificateDownload.ts`:

1. Envolver la acción con `useAsyncAction` para bloquear dobles clics y
   normalizar errores.
2. Flujo:
   - obtener el certificado;
   - generar el PNG;
   - descargarlo con `triggerBrowserDownload`;
   - nombre `certificado-votium-{voterCode}.png`.
   La acción devuelve `void`; no devuelve el objeto del certificado, para no
   retener datos del votante en el estado del hook.
3. Exponer `downloadCertificate` e `isGenerating`.
4. Mapear errores en `onError`:
   - `401`: no mostrar toast; el interceptor global redirige;
   - `403` / `404`: “No encontramos un voto registrado para esta elección.”;
   - red, timeout, `5xx`, respuesta inválida o fallo de canvas:
     “No pudimos generar el certificado. Inténtalo de nuevo.”.
5. No registrar el error crudo, la respuesta ni datos del votante.
6. No usar `localStorage`, `sessionStorage` ni estado global persistente.

### 7. Botón de descarga

Crear `src/modules/voting/components/DownloadCertificateButton.tsx`:

1. Recibir `electionId`.
2. Renderizar `Button` compartido:
   - `variant="secondary"`;
   - `size="lg"`;
   - icono `Download` de Lucide;
   - `isLoading={isGenerating}`;
   - `disabled={isGenerating}`;
   - `loadingText="Generando certificado…"`;
   - `aria-label="Descargar certificado de participación"`.
3. `onClick` invoca `downloadCertificate`.
4. Ancho completo en móvil y automático desde `sm`.
5. Exportar desde `src/modules/voting/components/index.ts`.

### 8. Integración en la pantalla de éxito

1. Modificar `VoteSuccess.tsx`:
   - añadir `electionId: string` a sus props;
   - renderizar `DownloadCertificateButton` debajo de “Volver a mis
     elecciones”, sin alterar la acción principal;
   - mantener el foco inicial en el título.
2. Modificar `BallotPage.tsx`:
   - pasar `electionId` a `VoteSuccess` cuando exista `receipt`.
3. No mostrar el botón en estados que no sean de voto registrado con éxito.
   `VoteSuccess` ya solo se renderiza en ese caso.
4. No modificar el flujo de voto ni sus contratos.

### 9. Tipografía

1. Importar en `src/index.css`:
   - `@fontsource/inter/400-italic.css`;
   - `@fontsource/inter/600-italic.css`.
2. Mantener los imports actuales de 400/500/600/700.
3. No introducir una familia serif nueva.

### 10. Verificación de arquitectura

1. `pages` solo compone; la lógica queda en `modules/voting`.
2. `modules/voting` importa únicamente de `shared`.
3. El servicio usa `apiClient`; no hay `fetch` manual ni URL base escrita a mano.
4. No se introduce un DTO paralelo: la respuesta es 1:1 y el schema actúa como
   contrato de entrada.
5. No se exponen datos del votante fuera del hook/renderer.
6. No se añaden abstracciones para futuros formatos (PDF, otros certificados).

## Testing Plan

### Verificación estática

1. `npm run format` y `npm run format:check`.
2. `npm run lint` (incluye `eslint-plugin-jsx-a11y`).
3. `npm run build` (TypeScript estricto + Vite).
4. Comprobar que no se añadieron dependencias ni variables de entorno.

### Prueba manual del flujo

1. Votar en una elección activa y llegar a `VoteSuccess`.
2. Comprobar que “Descargar certificado” aparece debajo de la acción principal.
3. Pulsar y verificar:
   - botón deshabilitado y texto “Generando certificado…”;
   - descarga automática;
   - retorno al estado normal.
4. Verificar el PNG:
   - 2480×3508 px;
   - nombre `certificado-votium-{voterCode}.png`;
   - márgenes, franja, cabecera, título, nombre, elección, fecha/hora, nota,
     marca de agua y footer;
   - código de verificación visible en el footer, sin QR ni URL.
5. Probar con el ejemplo del spec y con
   “María Fernanda de los Ángeles Rodríguez Hernández”.
6. Probar con un nombre de elección largo.
7. Comprobar que la fecha y hora coinciden con `America/Bogota`, no con la zona
   del navegador.
8. Simular `403`, `404`, `401`, offline, timeout y `5xx`.
9. Repetir la descarga inmediatamente después del voto y, si es posible, tras el
   periodo del reporte diferido, para detectar la carrera con `reportVoted`.
10. Hacer doble clic rápido y confirmar una sola generación.
11. Revisar `localStorage`/`sessionStorage` y consola: sin datos del votante.
12. Recorrer la pantalla solo con teclado.
13. Probar en móvil y escritorio.

### Cobertura futura (fuera de alcance)

- Tests del formateo de fechas y del ajuste de texto si se incorpora un runner.
- Test del contrato del schema con respuestas válidas e inválidas.
- Snapshot o comparación visual del canvas no se contempla en esta tarea.

## Risks

| Riesgo                                              | Mitigación                                                                                           |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Fuentes/logo no cargados a tiempo                   | Esperar `document.fonts.ready`, cargar pesos explícitos y esperar `Image.decode()`.                  |
| Cambios futuros en los tokens de color              | Leer CSS variables en runtime y mantener fallbacks; no hardcodear colores en el layout.              |
| Nombre o elección muy largos                        | Helpers de medición, reducción de tamaño y truncado con elipsis; QA con casos extremos.              |
| PNG pesado en móviles de gama baja                  | Tamaño exigido por el requisito; validar rendimiento manualmente.                                    |
| `verificationCode` con longitud distinta a 32       | Repartir en líneas de 16 caracteres; no truncar el valor; ajustar verticalmente si hay más líneas.   |
| `403` y `404` con significados distintos en backend | Tratar ambos con el mismo mensaje funcional definido por el requisito.                               |
| `401` con toast duplicado                           | No notificar en el hook; confiar en el interceptor global.                                           |
| Respuesta inválida con campos extra                 | El schema valida los 5 campos requeridos; los extras se ignoran.                                     |
| Certificado no disponible justo después de votar    | El reporte de participación se difiere 2–10 min. Confirmar con backend si el certificado depende de él; si sí, definir reintento o mensaje de “participación en confirmación” sin romper el anonimato. |
| Datos sensibles en logs o storage                   | Revisión explícita en QA; no usar `console` ni almacenamiento; el object URL se revoca al descargar. |

## Open Decisions

1. Validar en la prueba manual del voto si el certificado está disponible
   inmediatamente o si depende del reporte diferido de participación. Si depende,
   definir el comportamiento de la UI y el mensaje para ese caso.
2. Confirmar si se desea un toast de éxito adicional tras la descarga. El plan
   actual no lo añade.

## Files

### New

- `src/modules/voting/schemas/certificate.schema.ts`
- `src/modules/voting/services/certificate.service.ts`
- `src/modules/voting/hooks/useCertificateDownload.ts`
- `src/modules/voting/lib/certificate/theme.ts`
- `src/modules/voting/lib/certificate/certificate-text.ts`
- `src/modules/voting/lib/certificate/certificate-renderer.ts`
- `src/modules/voting/lib/certificate/index.ts`
- `src/modules/voting/components/DownloadCertificateButton.tsx`

### Modified

- `src/shared/config/constants.ts`
- `src/modules/voting/types/voting.types.ts`
- `src/modules/voting/components/VoteSuccess.tsx`
- `src/modules/voting/components/index.ts`
- `src/pages/elector/BallotPage.tsx`
- `src/index.css`

### Unchanged

- Backend, contratos HTTP y `apiClient`.
- Rutas existentes y flujo de votación.
- `src/modules/voting/lib/report-scheduler.ts` y el retraso del reporte de
  participación; no se modifica para esta tarea.
- `Button`, `notify`, `triggerBrowserDownload` y `useAsyncAction`.
