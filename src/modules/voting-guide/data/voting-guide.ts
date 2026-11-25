import type { GuideConcept, GuideStep } from '../types'

// Los textos resaltados replican las etiquetas reales de la interfaz del
// portal electoral (menú, pestañas, botones y diálogos). Si cambian en la UI,
// actualízalos aquí también.

export const GUIDE_STEPS: GuideStep[] = [
  {
    id: 'step-elections',
    order: 1,
    title: 'Encuentra tu elección',
    description: [
      { text: 'Desde ' },
      { text: 'Inicio', tone: 'strong' },
      { text: ' o el menú ' },
      { text: 'Elecciones', tone: 'strong' },
      { text: ', abre la pestaña ' },
      { text: 'Disponibles', tone: 'strong' },
      { text: '. Las elecciones marcadas como ' },
      { text: 'En curso', tone: 'highlight' },
      {
        text: ' están abiertas. En la tarjeta presiona ',
      },
      { text: 'Votar', tone: 'strong' },
      { text: ' para ir directo a la papeleta, o ' },
      { text: 'Ver detalle', tone: 'strong' },
      {
        text: ' para revisar su descripción, candidaturas y período de votación antes de participar.',
      },
    ],
  },
  {
    id: 'step-vote',
    order: 2,
    title: 'Selecciona y confirma tu voto',
    description: [
      { text: 'En la papeleta elige tu opción y presiona ' },
      { text: 'Continuar con mi voto', tone: 'strong' },
      { text: '. Revisa el resumen y pulsa ' },
      { text: 'Confirmar y emitir voto', tone: 'strong' },
      { text: ' (o ' },
      { text: 'Revisar selección', tone: 'strong' },
      { text: ' para corregirla): ' },
      {
        text: 'una vez emitido, tu voto no se puede modificar',
        tone: 'highlight',
      },
      { text: '. Mientras se emite tu voto, ' },
      {
        text: 'no recargues ni cierres la página',
        tone: 'highlight',
      },
      { text: '; espera a ver la confirmación de tu participación.' },
    ],
  },
  {
    id: 'step-certificate',
    order: 3,
    title: 'Descarga tu certificado',
    description: [
      { text: 'Tras votar, en el menú ' },
      { text: 'Certificados', tone: 'strong' },
      { text: ' encontrarás tu ' },
      { text: 'certificado de participación', tone: 'highlight' },
      { text: '; descárgalo con ' },
      { text: 'Descargar certificado', tone: 'strong' },
      {
        text: '. Ten en cuenta que ',
      },
      {
        text: 'el certificado no se genera de inmediato: puede tardar unos minutos en aparecer',
        tone: 'highlight',
      },
      {
        text: ' después de emitir tu voto. Si aún no lo ves, vuelve a consultar más tarde. También puedes revisar tus votos en la pestaña ',
      },
      { text: 'Mis participaciones', tone: 'strong' },
      { text: '.' },
    ],
  },
  {
    id: 'step-results',
    order: 4,
    title: 'Consulta los resultados',
    description: [
      { text: 'Cuando la votación cierre, la elección pasará a la pestaña ' },
      { text: 'Finalizadas', tone: 'strong' },
      { text: '. Cuando los ' },
      { text: 'resultados estén publicados', tone: 'highlight' },
      { text: ', presiona ' },
      { text: 'Consultar resultados', tone: 'strong' },
      { text: '.' },
    ],
  },
]

export const GUIDE_CONCEPTS: GuideConcept[] = [
  {
    id: 'concept-upcoming',
    title: 'Próximamente',
    state: 'upcoming',
    description: [
      { text: 'La elección está programada pero ' },
      { text: 'aún no inicia', tone: 'highlight' },
      { text: '. Podrás votar cuando comience el período de votación.' },
    ],
  },
  {
    id: 'concept-active',
    title: 'En curso',
    state: 'active',
    description: [
      { text: 'La elección está en ' },
      { text: 'período de votación', tone: 'highlight' },
      {
        text: '. Puedes emitir tu voto una única vez mientras permanezca abierta.',
      },
    ],
  },
  {
    id: 'concept-finished',
    title: 'Finalizada',
    state: 'finished',
    description: [
      { text: 'La votación cerró. Los ' },
      { text: 'resultados', tone: 'highlight' },
      {
        text: ' podrán consultarse en cuanto el comité electoral los publique.',
      },
    ],
  },
]
