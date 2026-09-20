# Tarea 115 — Guía de usuario para votar

> Objetivo: implementar la vista `/portal/guide` (`ElectorGuidePage`), hoy un
> placeholder, reutilizando los componentes genéricos **Accordion** y
> **Stepper** creados en `shared/components/ui`, como una guía de votación
> _data-driven_ (pasos con exclusividad de apertura, indicadores numerados
> conectados y Siguiente/Anterior), una sección de conceptos relevantes sobre
> estados de la elección, y enlaces de entrada desde Landing, Historial y
> Detalle. Al final de la implementación se rellena la página con contenido
> de prueba para validar la interfaz.

---

## 1. Decisiones confirmadas

| Tema                       | Decisión                                                                                                                                                                                                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Componentes reutilizables  | Se crean **`Accordion`** y **`Stepper`** en `src/shared/components/ui/` (componentes base reutilizables, patrón `lowercase.tsx` y checklist de `DESIGN_SYSTEM.md` §22). La guía los **compone**: `Stepper` usa `Accordion` internamente para los paneles. Quedan exportados desde el barrel `ui/index.ts` con sus tipos. |
| Fuente de datos            | Módulo de feature **TS tipado** `src/modules/voting-guide/` con `types/` y `data/`. Contenido estático en español, sin librería i18n (convención es-ES del proyecto). Extensión justificada de la estructura de módulos de `ARCHITECTURE.md` (`data/` para contenido: no hay API/hooks/services).                        |
| Resaltado de texto         | Descripciones como **segmentos tipados** `{ text, tone: 'normal' \| 'strong' \| 'highlight' }`. Sin dependencias nuevas (se descarta markdown y `react-markdown`). `strong` → `<strong>`; `highlight` → resaltado con acento (par verificado AA).                                                                        |
| Enlazabilidad desde vistas | Las tres vistas son placeholders (serán Tareas 17-22). **Se añade ya un CTA "Guía de usuario"** a Landing, Historial y Detalle para que el enrutado sea verificable hoy; el plan documenta que las vistas reales deben conservarlo.                                                                                      |
| Comportamiento acordeón    | Estado inicial: todos los pasos **colapsados**. Un solo paso abierto a la vez (abrir otro colapsa el anterior; clic sobre el abierto lo colapsa). Botones **Siguiente/Anterior** dentro del panel abierto. `Accordion` soporta `type="single"`(exclusivo) y `"multiple"`; la guía usa `"single"`.                        |
| Estados de elección        | Se usan los estados oficiales de `DESIGN_SYSTEM.md` §15.1 (`CREATED → PENDING → ACTIVE → CLOSED → PUBLISHED`), agrupados en 3 conceptos legibles para el elector: **Borrador** (CREATED/PENDING), **Activa** (ACTIVE), **Finalizada** (CLOSED/PUBLISHED). Se indica cuándo consultar resultados.                         |
| Reuso de UI base           | `Button`, `Badge`, `Note` de `@/shared/components/ui` reutilizados en la guía y en el propio `Stepper` (navegación Siguiente/Anterior).                                                                                                                                                                                  |
| Imágenes                   | Campo `image` opcional por paso (`{ src, alt }`). Render condicional: si existe, `<img>`; si no, se omite. Para validar el render condicional, **un paso de prueba usa un asset público existente** (p.ej. `/votium.png`) y se documenta su reemplazo posterior por `public/guide/<archivo>.webp`.                       |
| Datos de prueba            | Al final de la implementación se completa `data/voting-guide.ts` con **contenido de prueba** que ejercita: segmentos `strong` y `highlight`, un paso con imagen (asset existente), y textos legibles en 375px. Sirve para validar interfaz, contraste y responsive antes de afinar la redacción definitiva.              |
| Integración existente      | Ruta `/portal/guide` ya registrada (`routes/index.tsx` línea 183, lazy) y ítem "Guía de usuario" ya presente en `ELECTOR_NAV` (Tarea 119). No se modifican rutas ni constantes.                                                                                                                                          |

