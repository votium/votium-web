# Tarea 117 — Detalle de elección para votante

## Objetivo

Construir la vista de detalle de una elección en el portal del votante
(`/portal/elections/:id`), reutilizando el detalle existente de
`GET /api/v1/elections/{id}` y consultando la participación del votante con
`POST /api/v1/electors/{id}/has-voted`.

## Decisiones confirmadas

- La verificación de participación es `POST /api/v1/electors/{id}/has-voted`
  con body `{ electionId }`.
- La respuesta se interpreta como `{ electionId, electorId, hasVoted }`.
- Los permisos de participación los valida el backend; el frontend solo
  comprueba el rol `ELECTOR` (ya garantizado por `ElectorLayout`) y `hasVoted`.
- «Ver resultados» solo se ofrece con `currentStatus === 'PUBLISHED'`.
- Las acciones navegan a `/portal/elections/:id/vote` y
  `/portal/elections/:id/results`.
- «Volver» navega a `/portal`.

## Cambios críticos

1. Ampliar el detalle de elección con `electionCode` (DTO, dominio y mapper).
2. Añadir el contrato, servicio, mapper y hook de participación del votante en
   el módulo `elections` para no duplicar la integración del detalle.
3. Crear los componentes de la vista del votante:
   - tarjeta de información,
   - listado de candidaturas,
   - acciones contextuales.
4. Sustituir el placeholder de `ElectorElectionPage` por la vista real.
5. Añadir las rutas por elección para votar y consultar resultados, usando las
   páginas placeholder existentes como destino provisional.
6. Mantener el enlace a la guía de usuario que ya existía en la página.

## Archivos afectados

### Nuevos

- `src/modules/elections/components/ElectorElectionDetailView.tsx`
- `src/modules/elections/components/ElectorElectionDetailCard.tsx`
- `src/modules/elections/components/ElectorElectionCandidacies.tsx`
- `src/modules/elections/components/ElectorElectionActions.tsx`
- `src/modules/elections/hooks/useElectionParticipation.ts`

### Modificados

- `src/modules/elections/types/election.types.ts`
- `src/modules/elections/types/election.dto.ts`
- `src/modules/elections/types/index.ts`
- `src/modules/elections/mappers/election.mapper.ts`
- `src/modules/elections/services/election.service.ts`
- `src/modules/elections/services/index.ts`
- `src/modules/elections/hooks/index.ts`
- `src/modules/elections/components/index.ts`
- `src/modules/elections/index.ts`
- `src/pages/elector/ElectorElectionPage.tsx`
- `src/shared/config/constants.ts`
- `src/routes/index.tsx`

## Comportamiento de la interfaz

- **Carga:** skeleton con `role="status"` y texto accesible.
- **Error de detalle:** `Alert` + botón «Reintentar».
- **Participación cargando:** se oculta la acción de votar y se anuncia la
  verificación con `role="status"`.
- **Error de participación:** `Alert` + «Reintentar»; nunca se muestra «Votar».
- **Ya votó:** mensaje informativo permanente; no se muestra «Votar».
- **Puede votar:** solo si `ACTIVE`, participación cargada y `hasVoted=false`.
- **Resultados:** solo si `PUBLISHED`.
- **Sin candidaturas:** `EmptyState`.
- **Imágenes:** `alt` con el nombre del candidato; placeholder si no hay imagen.

## Riesgos e impactos

- El contrato de `has-voted` no existía en el repositorio; se implementa según
  la confirmación del usuario. Si el backend devuelve otros nombres de campo,
  habrá que ajustar el DTO y el mapper.
- Las rutas `/portal/elections/:id/vote` y `/portal/elections/:id/results` no
  existían en `develop`; se registran con las páginas placeholder actuales para
  evitar enlaces muertos, sin implementar el flujo de votación ni resultados.
- `electionCode` se añade como campo obligatorio del dominio con fallback vacío
  en el mapper para no romper respuestas antiguas.
- No se modifica la vista administrativa ni el flujo de autenticación.

## Verificación

`npm run format` → `npm run lint` → `npm run build`.
