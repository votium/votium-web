import type { GuideConcept, GuideStep, GuideTextSegment } from '../types'

// Los textos resaltados replican las etiquetas reales de la interfaz del
// portal electoral (menú, pestañas, botones y diálogos). Si cambian en la UI,
// actualízalos aquí también.

function loginDescription(directLogin: boolean): GuideTextSegment[] {
  const intro: GuideTextSegment[] = [
    { text: 'Abre ' },
    { text: 'Votium', tone: 'strong' },
    { text: ' en tu navegador e ' },
    { text: 'inicia sesión', tone: 'highlight' },
    { text: ' en el portal electoral con tu usuario y contraseña.' },
  ]

  const verification: GuideTextSegment[] = directLogin
    ? []
    : [
        { text: ' Después recibirás un ' },
        { text: 'código de verificación en tu correo', tone: 'highlight' },
        { text: '; ingrésalo para completar el acceso.' },
      ]

  return [
    ...intro,
    ...verification,
    { text: ' Si olvidaste tu contraseña, usa el enlace ' },
    { text: 'Recuperar contraseña', tone: 'strong' },
    { text: '.' },
  ]
}

export function getGuideSteps(directLogin: boolean): GuideStep[] {
  return [
    {
      id: 'step-login',
      order: 1,
      title: 'Ingresa al portal',
      description: loginDescription(directLogin),
    },
    {
      id: 'step-elections',
      order: 2,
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
          text: ' están abiertas para votar. Selecciona una para ver su descripción, candidaturas y período de votación.',
        },
      ],
    },
    {
      id: 'step-vote',
      order: 3,
      title: 'Selecciona y confirma tu voto',
      description: [
        { text: 'En el detalle de la elección presiona ' },
        { text: 'Participar en la votación', tone: 'strong' },
        { text: '. Elige tu opción en la papeleta y presiona ' },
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
        { text: '.' },
      ],
    },
    {
      id: 'step-certificate',
      order: 4,
      title: 'Descarga tu certificado',
      description: [
        { text: 'Tras votar, en el menú ' },
        { text: 'Certificados', tone: 'strong' },
        { text: ' encontrarás tu ' },
        { text: 'certificado de participación', tone: 'highlight' },
        { text: '; descárgalo con ' },
        { text: 'Descargar certificado', tone: 'strong' },
        {
          text: '. Puede tardar unos minutos en aparecer. También puedes revisar tus votos en la pestaña ',
        },
        { text: 'Mis participaciones', tone: 'strong' },
        { text: '.' },
      ],
    },
    {
      id: 'step-results',
      order: 5,
      title: 'Consulta los resultados',
      description: [
        { text: 'Cuando la votación cierre, la elección pasará a la pestaña ' },
        { text: 'Finalizadas', tone: 'strong' },
        { text: '. Ábrela y, cuando los ' },
        { text: 'resultados estén publicados', tone: 'highlight' },
        { text: ', presiona ' },
        { text: 'Ver resultados', tone: 'strong' },
        { text: '.' },
      ],
    },
  ]
}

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
