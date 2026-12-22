import {
  Alignment,
  CardPosition,
  CountryCode,
  Gender,
  WrestlerPersonality,
  WrestlingStyle,
} from '../types/game';
import { hashNum } from './wrestlerFactory';

const MALE_TITLES_BY_STYLE: Record<WrestlingStyle, string[]> = {
  Powerhouse: [
    'El Coloso',
    'El Titán',
    'La Muralla',
    'El Monarca',
    'El Martillo',
    'El Mastodonte',
    'Fuerza Bruta',
    'El Acero',
    'El Gigante',
    'La Fortaleza',
  ],
  Aéreo: [
    'El Halcón',
    'Relámpago',
    'Centella',
    'Vuelo Supremo',
    'El Cometa',
    'Ala Veloz',
    'Estrella Fugaz',
    'Águila',
    'El Meteorito',
    'Viento Nocturno',
  ],
  Técnico: [
    'El Maestro',
    'El Virtuoso',
    'El Cirujano',
    'Filo Puro',
    'El Estratega',
    'Catedrático',
    'Pulso de Acero',
    'El Arquitecto',
    'Técnica Letal',
    'Sello Dorado',
  ],
  Brawler: [
    'El Carnicero',
    'Furia Viva',
    'El Matón',
    'Puño de Hierro',
    'El Indomable',
    'Tormenta Cruda',
    'El Forajido',
    'Impacto Seco',
    'La Bestia',
    'Choque Fatal',
  ],
  Showman: [
    'El Ídolo',
    'Oro Puro',
    'El Soberano',
    'Diamante Vivo',
    'El Carismático',
    'Estrella Principal',
    'El Elegante',
    'Brillo Estelar',
    'El Magnate',
    'Rey del Micrófono',
  ],
};

const FEMALE_TITLES_BY_STYLE: Record<WrestlingStyle, string[]> = {
  Powerhouse: [
    'La Amazona',
    'La Titánide',
    'Fuerza Implacable',
    'La Valkiria',
    'La Fortaleza',
    'Colosa de Acero',
    'La Emperatriz',
    'Tempestad de Hierro',
    'La Soberana',
    'Dinastía Pura',
  ],
  Aéreo: [
    'Estrella Celeste',
    'Centella Dorada',
    'Ala de Fénix',
    'Mariposa Letal',
    'Brisa Azteca',
    'Luz Fugaz',
    'Vuelo Escarlata',
    'Cometa Austral',
    'Pluma de Plata',
    'Fulgor Aéreo',
  ],
  Técnico: [
    'La Maestra',
    'La Virtuosa',
    'Dama del Llaveo',
    'Precisión Letal',
    'La Estratega',
    'Reina del Catch',
    'Filo Sagrado',
    'La Arquitecta',
    'Guardián Técnica',
    'Sello Real',
  ],
  Brawler: [
    'Furia Carmesí',
    'La Rebelde',
    'Dama de Fuego',
    'Tormenta Callejera',
    'La Indomable',
    'Garra Implacable',
    'Choque Nocturno',
    'Alma de Hierro',
    'La Guerrera',
    'Relámpago Rojo',
  ],
  Showman: [
    'La Diva Suprema',
    'Reina del Show',
    'Brillo Imperial',
    'Diamante Escarlata',
    'La Magnética',
    'Estrella Dorada',
    'La Elegante',
    'Corona de Oro',
    'Diosa del Prime Time',
    'Encanto Letal',
  ],
};

const REGIONAL_EPITHETS: Record<CountryCode, string[]> = {
  US: [
    'de Nueva York',
    'de Chicago',
    'de Los Ángeles',
    'de Dallas',
    'de Filadelfia',
    'de Boston',
    'del Atlántico',
    'del Pacífico',
    'de Las Vegas',
    'de Detroit',
    'de Atlanta',
    'del Medio Oeste',
  ],
  MX: [
    'de Tenochtitlán',
    'de Guadalajara',
    'de Monterrey',
    'de Tijuana',
    'de Puebla',
    'de la Capital',
    'del Valle',
    'de Plata',
    'del Sol',
    'de la Frontera',
    'de Oaxaca',
    'de Jalisco',
  ],
  JP: [
    'de Tokio',
    'de Osaka',
    'de Kioto',
    'de Sapporo',
    'de Yokohama',
    'del Sol Naciente',
    'del Dojo',
    'de Kobe',
    'del Pacífico Este',
    'de Nagoya',
    'de Fukuoka',
    'del Monte Fuji',
  ],
  UK: [
    'de Londres',
    'de Mánchester',
    'de Glasgow',
    'de Liverpool',
    'de Birmingham',
    'del Támesis',
    'de la Corona',
    'de Edimburgo',
    'de Bristol',
    'de Leeds',
    'del Norte Inglés',
    'de Cardiff',
  ],
  CA: [
    'de Toronto',
    'de Montreal',
    'de Calgary',
    'de Vancouver',
    'de Ottawa',
    'de Winnipeg',
    'del Norte',
    'de Quebec',
    'de Ontario',
    'de Alberta',
    'de los Lagos',
    'de la Hoja de Arce',
  ],
};