---

## 2. Archivos

### 2.1 Nuevos — `shared/components/ui`

| Archivo                                  | Responsabilidad                                                                                                                                                                    |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/accordion.tsx` | Acordeón accesible genérico: `type: 'single' \| 'multiple'`, controlado o no, `aria-expanded`/`aria-controls`, paneles `role="region"`, roving tabindex y flechas.                 |
| `src/shared/components/ui/stepper.tsx`   | Stepper vertical genérico: indicadores numerados conectados por línea, apertura exclusiva (usa `Accordion` internamente), navegación opcional Siguiente/Anterior dentro del panel. |

### 2.2 Nuevos — módulo `voting-guide`

| Archivo                                                       | Responsabilidad                                                                                                                                     |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/modules/voting-guide/types/voting-guide.types.ts`        | Tipos del contenido: `GuideTextTone`, `GuideTextSegment`, `GuideStep`, `GuideConcept`.                                                              |
| `src/modules/voting-guide/types/index.ts`                     | Barrel (re-exporta los tipos).                                                                                                                      |
| `src/modules/voting-guide/data/voting-guide.ts`               | Contenido: `GUIDE_STEPS: GuideStep[]` (4 pasos) y `GUIDE_CONCEPTS: GuideConcept[]` (3 conceptos), en español, con los datos de prueba del paso 3.4. |
| `src/modules/voting-guide/components/GuideText.tsx`           | Renderiza `GuideTextSegment[]` (sin dependencias, semántico: `<strong>` y resaltado con acento).                                                    |
| `src/modules/voting-guide/components/VotingGuideSteps.tsx`    | Compone `Stepper` con `GUIDE_STEPS`: mapea cada paso a un ítem (título + panel con `GuideText` e imagen) y habilita Siguiente/Anterior.             |
| `src/modules/voting-guide/components/VotingGuideConcepts.tsx` | Sección "Conceptos relevantes": tarjetas con `Badge` de estado + `Note` sobre cómo/cuándo consultar resultados.                                     |
| `src/modules/voting-guide/components/index.ts`                | Barrel.                                                                                                                                             |
| `src/modules/voting-guide/index.ts`                           | Barrel del módulo (re-exporta componentes, datos y tipos).                                                                                          |

### 2.3 Modificados

