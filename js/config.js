/**
 * Contenido editable de la boda.
 * Cambiar aquí → commit → push → deploy en Plesk.
 */
export const config = {
  couple: {
    names: ['Fran', 'Bea'],
    child: 'Luca',
    displayName: 'Fran & Bea',
  },

  tagline: 'Mis papás se casan',
  heroLine: 'Y Luca está emocionado de compartirlo con vosotros.',

  // Foto hero opcional: './assets/images/hero.webp'
  heroImage: '',

  // Placeholder hasta tener fecha real
  weddingDate: '2026-09-19T12:00:00+02:00',
  weddingDateLabel: '19 de septiembre de 2026',

  venue: {
    ceremony: {
      title: 'Ceremonia',
      time: '12:00',
      place: 'Por confirmar',
      address: 'Dirección de la ceremonia',
      mapUrl: 'https://maps.google.com',
      mapEmbed: '',
    },
    celebration: {
      title: 'Celebración',
      time: '14:00',
      place: 'Por confirmar',
      address: 'Dirección de la celebración',
      mapUrl: 'https://maps.google.com',
      mapEmbed: '',
    },
  },

  dressCode: 'Elegante informal · Colores alegres bienvenidos',

  story: {
    title: 'Nuestra historia',
    paragraphs: [
      'Fran y Bea construyeron un hogar con Luca en el centro. Años de risas, viajes cortos, mañanas lentas y la certeza de que esto era para siempre.',
      'Ahora quieren decirlo delante de las personas que más quieren. Esta web es la invitación de Luca: mis papás se casan, y os queremos ahí.',
    ],
  },

  gifts: {
    title: 'Regalos',
    message:
      'Lo más importante es que estéis con nosotros. Si además queréis hacernos un detalle, podéis contribuir a nuestra próxima aventura en familia.',
    iban: 'ES00 0000 0000 0000 0000 0000',
    ibanHolder: 'Fran y Bea',
    linkLabel: '',
    linkUrl: '',
  },

  gallery: {
    title: 'Momentos',
    // Sustituir por fotos reales en assets/images/
    images: [
      { src: '', alt: 'Fran, Bea y Luca', caption: 'Los tres' },
      { src: '', alt: 'Un paseo juntos', caption: 'Paseos' },
      { src: '', alt: 'Risas en familia', caption: 'Risas' },
      { src: '', alt: 'Preparando el día', caption: 'El día' },
    ],
  },

  faq: [
    {
      q: '¿Hasta cuándo puedo confirmar?',
      a: 'Idealmente dos semanas antes de la boda. Si te retrasas, escríbenos igual.',
    },
    {
      q: '¿Puedo llevar acompañante?',
      a: 'Indícalo en el formulario RSVP. Si tienes dudas, pregunta directamente a Fran o Bea.',
    },
    {
      q: '¿Hay menú infantil / alergias?',
      a: 'Sí. Cuéntanoslo en la confirmación y lo gestionamos con el catering.',
    },
    {
      q: '¿Habrá parking?',
      a: 'Lo confirmaremos cuando cerremos el lugar. Actualizaremos esta sección.',
    },
    {
      q: '¿Puedo subir fotos?',
      a: 'Sí, en la sección “Comparte tus fotos”. Las revisamos antes de publicarlas.',
    },
  ],

  rsvp: {
    title: 'Confirma tu asistencia',
    subtitle: 'Nos ayuda mucho saber con quién contar.',
    deadlineNote: 'Por favor, confirma antes del 5 de septiembre.',
    notifyEmail: '', // opcional: aviso a los novios vía mail() de Plesk
  },

  guestPhotos: {
    title: 'Comparte tus fotos',
    subtitle:
      'Sube un recuerdo. Fran y Bea las revisan antes de publicarlas en la web.',
  },

  contact: {
    email: '',
    note: '¿Dudas? Escribe a Fran o Bea.',
  },

  meta: {
    title: 'Fran & Bea se casan · mispapassecasan.es',
    description:
      'Fran y Bea se casan. Luca os invita a celebrarlo juntos. Fecha, lugar y confirmación de asistencia.',
  },
};
