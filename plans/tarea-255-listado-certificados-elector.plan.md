# Task 255 — Listado de certificados del elector

> Plan de implementación basado en
> `specs/ts-255-listado-certificados-elector-web.spec.md`.
> Solo planificación: este documento no implementa código.

## Summary

Añadir al portal del votante una nueva vista `/portal/certificates` que lista
los certificados de participación ya emitidos del elector autenticado mediante
`GET /api/v1/electors/me/certificates`. El listado se pagina con los metadatos
del backend y muestra, por cada certificado, el nombre de la elección, la fecha
y hora de votación, la fecha y hora de emisión y el código de verificación.

La vista es de solo consulta: no descarga ni regenera el PNG del certificado.
Reutiliza `DataTable` en modo `renderCard`, los helpers de fecha/código de
`modules/voting/lib/certificate` y los patrones de página del portal existentes.

## Contexto y supuestos

- No existen `AGENTS.md` ni `NAMING_CONVENTIONS.md` en el repositorio. Se siguen
  `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md` y las convenciones observadas
  en los módulos `elections`, `logs` y `voting`.
- El listado se implementa dentro de `modules/voting` porque allí viven el
  servicio, los schemas, los tipos y los helpers del certificado de TS-254. No
  se crea un módulo nuevo sin necesidad.
- El proyecto usa Zod `4.5.4`; `z.uuid()` y `z.iso` están disponibles. Para
  evitar dependencias de APIs específicas de versión en fechas, se mantiene el
  patrón existente de `z.string().refine(fecha parseable)`.
- No hay runner de pruebas automatizadas. La verificación es estática
  (`format`, `lint`, `build`) y manual.
- No se añaden dependencias, variables de entorno ni cambios de backend.
- **Desviación justificada del spec §6.1:** las constantes de tamaño de página
  se declararán y exportarán en `useMyCertificates.ts`, no en
  `shared/config/constants.ts`, para replicar el patrón de `useLogs`,
  `useUsers`, `useElectors` y `useCandidates`. En `shared/config/constants.ts`
  solo se añaden la ruta y el endpoint, que sí son compartidos.

## Affected Layers

| Capa                        | Cambio                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------ |
| `shared/config`             | Nueva ruta del portal y endpoint del listado.                                              |
| `shared/components/layouts` | Nuevo ítem de navegación “Certificados”.                                                   |
| `routes`                    | Lazy import y ruta hija `certificates` bajo `/portal`.                                     |
| `pages/elector`             | Nueva página `ElectorCertificatesPage`; solo composición.                                  |
| `modules/voting/types`      | Tipos del listado (`MyCertificateItem`, `MyCertificatesResult`).                           |
| `modules/voting/schemas`    | Validación del envelope y del item del listado.                                            |
| `modules/voting/services`   | `getMyCertificates(page, limit)`.                                                          |
| `modules/voting/hooks`      | `useMyCertificates` con paginación en URL y estados.                                       |
| `modules/voting/components` | Tarjeta y vista del listado; exportación en el barrel existente.                           |
| Backend / auth / UI base    | Sin cambios. `apiClient`, interceptor `401`, `DataTable`, `Pagination` y `Card` se reutilizan. |

## Required Changes

### 1. Constantes compartidas

En `src/shared/config/constants.ts`:

1. Añadir en `ROUTES.protected.elector`:
   - `certificates: '/portal/certificates'`.
2. Añadir en `API_ENDPOINTS.electors`:
   - `meCertificates: '/api/v1/electors/me/certificates'`.
3. No mover ni renombrar `meElections`, `participation` ni `upcomingElections`.

### 2. Navegación

En `src/shared/components/layouts/elector-nav.ts`:

1. Insertar `{ label: 'Certificados', to: ROUTES.protected.elector.certificates }`
   entre “Elecciones” y “Guía de usuario”.
2. Mantener `exact: true` solo en “Inicio”.
3. No añadir ícono: la navegación actual no los usa.

### 3. Tipos

En `src/modules/voting/types/voting.types.ts`, añadir:

```ts
export interface MyCertificateItem {
  electionId: string
  electionName: string
  votingDate: string
  verificationCode: string
  issuedAt: string
}

export interface MyCertificatesResult {
  certificates: MyCertificateItem[]
  page: number
  limit: number
  total: number
  totalPages: number
}
```

No modificar `ParticipationCertificate` ni los tipos del flujo de voto.

### 4. Schema de validación

Extender `src/modules/voting/schemas/certificate.schema.ts`:

1. Mantener `certificateSchema` y `CertificateSchemaData` de TS-254.
2. Reutilizar `requiredText` para `electionName` y `verificationCode`.
3. Añadir `myCertificateItemSchema`:
   - `electionId`: `z.uuid()`;
   - `electionName`: `requiredText`;
   - `votingDate`: `requiredText` + `refine` de fecha parseable;
   - `verificationCode`: `requiredText`;
   - `issuedAt`: `requiredText` + `refine` de fecha parseable.
4. Añadir `myCertificatesResponseSchema`:
   - `data`: `z.array(myCertificateItemSchema)`;
   - `meta`: objeto con `page`, `limit`, `total` y `totalPages`, cada uno
     `z.number().int().nonnegative()`.
5. Una respuesta inválida lanza `ZodError` y el hook la trata como error de
   consulta; no se renderizan datos parciales.

### 5. Servicio

En `src/modules/voting/services/certificate.service.ts`:

1. Añadir `getMyCertificates(page: number, limit: number): Promise<MyCertificatesResult>`.
2. Llamar a `apiClient.get(API_ENDPOINTS.electors.meCertificates, { params: { page, limit } })`
   con respuesta tipada como `unknown`.
3. Validar con `myCertificatesResponseSchema.parse(data)`.
4. Devolver:
   - `certificates: parsed.data`;
   - `page`, `limit`, `total`, `totalPages: parsed.meta.*`.
5. No registrar la respuesta, los nombres de elección ni los códigos en consola.
6. No añadir un mapper: la respuesta es 1:1 y el schema es el contrato de
   entrada, igual que en `getParticipationCertificate`.

### 6. Hook `useMyCertificates`

Crear `src/modules/voting/hooks/useMyCertificates.ts`:

1. Declarar y exportar:
   - `export const PAGE_SIZE_OPTIONS: number[] = [10, 25, 50]`;
   - `export const DEFAULT_LIMIT = 10`.
   Usar `number[]` (no `readonly`) porque `DataTable.pageSizeOptions` espera
   `number[]`.
2. Leer `page` y `limit` de `useSearchParams` con parseo defensivo:
   - `page`: entero `>= 1`, fallback `1`;
   - `limit`: solo valores de `PAGE_SIZE_OPTIONS`, fallback `DEFAULT_LIMIT`.
3. Estado local: `certificates`, `total`, `totalPages`, `isLoading`, `error`,
   `reloadKey`.
4. `setPage(nextPage)` actualiza `page` en la URL manteniendo el resto de
   parámetros.
5. `setPageSize(nextLimit)` actualiza `limit` y reinicia `page=1`.
6. `reload()` incrementa `reloadKey`.
7. Efecto `[page, limit, reloadKey, setSearchParams]`:
   - `active` flag para evitar actualizaciones tras desmontaje/cambio;
   - `setIsLoading(true)` y `setError(null)`;
   - llamar a `getMyCertificates(page, limit)`;
   - actualizar datos y metadatos;
   - si `totalPages >= 1` y `page > totalPages`, corregir la URL a
     `page=totalPages` con `{ replace: true }`;
   - en `catch`, ignorar `causedByCancel` y guardar `normalizeError(caught)`;
   - en `finally`, apagar el estado de carga solo si `active`.
8. No persistir datos en `localStorage`, `sessionStorage` ni en un store global.
9. No usar filtros ni debounce: el contrato no ofrece filtros.

### 7. Componente `MyCertificateCard`

Crear `src/modules/voting/components/MyCertificateCard.tsx`:

1. Props: `{ certificate: MyCertificateItem }`.
2. Renderizar `Card` con `CardHeader` y `CardContent`.
3. Cabecera:
   - nombre de la elección con `line-clamp-2`, sin enlace;
   - `Badge variant="success" size="sm"` con “Certificado emitido”.
4. No usar `CardTitle` (renderiza `h3`) para evitar un salto de jerarquía
   `h1 -> h3`. Usar un párrafo con los estilos tipográficos equivalentes.
5. Cuerpo con `<dl>` y pares `<dt>/<dd>`:
   - “Fecha de votación”: `formatBogotaDateTime(certificate.votingDate)` como
     `{date} · {time}`;
   - “Emitido el”: `formatBogotaDateTime(certificate.issuedAt)` como
     `{date} · {time}`;
   - “Código de verificación”: `formatVerificationCode(code).join(' ')`, en
     `font-mono`, `break-all` y `tabular-nums`.
6. Importar los helpers directamente desde
   `../lib/certificate/certificate-text`; no modificar sus firmas.
7. No añadir botones, enlaces, copiado al portapapeles ni descarga.
8. No mostrar el sentido del voto ni datos de candidaturas.

### 8. Componente `MyCertificatesView`

Crear `src/modules/voting/components/MyCertificatesView.tsx`:

