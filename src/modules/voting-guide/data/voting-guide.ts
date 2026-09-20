import type { GuideConcept, GuideStep } from '../types'

// Contenido de prueba provisional: la redacción definitiva y la imagen del paso 3
// (`/votium.png`) se reemplazarán por el contenido y los assets finales.

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'step-1',
    order: 1,
    title: 'Ingresa al portal',
    description: [
      { text: 'Abre ' },
      { text: 'Votium', tone: 'strong' },
      {
        text: ' en tu navegador y ',
      },
      {
        text: 'inicia sesión',
        tone: 'highlight',
      },
      {
        text: ' con las credenciales que te fueron entregadas. Usa los enlaces del menú superior para moverte por el portal.',
      },
    ],
  },
  {
    id: 'step-2',
    order: 2,
    title: 'Elige una elección',
    description: [
      { text: 'En la sección ' },
      {
        text: 'Elecciones',
        tone: 'strong',
      },
      { text: ' verás las elecciones ' },
      {
        text: 'Activas',
        tone: 'highlight',
      },
      {
        text: ' en las que puedes votar. Selecciona la que te interesa para ver sus candidatas y candidatos, el período de votación y las instrucciones específicas.',
      },
    ],
  },
  {
    id: 'step-3',
    order: 3,
    title: 'Selecciona y confirma tu voto',
    description: [
      { text: 'Elige a tu candidata o candidato preferido y presiona ' },
      {
        text: 'Confirmar voto',
        tone: 'strong',
      },
      { text: '. Revisa el resumen antes de aceptar: ' },
      {
        text: 'una vez emitido, tu voto no se puede modificar',
        tone: 'highlight',
      },
      { text: '.' },
    ],
    image: {
      src: '/votium.png',
      alt: 'Votium (imagen de prueba)',
    },
  },
  {
    id: 'step-4',
    order: 4,
    title: 'Consulta los resultados',
    description: [
      {
        text: 'Tras el cierre de la votación podrás consultar los resultados desde el menú ',
      },
      {
        text: 'Resultados',
        tone: 'strong',
      },
      {
        text: '. El estado de cada elección te indicará si está ',
      },
      {
        text: 'activa',
        tone: 'highlight',
      },
      { text: ' o ' },
      {
        text: 'finalizada',
        tone: 'highlight',
      },
      { text: '.' },
    ],
  },
]

export const GUIDE_CONCEPTS: GuideConcept[] = [
  {
    id: 'concept-borrador',
    title: 'Borrador',
    state: 'draft',
    description: [
      {
        text: 'La elección ',
      },
      {
        text: 'aún no está disponible para votación',
        tone: 'highlight',
      },
      {
        text: '. Puede estar siendo configurada por las personas administradoras.',
      },
    ],
  },
  {
    id: 'concept-activa',
    title: 'Activa',
    state: 'active',
    description: [
      { text: 'La elección está en ' },
      {
        text: 'período de votación',
        tone: 'highlight',
      },
      {
        text: '. Puedes emitir tu voto una única vez mientras permanezca en este estado.',
      },
    ],
  },
  {
    id: 'concept-finalizada',
    title: 'Finalizada',
    state: 'published',
    description: [
      { text: 'La votación cerró y los ' },
      {
        text: 'resultados ya están disponibles',
        tone: 'highlight',
      },
      {
        text: ' para consulta.',
      },
    ],
  },
]