const FINISHER_BASE_MOVES: Record<WrestlingStyle, string[]> = {
  Powerhouse: [
    'Bomba de Poder',
    'Martinete',
    'Garra Titánica',
    'Suplex de Coloso',
    'Impacto Sísmico',
    'Rompe Columnas',
    'Quebradora Mundial',
    'Plancha de Titanio',
    'Lanza Demoledora',
    'Sentencia Pesada',
    'Aplastamiento',
    'Azote Olímpico',
  ],
  Aéreo: [
    'Plancha 450',
    'Tornillo 630',
    'Estrella Fugaz',
    'Huracarrana',
    'Vuelo del Fénix',
    'Mortal Invertido',
    'Mística Espiral',
    'Salto Relámpago',
    'Patada Meteoro',
    'Cometa Descendente',
    'Giro Celestial',
    'Desliz Aéreo',
  ],
  Técnico: [
    'Candado Cruzado',
    'Palanca al Brazo',
    'Suplex Alemán',
    'Llave Tapatía',
    'Tirabuzón',
    'Nudo Maestro',
    'Puente Olímpico',
    'Guillotina Técnica',
    'Tijera al Cuello',
    'Rompe Tobillos',
    'Llave de Oro',
    'Sumisión Suprema',
  ],
  Brawler: [
    'Lazo al Cuello',
    'Codazo Mortal',
    'Rodillazo Frontal',
    'Desnucadora',
    'Rompe Mandíbulas',
    'Golpe Callejero',
    'Estaca Brutal',
    'Cabezazo de Acero',
    'Patada al Cráneo',
    'Machetazo Final',
    'Trampa de Hierro',
    'Asalto Nocturno',
  ],
  Showman: [
    'Veredicto Estelar',
    'Destello Dorado',
    'Cortina Final',
    'Beso de la Fama',
    'Rompe Corazones',
    'Coup de Grace',
    'Firma de Platino',
    'Giro del Espectáculo',
    'Desprecio Real',
    'Corona Caída',
    'Ovación Mortal',
    'Remate de Gala',
  ],
};

const FINISHER_MODIFIERS: Record<CountryCode, string[]> = {
  US: [
    'Estelar',
    'Prime',
    'de Nueva York',
    'de Chicago',
    'de Texas',
    'Imperial',
    'Supremo',
    'Eléctrico',
    'Sin Piedad',
    'de Acero',
    'Final',
    'Absoluto',
    'Total',
    'del Oeste',
  ],
  MX: [
    'Azteca',
    'Dorado',
    'de Plata',
    'Capital',
    'Fronterizo',
    'del Sol',
    'Sagrado',
    'Nocturno',
    'Celestial',
    'de Jalisco',
    'Imperial',
    'Místico',
    'Solar',
    'de Jade',
  ],
  JP: [
    'de Tokio',
    'Imperial',
    'del Dragón',
    'Sakura',
    'de Osaka',
    'Samurái',
    'Strong Style',
    'del Norte',
    'Kamikaze',
    'Inmortal',
    'de Kioto',
    'Relámpago',
    'del Dojo',
    'Carmesí',
  ],
  UK: [
    'Real',
    'de Londres',
    'del Támesis',
    'Británico',
    'de Glasgow',
    'Soberano',
    'de Mánchester',
    'de la Corona',
    'Obrero',
    'Celta',
    'Europeo',
    'Noble',
    'Clásico',
    'Letal',
  ],
  CA: [
    'del Norte',
    'Canadiense',
    'de Calgary',
    'de Montreal',
    'Polar',
    'Glaciar',
    'de Toronto',
    'de Ontario',
    'Ártico',
    'de Maple',
    'Real',
    'Clásico',
    'Eterno',
    'Puro',
  ],
};