1. Consumir `useMyCertificates`.
2. Calcular `errorMessage`:
   - `403`: `ERROR_MESSAGES.forbidden`;
   - otros: `error.message`;
   - sin error: `null`.
3. Renderizar `DataTable<MyCertificateItem>` con:
   - `rows={certificates}`, `total`, `totalPages`, `page`, `pageSize={limit}`;
   - `onPageChange={setPage}`, `onPageSizeChange={setPageSize}`,
     `pageSizeOptions={PAGE_SIZE_OPTIONS}`;
   - `rowKey={(certificate) => certificate.electionId}`;
   - `isLoading`, `error={errorMessage}`, `onRetry={reload}`;
   - `itemLabel="certificados"`;
   - `labels={{ tableLabel: 'Certificados de participación', loading: 'Cargando certificados…' }}`;
   - `renderCard={(certificate) => <MyCertificateCard certificate={certificate} />}`.
4. Estado vacío:
   - título “Aún no tienes certificados”;
   - descripción “Cuando participes en una elección, tu certificado aparecerá
     aquí.”;
   - ícono `Award` de Lucide;
   - acción: `Link` a `ROUTES.protected.elector.history` con el texto “Explorar
     elecciones”, reutilizando las clases visuales del botón secundario.
5. No crear barra de filtros ni `toolbarActions`.
6. Exportar `MyCertificatesView`, `MyCertificateCard` y sus props desde
   `src/modules/voting/components/index.ts`.

### 9. Página

Crear `src/pages/elector/ElectorCertificatesPage.tsx`:

1. Usar `usePage('Mis certificados')`.
2. Renderizar una `<section>` con `aria-labelledby` y cabecera tipo hero
   similar a `ElectorHistoryPage`:
   - badge “Constancias” con ícono `Award`;
   - `h1` “Tus certificados electorales”;
   - descripción “Consulta y verifica las constancias de tu participación
     electoral.”.
3. Renderizar `<MyCertificatesView />` debajo de la cabecera.
4. No incluir lógica de fetching, estado ni formateo: solo composición.

### 10. Ruta

En `src/routes/index.tsx`:

1. Añadir un `lazyImport` para `ElectorCertificatesPage`, junto a las demás
   páginas del elector.
2. Dentro de las rutas hijas de `ROUTES.protected.elector.index`, añadir:
   - `{ path: 'certificates', element: <LazilyLoaded component={ElectorCertificatesPage} /> }`.
3. No modificar `ElectorLayout`: la ruta hereda layout, `AuthGuard`, header,
   drawer y `main`.
4. No tocar rutas de gestión ni de autenticación.

### 11. Verificación de arquitectura

1. `pages/elector` solo compone; el fetching vive en `modules/voting`.
2. `modules/voting` importa únicamente de `shared` y de sus propias capas.
3. El servicio usa `apiClient`; no hay `fetch` manual ni URL base hardcodeada.
4. El schema es el contrato de entrada; no se introduce un DTO paralelo.
5. No se exponen datos del elector fuera del hook/componente.
6. No se crean abstracciones para descargas, filtros o formatos futuros.
7. No se modifica `useCertificateDownload`, el renderer PNG ni TS-254.

## Testing Plan

### Verificación estática

1. `npm run format` y `npm run format:check`.
2. `npm run lint` (incluye `eslint-plugin-jsx-a11y`).
3. `npm run build` (TypeScript estricto + Vite).
4. Confirmar que no se añadieron dependencias ni variables de entorno.

### Prueba manual del listado

1. Iniciar sesión con un elector que tenga al menos un certificado emitido.
2. Navegar a “Certificados” desde la barra de escritorio y desde el drawer
   móvil.
3. Verificar `/portal/certificates`, el título de pestaña “Mis certificados” y
   el `h1` visible.
4. Comprobar en Network que la petición es
   `GET /api/v1/electors/me/certificates?page=1&limit=10`.
5. Verificar que cada tarjeta muestra elección, fecha de votación, fecha de
   emisión y código de verificación.
6. Comprobar que las fechas corresponden a `America/Bogota` y no a la zona del
   navegador.
7. Verificar que el código se muestra completo, agrupado en bloques de 4 y sin
   desbordar en móvil.
8. Cambiar el tamaño de página: comprobar `limit` en la URL y el reinicio a
   `page=1`.
9. Navegar entre páginas y comprobar que `page` se refleja en la URL y que la
   paginación usa `meta.totalPages`.
10. Entrar con un elector sin certificados y validar el estado vacío y el enlace
    “Explorar elecciones”.

### Prueba de errores y casos límite

1. Simular offline, timeout y `5xx`: debe verse el `Alert` del `DataTable` y
   funcionar “Reintentar”.
