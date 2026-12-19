export type Lang = 'en' | 'es';

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
/** Adds the folder the site is published in, if any. */
export const url = (path: string) => `${base}${path}`;

export const paths = {
  en: { home: '/', privacy: '/privacy/' },
  es: { home: '/es/', privacy: '/es/privacidad/' },
} as const;
export type Page = keyof (typeof paths)['en'];

export const t = {
  en: {
    title: 'RecycleVision: identify waste and build something new',
    description:
      'Take a photo of your waste to learn what it is made of, how to recycle it and what you can build with it. Works offline, without an account.',
    nav: { how: 'How it works', projects: 'Projects', privacy: 'Privacy' },
    skip: 'Skip to content',
    other: 'Español',
    h1: 'Turn your waste into something useful',
    lead: 'Take a photo. RecycleVision tells you what it is made of, how to recycle it and what you can build with it.',
    play: 'Get it on Google Play',
    soon: 'Coming soon to Google Play',
    see: 'See the projects',
    pick: 'Choose an item',
    have: 'You have',
    make: 'You can make',
    howTitle: 'From the trash to your table in three steps',
    steps: [
      ['Identify it', 'Take a photo, choose one or pick the item by hand. The app recognizes plastic, paper, glass, metal and organic waste.', 'Result screen with a glass jar selected and ideas to make with it'],
      ['Choose what to do', 'Learn how to prepare and recycle it, or pick a project. You see the materials and safety notes first.', 'Project screen showing a jar that becomes a colored lantern'],
      ['Build it', 'Follow the tutorial one step at a time, with a drawing for every step.', 'Step 3 of 5 of the colored lantern tutorial'],
    ],
    projectsTitle: '19 things to make',
    projectsLead: 'All with step-by-step instructions inside the app.',
    from: 'From',
    min: 'min',
    honestTitle: 'It helps you decide. You have the last word.',
    honest: [
      'The app shows how sure it is, and you can correct it when it is wrong.',
      'Recycling rules vary by place, so always follow your local program.',
      'An adult should do the cutting and drilling in the projects.',
    ],
    privateTitle: 'Your photos stay on your phone',
    private: [
      ['No internet needed', 'Photos are analyzed on the phone itself.'],
      ['No account', 'Install it and start. Nothing to sign up for.'],
      ['No ads or tracking', 'Your history is yours. Export it or delete it whenever you like.'],
    ],
    readPolicy: 'Read the privacy policy',
    madeBy: 'Made by',
    languages: 'App in English and Spanish, for Android.',
    notFound: 'This page does not exist',
    goHome: 'Go to the home page',
  },
  es: {
    title: 'RecycleVision: identifica residuos y crea algo nuevo',
    description:
      'Toma una foto de tus residuos y descubre de qué están hechos, cómo reciclarlos y qué puedes construir con ellos. Funciona sin internet y sin cuenta.',
    nav: { how: 'Cómo funciona', projects: 'Proyectos', privacy: 'Privacidad' },
    skip: 'Ir al contenido',
    other: 'English',
    h1: 'Convierte tus residuos en algo útil',
    lead: 'Toma una foto. RecycleVision te dice de qué está hecho, cómo reciclarlo y qué puedes construir con él.',
    play: 'Descárgala en Google Play',
    soon: 'Muy pronto en Google Play',
    see: 'Ver los proyectos',
    pick: 'Elige un artículo',
    have: 'Tienes',
    make: 'Puedes hacer',
    howTitle: 'De la basura a tu mesa en tres pasos',
    steps: [
      ['Identifícalo', 'Toma una foto, elige una o selecciona el artículo a mano. La app reconoce plástico, papel, vidrio, metal y residuos orgánicos.', 'Pantalla de resultado con un frasco de vidrio elegido e ideas para hacer con él'],
      ['Decide qué hacer', 'Aprende a prepararlo y reciclarlo, o elige un proyecto. Antes verás los materiales y los avisos de seguridad.', 'Pantalla de un proyecto: un frasco que se convierte en farol de colores'],
      ['Constrúyelo', 'Sigue el tutorial paso a paso, con un dibujo en cada paso.', 'Paso 3 de 5 del tutorial del farol de colores'],
    ],
    projectsTitle: '19 cosas para hacer',
    projectsLead: 'Todas con instrucciones paso a paso dentro de la app.',
    from: 'Con',
    min: 'min',
    honestTitle: 'Te ayuda a decidir. Tú tienes la última palabra.',
    honest: [
      'La app muestra qué tan segura está, y puedes corregirla cuando se equivoca.',
      'Las reglas de reciclaje cambian según el lugar: sigue siempre las de tu programa local.',
      'Un adulto debe hacer los cortes y perforaciones de los proyectos.',
    ],
    privateTitle: 'Tus fotos se quedan en tu teléfono',
    private: [
      ['Sin internet', 'Las fotos se analizan en el propio teléfono.'],
      ['Sin cuenta', 'Instálala y empieza. No hay que registrarse.'],
      ['Sin anuncios ni rastreo', 'Tu historial es tuyo. Expórtalo o bórralo cuando quieras.'],
    ],
    readPolicy: 'Leer la política de privacidad',
    madeBy: 'Hecha por',
    languages: 'App en español e inglés, para Android.',
    notFound: 'Esta página no existe',
    goHome: 'Ir al inicio',
  },
} as const;