const ORIGIN_CITIES: Record<CountryCode, string[]> = {
  US: ['Chicago', 'Nueva York', 'Dallas', 'Los Ángeles', 'Filadelfia', 'Atlanta', 'Boston', 'Detroit'],
  MX: ['Ciudad de México', 'Guadalajara', 'Monterrey', 'Tijuana', 'Puebla', 'Torreón', 'Oaxaca', 'Mérida'],
  JP: ['Tokio', 'Osaka', 'Sapporo', 'Kioto', 'Yokohama', 'Kobe', 'Nagoya', 'Fukuoka'],
  UK: ['Londres', 'Mánchester', 'Glasgow', 'Birmingham', 'Liverpool', 'Bristol', 'Edimburgo', 'Leeds'],
  CA: ['Toronto', 'Montreal', 'Calgary', 'Vancouver', 'Winnipeg', 'Ottawa', 'Edmonton', 'Halifax'],
};

const TRAINING_ARCS: Record<WrestlingStyle, { M: string[]; F: string[] }> = {
  Powerhouse: {
    M: [
      'ex levantador olímpico con fuerza descomunal',
      'forjado en combates de peso completo desde los 19 años',
      'prodigio físico criado en gimnasios de hierro y pesas',
      'atleta de enorme envergadura especializado en castigos de poder',
    ],
    F: [
      'ex campeona de halterofilia transformada en fuerza imparable',
      'gladiadora de potencia pura que domina cada choque cuerpo a cuerpo',
      'atleta imponente formada en la división pesada internacional',
      'portento físico capaz de levantar a cualquier rival sobre sus hombros',
    ],
  },
  Aéreo: {
    M: [
      'acróbata temerario curtido en las arenas independientes más exigentes',
      'especialista en vuelos de alto riesgo desde la tercera cuerda',
      'ex gimnasta que revolucionó el ritmo crucero con su velocidad',
      'volador incansable famoso por desafiar la gravedad en cada gira',
    ],
    F: [
      'acróbata vertiginosa que electrifica las gradas en cada combate',
      'voladora audaz formada en el circuito aéreo internacional',
      'ex campeona juvenil que convierte las cuerdas en su territorio',
      'estrella veloz reconocida por sus mortales y secuencias sin respiro',
    ],
  },
  Técnico: {
    M: [
      'discípulo de la vieja escuela de llaveo a ras de lona',
      'veterano de torneos universitarios de lucha grecorromana',
      'estratega minucioso obsesionado con desarmar articulaciones',
      'graduado con honores en el dojo clásico tras años de disciplina',
    ],
    F: [
      'especialista en sumisiones formada en academias de catch clásico',
      'técnica brillante capaz de revertir cualquier castigo en segundos',
      'heredera de una tradición familiar centrada en la técnica pura',
      'estratega metódica que castiga brazos y piernas hasta rendir al rival',
    ],
  },
  Brawler: {
    M: [
      'peleador callejero curtido en arenas sin reglas y jaulas de acero',
      'boxeador frustrado que llevó su pegada brutal al cuadrilátero',
      'guerrero rudo que disfruta los intercambios frontales sin tregua',
      'superviviente de batallas extremas con resistencia fuera de serie',
    ],
    F: [
      'ex peleadora de artes marciales mixtas con golpeo devastador',
      'guerrera indomable acostumbrada a duelos sin descalificación',
      'competidora frontal que jamás retrocede ante el castigo físico',
      'luchadora intensa célebre por sus rodillazos y duelos callejeros',
    ],
  },
  Showman: {
    M: [
      'antiguo presentador convertido en imán de cámaras y audiencias',
      'orador magnético capaz de encender una arena con una sola frase',
      'artista del espectáculo que domina el ritmo dramático televisivo',
      'figura mediática experta en provocar al público y robar reflectores',
    ],
    F: [
      'estrella televisiva con carisma arrollador y manejo magistral del micrófono',
      'antagonista teatral que convierte cada entrada en un evento de lujo',
      'protagonista nata experta en guerra psicológica antes de sonar la campana',
      'ícono de pasarela y lona cuya presencia dispara la audiencia',
    ],
  },
};

