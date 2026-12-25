// Longer texts of the home page. Every figure needs a source that visitors can open.
export const sources = {
  bank: { name: 'World Bank, What a Waste 3.0', url: 'https://www.worldbank.org/en/publication/what-a-waste' },
  food: { name: 'World Bank, What a Waste 3.0', url: 'https://blogs.worldbank.org/en/sustainablecities/what-a-waste-3-charts' },
  plastic: { name: 'OECD, 2022', url: 'https://www.oecd.org/en/about/news/press-releases/2022/02/plastic-pollution-is-growing-relentlessly-as-waste-management-and-recycling-fall-short.html' },
  metal: { name: 'International Aluminium Institute', url: 'https://international-aluminium.org/landing/aluminium-recycling-saves-95-of-the-energy-needed-for-primary-aluminium-production/' },
  sdg: { url: 'https://sdgs.un.org/goals/goal12' },
};

export const content = {
  en: {
    demo: { title: 'See it in one minute', lead: 'From an empty jar to a lantern: scan it, choose a project and build it step by step.', play: 'Watch the demo', english: '', note: 'The player comes from YouTube and loads when you press play.', more: 'Privacy' },
    impact: {
      nav: 'Impact',
      title: 'The world throws away more every year',
      lead: 'Towns and cities produced 2.56 billion tonnes of waste in 2022. If nothing changes, it will be 3.86 billion by 2050.',
      unit: 'billion tonnes',
      source: 'Source',
      figures: [
        ['38%', 'of that waste is food', 'The app explains how to start a compost, make a citrus cleaner or regrow green onions.', 'food'],
        ['9%', 'of plastic waste gets recycled', 'The app shows how to prepare plastic, what is usually accepted and what you can reuse at home.', 'plastic'],
        ['95%', 'less energy to make aluminum from recycled metal than from ore', 'The app helps you spot cans and keep them clean for collection.', 'metal'],
      ],
      goal: ['One app will not solve this. But knowing what to do with each item is where it starts, and it is part of ', 'UN Sustainable Development Goal 12', ': less waste through prevention, reuse and recycling.'],
    },
    useful: {
      title: 'What it solves at home',
      items: [
        ['“I don’t know what this is made of”', 'Take a photo to find out what the item is and what it is made of. The app also tells you how sure it is.'],
        ['“I’m not sure how to recycle it”', 'See whether to empty, rinse, flatten or separate it, so it doesn’t spoil the rest.'],
        ['“They don’t accept it here”', 'Give it a second use: there are projects for all five materials.'],
        ['“I start, but I don’t keep it up”', 'Daily and weekly challenges, points and achievements help you build the habit.'],
      ],
    },
    people: {
      title: 'Who it is for',
      items: [
        ['carton_feeder', 'Families', 'Build something together on a weekend with what is already in the kitchen. An adult does the cutting.'],
        ['can_bowling', 'Teachers and schools', 'Short lessons, challenges and crafts for class. Students don’t need accounts or internet.'],
        ['compost_bin', 'Community groups', 'Material for recycling workshops, compost projects and neighborhood gardens, even where the signal is poor.'],
        ['desk_organizer', 'People who like making things', 'Organizers, vases, planters and lanterns, with little or nothing to buy.'],
      ],
    },
    materials: {
      title: 'Five materials, five second lives',
      becomes: 'It can become',
      care: 'Keep in mind',
      items: [
        ['plastic_bottle', 'Plastic', 'New bottles, clothing fiber, pipes and benches', 'The number in the triangle names the type of plastic. It doesn’t promise that your program accepts it.'],
        ['newspaper', 'Paper', 'Notebooks, newspapers and egg cartons', 'Keep it clean and dry. Grease can’t be separated from the fibers.'],
        ['glass_jar', 'Glass', 'New bottles and jars, again and again', 'Drinking glasses, mirrors and ovenware melt differently and spoil the mixture.'],
        ['aluminum_can', 'Metal', 'New cans, building steel, car and bicycle parts', 'A magnet tells them apart: it sticks to most steel, but not to aluminum.'],
        ['fruit_peel', 'Organic', 'Compost, biogas and liquid fertilizer', 'Buried without air, it produces methane, a strong greenhouse gas.'],
      ],
    },
    habit: {
      title: 'Learn a little, keep going',
      lead: 'Recycling well is a habit. The app gives you small reasons to come back.',
      items: [
        ['10', 'short lessons', 'From plastic numbers to home composting and common mistakes.'],
        ['10', 'challenges', 'Such as identifying three items in a day or going a day without disposable plastic.'],
        ['8', 'achievements', 'Along with a history that shows what you identify most.'],
      ],
    },
    faq: {
      nav: 'Questions',
      title: 'Common questions',
      items: [
        ['Does it always get it right?', 'No. On our test photos, it named the exact item right about 3 out of 4 times. It does better with one clear item than with litter outdoors. That is why it shows how sure it is and lets you correct it or choose the item by hand.'],
        ['Does it know the rules of my city?', 'Not yet. It gives general advice that applies in most places. Your local program has the final say.'],
        ['Does it need internet?', 'Only to download it. After that, photos, guides and tutorials all work offline.'],
        ['What tools do I need for the projects?', 'Mostly scissors, glue, tape and string. Each project lists its materials before you start.'],
        ['Can children use it?', 'Yes, with an adult for the projects. It has no ads, accounts or chat, and some steps involve cutting or drilling.'],
        ['Which phones does it work on?', 'Phones and tablets with Android 7 or later. There is no iPhone version for now.'],
      ],
    },
    end: { title: 'Look at what you were about to throw away', text: 'It may still have a use.', write: 'Do you work with a school or community? Write to us' },
  },
  es: {
    demo: { title: 'Mírala en un minuto', lead: 'De un frasco vacío a un farol: escanéalo, elige un proyecto y constrúyelo paso a paso.', play: 'Ver la demo', english: 'El video está en inglés.', note: 'El reproductor es de YouTube y se carga cuando presionas el botón.', more: 'Privacidad' },
    impact: {
      nav: 'Impacto',
      title: 'El mundo tira más cada año',
      lead: 'Los pueblos y ciudades generaron 2560 millones de toneladas de residuos en 2022. Si nada cambia, serán 3860 millones en 2050.',
      unit: 'millones de toneladas',
      source: 'Fuente',
      figures: [
        ['38 %', 'de esos residuos es comida', 'La app te explica cómo empezar un compost, hacer un limpiador cítrico o volver a cultivar cebollín.', 'food'],
        ['9 %', 'de los residuos plásticos se recicla', 'La app te muestra cómo preparar el plástico, qué se acepta normalmente y qué puedes reutilizar en casa.', 'plastic'],
        ['95 %', 'menos energía para producir aluminio con metal reciclado que con mineral', 'La app te ayuda a reconocer las latas y a mantenerlas limpias para la recolección.', 'metal'],
      ],
      goal: ['Una app no va a resolver esto. Pero todo empieza por saber qué hacer con cada artículo, y es parte del ', 'Objetivo de Desarrollo Sostenible 12 de la ONU', ': menos residuos gracias a la prevención, la reutilización y el reciclaje.'],
    },
    useful: {
      title: 'Lo que resuelve en casa',
      items: [
        ['«No sé de qué está hecho»', 'Toma una foto y descubre qué artículo es y de qué está hecho. La app también te dice qué tan segura está.'],
        ['«No sé bien cómo reciclarlo»', 'Mira si hay que vaciarlo, enjuagarlo, aplanarlo o separarlo, para que no arruine el resto.'],
        ['«Aquí no lo aceptan»', 'Dale un segundo uso: hay proyectos para los cinco materiales.'],
        ['«Empiezo, pero no sigo»', 'Los retos diarios y semanales, los puntos y los logros te ayudan a crear el hábito.'],
      ],
    },
    people: {
      title: 'Para quién es',
      items: [
        ['carton_feeder', 'Familias', 'Construyan algo juntos un fin de semana con lo que ya hay en la cocina. Un adulto hace los cortes.'],
        ['can_bowling', 'Docentes y escuelas', 'Lecciones cortas, retos y manualidades para la clase. Los estudiantes no necesitan cuenta ni internet.'],
        ['compost_bin', 'Grupos comunitarios', 'Material para talleres de reciclaje, proyectos de compost y huertos del barrio, incluso donde hay poca señal.'],
        ['desk_organizer', 'Quienes disfrutan crear', 'Organizadores, floreros, macetas y faroles, comprando poco o nada.'],
      ],
    },
    materials: {
      title: 'Cinco materiales, cinco segundas vidas',
      becomes: 'Se puede convertir en',
      care: 'Ten en cuenta',
      items: [
        ['plastic_bottle', 'Plástico', 'Botellas nuevas, fibra para ropa, tubos y bancas', 'El número del triángulo indica el tipo de plástico. No garantiza que tu programa lo acepte.'],
        ['newspaper', 'Papel', 'Cuadernos, periódicos y cartones de huevos', 'Mantenlo limpio y seco. La grasa no se puede separar de las fibras.'],
        ['glass_jar', 'Vidrio', 'Botellas y frascos nuevos, una y otra vez', 'Los vasos, espejos y refractarios se funden de otra forma y dañan la mezcla.'],
        ['aluminum_can', 'Metal', 'Latas nuevas, acero para construir, piezas de autos y bicicletas', 'Un imán los distingue: se pega a casi todo el acero, pero no al aluminio.'],
        ['fruit_peel', 'Orgánico', 'Compost, biogás y fertilizante líquido', 'Enterrado sin aire produce metano, un gas de efecto invernadero muy potente.'],
      ],
    },
    habit: {
      title: 'Aprende un poco, sigue adelante',
      lead: 'Reciclar bien es un hábito. La app te da pequeños motivos para volver.',
      items: [
        ['10', 'lecciones cortas', 'De los números del plástico al compost casero y los errores comunes.'],
        ['10', 'retos', 'Como identificar tres artículos en un día o pasar un día sin plástico desechable.'],
        ['8', 'logros', 'Y un historial que muestra lo que más identificas.'],
      ],
    },
    faq: {
      nav: 'Preguntas',
      title: 'Preguntas frecuentes',
      items: [
        ['¿Siempre acierta?', 'No. En nuestras fotos de prueba acertó el artículo exacto unas 3 de cada 4 veces. Le va mejor con un solo artículo bien visible que con basura en la calle. Por eso muestra qué tan segura está y te deja corregirla o elegir el artículo a mano.'],
        ['¿Conoce las reglas de mi ciudad?', 'Todavía no. Da consejos generales que sirven en la mayoría de los lugares. Tu programa local tiene la última palabra.'],
        ['¿Necesita internet?', 'Solo para descargarla. Después, las fotos, las guías y los tutoriales funcionan sin conexión.'],
        ['¿Qué herramientas necesito para los proyectos?', 'Casi siempre tijeras, pegamento, cinta y cordel. Cada proyecto muestra sus materiales antes de empezar.'],
        ['¿Pueden usarla los niños?', 'Sí, con un adulto para los proyectos. No tiene anuncios, cuentas ni chat, y algunos pasos requieren cortar o perforar.'],
        ['¿En qué teléfonos funciona?', 'En teléfonos y tabletas con Android 7 o posterior. Por ahora no hay versión para iPhone.'],
      ],
    },
    end: { title: 'Mira lo que estabas a punto de tirar', text: 'Quizá todavía sirva para algo.', write: '¿Trabajas con una escuela o comunidad? Escríbenos' },
  },
} as const;