| Archivo                                     | Cambio                                                                                                                                                                                  |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/shared/components/ui/index.ts`         | Re-exportar `Accordion`, `Stepper` y sus tipos (`AccordionProps`, `AccordionItem`, `AccordionType`, `StepperProps`, `StepperItem`).                                                     |
| `src/pages/elector/ElectorGuidePage.tsx`    | Reemplazar el placeholder: `usePage('Guía de usuario')`, un `h1`, párrafo intro, `<VotingGuideSteps>` y `<VotingGuideConcepts>`. Composición pura.                                      |
| `src/pages/elector/ElectorLandingPage.tsx`  | Añadir CTA "Guía de usuario" que enlaza a `ROUTES.protected.elector.guide` (vía `children` de `PagePlaceholder`). Documentar que la vista real (Tareas 17-22) debe conservar el enlace. |
| `src/pages/elector/ElectorHistoryPage.tsx`  | Ídem que Landing.                                                                                                                                                                       |
| `src/pages/elector/ElectorElectionPage.tsx` | Ídem que Landing.                                                                                                                                                                       |
| `src/pages/dev/ComponentsShowcasePage.tsx`  | Añadir secciones demo de `Accordion` y `Stepper` (opcional pero recomendado para validar su reuso y mantener el showcase al día).                                                       |

### 2.4 Sin cambios

- `src/routes/index.tsx` (ruta y lazy-load ya existen).
- `src/shared/config/constants.ts` (`ROUTES.protected.elector.guide` ya existe).
- `src/shared/components/layouts/elector-nav.ts`, `ElectorLayout.tsx` (nav ya incluye la guía).
- Resto de componentes `shared/components/ui` (solo se consumen).
- `package.json` (sin dependencias nuevas).

---

## 3. Detalles de implementación

### 3.1 `accordion.tsx` (genérico, accesible)

- **API**: `items: AccordionItem[]` con `{ id: string; header: ReactNode; panel: ReactNode }`; `type?: 'single' | 'multiple'` (default `'single'`); uso controlado (`value: string[]`, `onValueChange`) o no controlado (estado interno); `className`.
- Cada ítem: header envuelto en `<button type="button">` con `aria-expanded` y `aria-controls` (id del panel `{id}-panel`); panel `role="region"` con `aria-labelledby` (id del header `{id}-trigger`) montado oculto cuando colapsa (no solo `hidden` visual).
- **Teclado** (§20.2): Enter/Space alterna; ArrowUp/ArrowDown y Home/End con roving tabindex de un solo tab stop entre triggers. Si un panel colapsa y el foco está dentro, retorna a su trigger.
- Checklist base de `shared/ui` (`DESIGN_SYSTEM.md` §22): estados default/hover/active/focus/disabled y variantes si aplican; `focus-visible:ring-2 ring-primary-500`.

### 3.2 `stepper.tsx` (genérico, compone `Accordion`)

- **API**: `items: StepperItem[]` con `{ id: string; title: string; content?: ReactNode }`; `navigation?: boolean` (activa Siguiente/Anterior, default `true`); `labelPrev`/`labelNext` configurables; `className`.
- **Estado**: `openId: string | null` (inicia `null` → todo colapsado); se pasa a `Accordion` como controlado (`type="single"`, `value={openId ? [openId] : []}`).
- **Visual**: lista `ol` vertical. Cada ítem = tarjeta `rounded-lg border border-neutral-200 bg-white shadow-sm`. Columna izquierda con indicador circular numerado (**activo/visitado**: `bg-primary-500 text-white`; **colapsado**: `bg-neutral-100 text-neutral-600`) y línea conectora `bg-neutral-200` entre indicadores. Trigger = número + título + `ChevronDown` (rota al abrir). Min `h-11` (≥44px).
- **Navegación**: si `navigation`, footer del panel con `Button size="md"`; "Anterior" (`variant="secondary"`, `disabled` en el primer paso, `ArrowLeft`) y "Siguiente" (`variant="primary"`, `disabled` en el último, `ArrowRight`). Al avanzar/retroceder: abre el destino y **mueve el foco a su trigger** (resolución por id, p. ej. `document.getElementById('{id}-trigger')`).
- **Anuncio**: región `role="status"` (polite) que anuncia "Paso X de Y" **solo al cambiar** de paso abierto (§20.9/§20.13); contador visible discreto en cada header como refuerzo no-cromático.

### 3.3 Tipos del contenido (`voting-guide.types.ts`)

- `GuideTextTone`: union `'normal' | 'strong' | 'highlight'` (**sin `enum`**: `erasableSyntaxOnly`). `normal` por defecto.
- `GuideTextSegment`: `{ text: string; tone?: GuideTextTone }`.
- `GuideStep`: `{ id: string; order: number; title: string; description: GuideTextSegment[]; image?: { src: string; alt: string } }`.
- `GuideConcept`: `{ id: string; title: string; state: 'draft' | 'active' | 'published'; description: GuideTextSegment[] }`.

### 3.4 Contenido + datos de prueba (`data/voting-guide.ts`)

- `GUIDE_STEPS` (4 pasos, `order` explícito 1..4, `id` estable):
  1. **Ingresa al portal** — accede con tu cuenta y código.
  2. **Elige una elección** — selecciona la elección activa desde tu inicio.
  3. **Selecciona y confirma tu voto** — marcas tu opción, la revisas y la confirmas (ejercita al menos un `tone: 'strong'` —_revisa tu voto_— y un `tone: 'highlight'` —verbo de confirmación—).
  4. **Consulta los resultados** — cuándo y desde dónde ver el resultado publicado.
- **Datos de prueba (paso final de validación de interfaz)**: mientras no existan assets ni redacción final, `GUIDE_STEPS` se completa con texto de prueba completo (varias frases por paso) y **un paso con `image: { src: '/votium.png', alt: 'Votium (imagen de prueba)' }`** usando un asset público existente para validar el render condicional y el `max-w`. Dejar un comentario en `data/` indicando que imagen y redacción son provisionales y se reemplazarán.
- `GUIDE_CONCEPTS` (3): **Borrador** (`'draft'`), **Activa** (`'active'`), **Finalizada** (`'published'`), cada una con descripción breve. La regla de "cómo/cuándo consultar resultados" va en el componente (3.7), no en los datos.

### 3.5 `GuideText.tsx`

- Renderiza los segmentos dentro de un `<p>` del paso. `strong` → `<strong>` (peso semántico); `highlight` → `<span className="rounded-sm bg-accent-50 px-0.5 text-accent-800">` (par AA verificado, §20.1). El resaltado **nunca** comunica estado ni acción por color solo.

### 3.6 `VotingGuideSteps.tsx` (composición)

- Mapea `GUIDE_STEPS → StepperItem[]`: `title` = `step.title`; `content` = `<GuideText segments={step.description} />` y, si `step.image`, `<img src alt className="mt-3 w-full max-w-md rounded-md" />` (render condicional).
- Render: `<Stepper items={...} navigation labelPrev="Anterior" labelNext="Siguiente" />`.
- Envuelto en `<section>` con `h2` "Pasos para votar".

### 3.7 `VotingGuideConcepts.tsx`

- Sección con `h2` "Conceptos relevantes".
- Grid de tarjetas (`grid gap-4 sm:grid-cols-1 md:grid-cols-3`): `Badge` de estado (título + `dot`) + descripción (`GuideText`). Mapeo `state` → badge: `draft` → `warning` "Borrador"; `active` → `success` "Activa"; `published` → `primary` "Finalizada".
- `Note variant="info"` al final: los resultados se consultan desde el menú **Resultados** cuando la elección está **finalizada/publicada** (con apoyo de texto, nunca solo color).

### 3.8 `ElectorGuidePage.tsx`

- `usePage('Guía de usuario')` (document.title + foco al `<main>` en navegación).
- Jerarquía: `h1` de página → `h2` (secciones "Pasos para votar" / "Conceptos relevantes") → títulos de paso como `h3` dentro de los triggers.
- Composición: `<VotingGuideSteps />` + `<VotingGuideConcepts />` (imports desde `@/modules/voting-guide`).

### 3.9 Enlaces desde las vistas placeholder

- En cada una de `ElectorLandingPage`, `ElectorHistoryPage`, `ElectorElectionPage`: dentro de `children` de `PagePlaceholder`, un `<Link to={ROUTES.protected.elector.guide}>` estilado como botón `secondary` (`rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-100 focus-visible:ring-2 focus-visible:ring-primary-500`), texto "Guía de usuario" e icono `BookOpen` de lucide.
- **Advertencia documentada** en el plan y en un comentario breve de cada página: las vistas reales (Tareas 17-22) deben conservar el enlace a `/portal/guide`.

---

## 4. Accesibilidad y responsive

1. **Teclado**: triggers por Enter/Space; ArrowUp/Down/Home/End con roving tabindex (aportados por `Accordion`); Siguiente/Anterior por Tab; foco movido al trigger destino al avanzar/retroceder; sin trampas de foco.
2. **ARIA**: `aria-expanded` + `aria-controls` en cada trigger; `role="region"` + `aria-labelledby` en paneles; íconos `aria-hidden`; un único `role="status"` para el cambio de paso.
3. **Encabezados**: un único `h1`, sin niveles saltados (`h1 → h2 → h3`), §20.6.
4. **Contraste (pares verificados)**: indicador activo `primary-500` + blanco (11.5:1); textos `neutral-700/900` sobre blanco; resaltado `accent-800` sobre `accent-50`; badges `*-700` sobre `*-50` (≥4.8:1). Nunca `accent-500` con texto blanco (§20.1).
5. **Estados sin color solo**: paso abierto/colapsado por `aria-expanded`, título/número y chevron; estados de elección por badge (texto) + dot + color.
6. **Touch targets**: triggers, Siguiente/Anterior y enlaces ≥ 44px (`h-11` / `px-4 py-2`), §20.12.
7. **Responsive**: en móvil el stepper mantiene la línea conectora vertical con tarjetas a ancho completo; `img` responsive (`w-full max-w-md`); grid de conceptos 1 → 3 columnas en `md`; sin desbordes en 375px.
8. **Reduced motion**: respetado por el override de `index.css`.

---

## 5. Orden de implementación

1. `accordion.tsx` + export en `ui/index.ts`.
2. `stepper.tsx` (compone `Accordion`) + export en `ui/index.ts`.
3. (Opcional) Secciones demo de `Accordion`/`Stepper` en `ComponentsShowcasePage.tsx`.
4. `types/voting-guide.types.ts` + barrel.
5. `data/voting-guide.ts` (contenido de prueba).
6. `GuideText.tsx`.
7. `VotingGuideSteps.tsx` + `VotingGuideConcepts.tsx` + barrels del módulo.
8. `ElectorGuidePage.tsx`.
9. Enlaces en `ElectorLandingPage`, `ElectorHistoryPage`, `ElectorElectionPage`.
10. **Rellenar la página con info de prueba** (contenido completo en `data/`, imagen de prueba con asset existente) para validar la interfaz.
11. `npm run format && npm run lint && npm run build`.

---

## 6. Verificación

- `npm run format` → `npm run lint` (incluye `eslint-plugin-jsx-a11y`) → `npm run build` (type-check strict).
- Matriz manual:
  1. `/portal/guide`: un `h1`, `h2` de secciones, `h3` por paso; documento con título "Guía de usuario — Votium".
  2. Estado inicial con todos los pasos colapsados; abrir uno colapsa el anterior; clic sobre el abierto lo cierra; `Accordion` en modo `multiple` (si se usa desde showcase) permite varios abiertos.
  3. Siguiente/Anterior avanzan/retroceden un paso y enfocan su trigger; Anterior deshabilitado en el paso 1 y Siguiente en el último.
  4. Teclado: Tab recorre triggers y botones; ArrowUp/Down/Home/End mueven el foco entre triggers; Enter/Space alternan; foco visible (`ring-primary-500` ≥ 2px).
  5. Screen reader: `aria-expanded`/`aria-controls` correctos; se anuncia "Paso X de Y" una vez por cambio de paso; paneles con `role="region"`.
  6. Desktop ≥1024px y móvil ~375px/tablet: tarjetas, línea conectora e imagen (de prueba) sin desbordes; targets ≥ 44px.
  7. Contraste: indicador activo, textos, resaltados (`strong`/`highlight`) y badges AA; ningún badge `accent-500`/texto blanco.
  8. Datos de prueba: el paso con imagen muestra `/votium.png` con `alt`; los pasos sin imagen omiten el `<img>`.
  9. Enlaces: desde Landing, Historial y Detalle (`/portal`, `/portal/history`, `/portal/elections/:id`) se llega a `/portal/guide`; ítem de nav "Guía de usuario" activo (`aria-current="page"`).
  10. Sin regresión: login de elector, portal de gestión y resto de rutas intactos; `Accordion`/`Stepper` reexportados desde el barrel `ui`.