const PERSONALITY_FLAVOR: Record<WrestlerPersonality, { M: string; F: string }> = {
  'Líder Noble': {
    M: 'Respeta el código de vestidor y defiende el honor de la empresa',
    F: 'Respeta el código de vestidor y guía con ejemplo a las nuevas generaciones',
  },
  'Calculador Frío': {
    M: 'Estudia las debilidades ajenas con paciencia quirúrgica antes de atacar',
    F: 'Estudia las debilidades ajenas con frialdad calculada antes de golpear',
  },
  'Rebelde Imparable': {
    M: 'Desafía cualquier autoridad y crece cuando el combate se torna hostil',
    F: 'Desafía cualquier autoridad y se agiganta bajo las reglas más duras',
  },
  'Showman Narcisista': {
    M: 'Exige protagonismo absoluto y sabe monetizar cada aparición en pantalla',
    F: 'Exige los focos principales y domina la narrativa frente a las cámaras',
  },
  'Guerrero Estoico': {
    M: 'Habla poco en vestidores pero soporta castigos extremos sin pestañear',
    F: 'Mantiene calma inalterable bajo presión y nunca cede en la lona',
  },
  'Temerario Carismático': {
    M: 'Arriesga el físico en maniobras espectaculares que conquistan al público',
    F: 'Arriesga el físico en secuencias memorables que levantan a toda la arena',
  },
  'Veterano Estratega': {
    M: 'Usa décadas de colmillo y experiencia para controlar el ritmo de cualquier lucha',
    F: 'Aplica veteranía y psicología superior para inclinar cualquier duelo a su favor',
  },
  'Bestia Implacable': {
    M: 'Impone respeto inmediato con mirada intimidante y ofensiva demoledora',
    F: 'Avasalla a sus oponentes con agresividad constante desde el primer segundo',
  },
};

export function pickUniqueAlias(params: {
  country: CountryCode;
  gender: Gender;
  style: WrestlingStyle;
  seed: string;
  usedAliases: Set<string>;
}): string {
  const { country, gender, style, seed, usedAliases } = params;
  const titles = gender === 'F' ? FEMALE_TITLES_BY_STYLE[style] : MALE_TITLES_BY_STYLE[style];
  const epithets = REGIONAL_EPITHETS[country];
  const h = hashNum(seed + '_alias');

  for (let attempt = 0; attempt < 240; attempt++) {
    const tIdx = (h + attempt * 7) % titles.length;
    const eIdx = (Math.floor(h / 11) + attempt * 5 + Math.floor(attempt / titles.length)) % epithets.length;
    const candidate = `${titles[tIdx]} ${epithets[eIdx]}`;
    const key = candidate.toLowerCase();
    if (!usedAliases.has(key)) {
      usedAliases.add(key);
      return candidate;
    }
  }

  // Cross-style fallback pool if regional slot saturates
  const allStyles: WrestlingStyle[] = ['Técnico', 'Aéreo', 'Brawler', 'Powerhouse', 'Showman'];
  const allCountries: CountryCode[] = ['MX', 'US', 'JP', 'UK', 'CA'];
  for (let sIdx = 0; sIdx < allStyles.length; sIdx++) {
    const sTitles = gender === 'F' ? FEMALE_TITLES_BY_STYLE[allStyles[sIdx]] : MALE_TITLES_BY_STYLE[allStyles[sIdx]];
    for (const c of allCountries) {
      for (const t of sTitles) {
        for (const ep of REGIONAL_EPITHETS[c]) {
          const candidate = `${t} ${ep}`;
          if (!usedAliases.has(candidate.toLowerCase())) {
            usedAliases.add(candidate.toLowerCase());
            return candidate;
          }
        }
      }
    }
  }

  const emergency = `${titles[h % titles.length]} Internacional`;
  usedAliases.add(emergency.toLowerCase());
  return emergency;
}

export function pickUniqueFinisher(params: {
  country: CountryCode;
  style: WrestlingStyle;
  seed: string;
  usedFinishers: Set<string>;
}): string {
  const { country, style, seed, usedFinishers } = params;
  const moves = FINISHER_BASE_MOVES[style];
  const mods = FINISHER_MODIFIERS[country];
  const h = hashNum(seed + '_fin');

  for (let attempt = 0; attempt < 240; attempt++) {
    const mIdx = (h + attempt * 5) % moves.length;
    const modIdx = (Math.floor(h / 13) + attempt * 3 + Math.floor(attempt / moves.length)) % mods.length;
    const candidate = `${moves[mIdx]} ${mods[modIdx]}`;
    const key = candidate.toLowerCase();
    if (!usedFinishers.has(key)) {
      usedFinishers.add(key);
      return candidate;
    }
  }

  const extraTags = ['Invertido', 'en Espiral', 'de la Casa', 'Sempiterno', 'Definitivo'];
  for (const m of moves) {
    for (const mod of mods) {
      for (const extra of extraTags) {
        const candidate = `${m} ${mod} ${extra}`;
        if (!usedFinishers.has(candidate.toLowerCase())) {
          usedFinishers.add(candidate.toLowerCase());
          return candidate;
        }
      }
    }
  }

  const fallback = `${moves[h % moves.length]} Maestro`;
  usedFinishers.add(fallback.toLowerCase());
  return fallback;
}