2. Simular `403`: debe verse el mensaje de permisos.
3. Simular `401`: debe redirigir al login sin toast duplicado.
4. Forzar temporalmente `page` alto en la URL: debe corregirse a la última
   página.
5. Forzar `limit` no permitido: debe caer al valor por defecto.
6. Revisar `localStorage`/`sessionStorage` y consola: sin datos del elector.
7. Recorrer la vista solo con teclado y comprobar foco, paginación y enlace del
   vacío.
8. Probar en móvil y escritorio.

### Fuera de alcance

- Tests unitarios/integración/e2e: no hay runner configurado.
- Descarga/regeneración del certificado desde el listado.
- Validación visual pixel-perfect: se usan los componentes del design system.

## Risks

| Riesgo                                                        | Mitigación                                                                                             |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| El backend devuelve nombres de campos distintos al contrato   | El schema falla de forma controlada y se muestra error de consulta; ajustar schema/servicio si cambia. |
| `formatBogotaDateTime` lanza con fechas inválidas             | El schema valida `votingDate` e `issuedAt` antes de llegar a la tarjeta.                               |
| Bucle de recarga por corrección de `page`                     | Corregir solo si `totalPages >= 1` y `page > totalPages`, usando `replace: true`.                      |
| `meta.totalPages = 0` con datos                               | `DataTable` mantiene `totalPages` mínimo en 1 y oculta la paginación cuando `total = 0`.               |
| Salto de jerarquía de encabezados (`h1 -> h3`)                | No usar `CardTitle`; el título de la tarjeta es un párrafo estilizado.                                  |
| Código de verificación largo                                  | `break-all` + bloques de 4; no truncar ni asumir 32 caracteres.                                        |
| `pageSizeOptions` con tipo `readonly`                         | Declarar `PAGE_SIZE_OPTIONS` como `number[]`, igual que los demás módulos.                             |
| Respuestas obsoletas al cambiar página rápido                 | `active` flag en el efecto, igual que `useLogs`.                                                       |
| El ítem de nav “Certificados” activa también “Elecciones”      | `isRouteActive` compara por prefijo; `/portal/certificates` no es prefijo de `/portal/history`.         |
| Duplicación de la cabecera hero                                | Se replica el patrón visual de `ElectorHistoryPage`; no se extrae un componente sin necesidad.         |
| Datos sensibles en logs o storage                             | Revisión explícita en QA; sin `console`, sin almacenamiento y sin URLs con el código.                  |

## Architectural Validation Checklist

- [ ] La dirección de dependencias se mantiene: `pages -> modules -> shared`.
- [ ] No hay lógica de fetching en la página.
- [ ] No se introduce Prisma, backend ni DTOs de infraestructura.
- [ ] El servicio usa la abstracción `apiClient` y el interceptor global.
- [ ] No se exponen datos del elector fuera de la vista.
- [ ] No se crean módulos, barrels ni abstracciones especulativas.
- [ ] No se modifican archivos no relacionados con el listado.
- [ ] No se añaden dependencias ni configuración de entorno.

## Files

### New

- `src/pages/elector/ElectorCertificatesPage.tsx`
- `src/modules/voting/hooks/useMyCertificates.ts`
- `src/modules/voting/components/MyCertificateCard.tsx`
- `src/modules/voting/components/MyCertificatesView.tsx`

### Modified

- `src/shared/config/constants.ts`
- `src/shared/components/layouts/elector-nav.ts`
- `src/routes/index.tsx`
- `src/modules/voting/types/voting.types.ts`
- `src/modules/voting/schemas/certificate.schema.ts`
- `src/modules/voting/services/certificate.service.ts`
- `src/modules/voting/components/index.ts`

### Unchanged

- Backend y contratos HTTP.
- `apiClient`, interceptor `401`, `normalizeError`.
- `DataTable`, `Pagination`, `Card`, `Badge`, `Button`, `Link`, `Skeleton`,
  `EmptyState`, `Alert`.
- `useCertificateDownload`, `certificate-renderer`, `certificate-text`,
  `DownloadCertificateButton` y la pantalla de éxito del voto.
- `ElectorLayout`, `ManagementLayout` y las rutas existentes.

## Open Decisions

1. Confirmar con backend si `electionId` está garantizado como UUID válido en
   todos los entornos. Si no, relajar el schema a string no vacío.
2. Confirmar si el backend puede devolver `data` no vacío con
   `totalPages: 0`; de ser posible, definir prioridad de datos vs. metadatos.
3. Confirmar si se desea en el futuro una acción de descarga desde la tarjeta;
   queda explícitamente fuera de esta tarea.