export function buildUniqueBiography(params: {
  id: string;
  name: string;
  alias: string;
  gender: Gender;
  age: number;
  nationality: CountryCode;
  style: WrestlingStyle;
  alignment: Alignment;
  personality: WrestlerPersonality;
  finisher: string;
  promotionName: string;
  tier?: string;
  cardPosition?: CardPosition;
  masked?: boolean;
  visualTrait?: string;
  usedBios: Set<string>;
}): string {
  const {
    id,
    name,
    alias,
    gender,
    age,
    nationality,
    style,
    alignment,
    personality,
    finisher,
    promotionName,
    tier,
    masked,
    visualTrait,
    usedBios,
  } = params;

  const h = hashNum(id + '_bio');
  const cities = ORIGIN_CITIES[nationality];
  const city = cities[h % cities.length];
  const arcList = TRAINING_ARCS[style][gender];
  const arc = arcList[(h >>> 3) % arcList.length];
  const pFlavor =
    personality === 'Veterano Estratega' && age < 36
      ? gender === 'F'
        ? 'Aplica lectura táctica y psicología superior para inclinar cualquier duelo a su favor'
        : 'Lee el ritmo del combate con madurez táctica y frialdad superior'
      : PERSONALITY_FLAVOR[personality][gender];

  const ageClause =
    age >= 38
      ? `Con ${age} años y amplia trayectoria en el circuito profesional`
      : age <= 23
      ? `Con apenas ${age} años y hambre de consagrarse pronto`
      : `A sus ${age} años en plena madurez atlética`;

  const maskClause = visualTrait
    ? `, ${visualTrait}`
    : masked
    ? gender === 'F'
      ? ', defiende su identidad enmascarada con orgullo'
      : ', porta su máscara sagrada como estandarte en cada arena'
    : '';

  const dePromotion = /^el\s+/.test(promotionName)
    ? `del ${promotionName.slice(3)}`
    : `de ${promotionName}`;
  const aPromotion = /^el\s+/.test(promotionName)
    ? `al ${promotionName.slice(3)}`
    : `a ${promotionName}`;

  const alignHook =
    alignment === 'Face'
      ? `busca conquistar el respaldo genuino del público ${dePromotion}`
      : `no duda en aprovechar cada ventaja táctica para someter ${aPromotion}`;

  const finisherHook =
    tier === 'Estelar'
      ? `su temido remate ${finisher} ha definido combates estelares de alto calibre`
      : tier === 'Promesa'
      ? `perfecciona día a día su ${finisher} para escalar rumbo al oro`
      : `busca sellar cada victoria decisiva aplicando su ${finisher}`;

  const openings = [
    `Oriund${gender === 'F' ? 'a' : 'o'} de ${city}, ${name} ("${alias}") es ${gender === 'F' ? 'una' : 'un'} ${arc}.`,
    `Desde ${city}, ${name}, conocid${gender === 'F' ? 'a' : 'o'} como "${alias}", se abrió paso como ${arc}.`,
    `Formad${gender === 'F' ? 'a' : 'o'} en ${city}, ${name} ("${alias}") destaca en el elenco ${dePromotion} como ${arc}.`,
    `Representando a ${city}, ${name} —"${alias}"— llegó ${aPromotion} tras consolidarse como ${arc}.`,
  ];

  for (let attempt = 0; attempt < 20; attempt++) {
    const open = openings[(h + attempt) % openings.length];
    const extraTag =
      attempt === 0
        ? ''
        : ` En ${promotionName}, ${finisherHook}.`;
    const candidate = `${open} ${ageClause}${maskClause}, ${pFlavor.charAt(0).toLowerCase() + pFlavor.slice(1)} y ${alignHook}, donde ${finisherHook}.${extraTag}`;
    const key = candidate.toLowerCase();
    if (!usedBios.has(key)) {
      usedBios.add(key);
      return candidate;
    }
  }

  const fallback = `${openings[0]} ${ageClause}${maskClause}, ${name} destaca en ${promotionName} gracias a su ${finisher}.`;
  usedBios.add(fallback.toLowerCase());
  return fallback;
}
