import { CountryCode, Gender, Wrestler, WrestlingStyle } from '../types/game';
import { CANONICAL_PORTRAIT_TO_CHARACTER } from './characterCatalogData';

export interface PortraitPersonaTheme {
  names: string[];
  aliases: string[];
  finishers: string[];
  bioTrait: string;
}

export interface PortraitCatalogEntry {
  id: string;
  label: string;
  url: string;
  gender: Gender;
  masked?: boolean;
  styles: WrestlingStyle[];
  regions: CountryCode[];
  veteran?: boolean;
  allowMirror?: boolean;
  bioTrait?: string;
  persona?: PortraitPersonaTheme;
  /** Restricts this portrait strictly to specific canonical wrestler IDs (prevents random collisions). */
  reservedForIds?: string[];
}

export const PORTRAIT_LIBRARY: PortraitCatalogEntry[] = [
  {
    id: 'titan',
    label: 'Luchador Enmascarado Carmesí',
    url: '/src/assets/images/portraits/titan.webp',
    gender: 'M',
    masked: true,
    styles: ['Powerhouse', 'Brawler', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: true,
    reservedForIds: ['w_1'],
  },
  {
    id: 'viper',
    label: 'Volador Plata y Negro (Sin Máscara)',
    url: '/src/assets/images/portraits/viper.webp',
    gender: 'M',
    masked: false,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'JP'],
    allowMirror: true,
  },
  {
    id: 'crown',
    label: 'Campeón Veterano',
    url: '/src/assets/images/portraits/crown.webp',
    gender: 'M',
    styles: ['Técnico', 'Showman', 'Powerhouse'],
    regions: ['US', 'CA', 'UK'],
    veteran: true,
    allowMirror: true,
    reservedForIds: ['w_2'],
  },
  {
    id: 'valkyrie',
    label: 'Guerrera Brawler',
    url: '/src/assets/images/portraits/valkyrie.webp',
    gender: 'F',
    styles: ['Brawler', 'Powerhouse'],
    regions: ['US', 'CA', 'UK'],
    allowMirror: true,
  },
  {
    id: 'samurai',
    label: 'Puroresu Técnico Azul',
    url: '/src/assets/images/portraits/samurai.webp',
    gender: 'M',
    styles: ['Técnico', 'Brawler'],
    regions: ['JP'],
    allowMirror: true,
  },
  {
    id: 'luchadora',
    label: 'Luchadora Máscara Esmeralda',
    url: '/src/assets/images/portraits/luchadora.webp',
    gender: 'F',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'giant',
    label: 'Gigante Powerhouse',
    url: '/src/assets/images/portraits/giant.webp',
    gender: 'M',
    styles: ['Powerhouse', 'Brawler'],
    regions: ['US', 'CA', 'UK'],
    allowMirror: true,
  },
  {
    id: 'showman',
    label: 'Showman Gafas Plateadas',
    url: '/src/assets/images/portraits/showman.webp',
    gender: 'M',
    styles: ['Showman', 'Técnico'],
    regions: ['US', 'CA', 'MX'],
    allowMirror: true,
  },
  {
    id: 'british',
    label: 'Maestro Catch Británico',
    url: '/src/assets/images/portraits/british.webp',
    gender: 'M',
    styles: ['Técnico', 'Showman'],
    regions: ['UK', 'CA'],
    veteran: true,
    allowMirror: true,
  },
  {
    id: 'euro_tactician',
    label: 'Técnico Europeo Barba Candado',
    url: '/src/assets/images/portraits/euro_tactician.webp',
    gender: 'M',
    styles: ['Técnico', 'Brawler'],
    regions: ['UK', 'CA', 'US'],
    allowMirror: true,
  },
  {
    id: 'hardcore_mohawk',
    label: 'Brawler Nocturno Cresta',
    url: '/src/assets/images/portraits/hardcore_mohawk.webp',
    gender: 'M',
    styles: ['Brawler', 'Powerhouse'],
    regions: ['US', 'MX', 'UK'],
    allowMirror: true,
  },
  {
    id: 'legend_cometa_mx',
    label: 'Leyenda Enmascarada Clásica',
    url: '/src/assets/images/portraits/legend_cometa_mx.webp',
    gender: 'M',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX'],
    veteran: true,
    allowMirror: true,
    reservedForIds: ['leg_1'],
  },
  {
    id: 'legend_watanabe_jp',
    label: 'Leyenda Puroresu Veterana',
    url: '/src/assets/images/portraits/legend_watanabe_jp.webp',
    gender: 'M',
    styles: ['Técnico', 'Brawler'],
    regions: ['JP'],
    veteran: true,
    allowMirror: true,
    reservedForIds: ['leg_2'],
  },
  {
    id: 'legend_vance_us',
    label: 'Ícono Veterano Estelar',
    url: '/src/assets/images/portraits/legend_vance_us.webp',
    gender: 'M',
    styles: ['Showman', 'Powerhouse'],
    regions: ['US', 'CA'],
    veteran: true,
    allowMirror: true,
  },
  {
    id: 'legend_reginald_uk',
    label: 'Patriarca Catch Británico',
    url: '/src/assets/images/portraits/legend_reginald_uk.webp',
    gender: 'M',
    styles: ['Técnico'],
    regions: ['UK'],
    veteran: true,
    allowMirror: true,
  },
  {
    id: 'lucha_tiger_gold',
    label: 'Enmascarado Tigre Dorado',
    url: '/src/assets/images/portraits/lucha_tiger_gold.webp',
    gender: 'M',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'JP'],
    allowMirror: true,
  },
  {
    id: 'pacific_power',
    label: 'Emperador Powerhouse Oscuro',
    url: '/src/assets/images/portraits/pacific_power.webp',
    gender: 'M',
    styles: ['Powerhouse', 'Brawler'],
    regions: ['US', 'MX', 'CA'],
    allowMirror: true,
  },
  {
    id: 'woman_brawler_braids',
    label: 'Peleadora Trenzas de Hierro',
    url: '/src/assets/images/portraits/woman_brawler_braids.webp',
    gender: 'F',
    styles: ['Brawler', 'Powerhouse'],
    regions: ['UK', 'US', 'CA'],
    allowMirror: true,
  },
  {
    id: 'showman_extravagant',
    label: 'Showman Neón y Lentejuelas',
    url: '/src/assets/images/portraits/showman_extravagant.webp',
    gender: 'M',
    styles: ['Showman', 'Aéreo'],
    regions: ['US', 'MX', 'UK'],
    allowMirror: true,
  },
  {
    id: 'puro_striker',
    label: 'Golpeador Strong Style',
    url: '/src/assets/images/portraits/puro_striker.webp',
    gender: 'M',
    styles: ['Técnico', 'Brawler'],
    regions: ['JP'],
    allowMirror: true,
  },
  {
    id: 'lucha_crimson_woman',
    label: 'Voladora Máscara Carmesí',
    url: '/src/assets/images/portraits/lucha_crimson_woman.webp',
    gender: 'F',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'prospect_young_mx',
    label: 'Prospecto Atlético Juvenil',
    url: '/src/assets/images/portraits/prospect_young_mx.webp',
    gender: 'M',
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'manager_suit',
    label: 'Estratega Veterano Elegante',
    url: '/src/assets/images/portraits/manager_suit.webp',
    gender: 'M',
    styles: ['Showman', 'Técnico'],
    regions: ['US', 'UK', 'CA'],
    veteran: true,
    allowMirror: true,
  },
  {
    id: 'lucha_cyber_cyan',
    label: 'Enmascarado Cibernético Neón',
    url: '/src/assets/images/portraits/lucha_cyber_cyan.webp',
    gender: 'M',
    masked: true,
    styles: ['Aéreo', 'Showman'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'giant_monster',
    label: 'Coloso Intimidante',
    url: '/src/assets/images/portraits/giant_monster.webp',
    gender: 'M',
    styles: ['Powerhouse', 'Brawler'],
    regions: ['US', 'CA', 'UK'],
    allowMirror: true,
  },
  {
    id: 'woman_heel_burgundy',
    label: 'Estratega Ruda Borgoña',
    url: '/src/assets/images/portraits/woman_heel_burgundy.webp',
    gender: 'F',
    styles: ['Showman', 'Técnico'],
    regions: ['US', 'UK', 'CA'],
    allowMirror: true,
  },
  {
    id: 'veteran_brawler',
    label: 'Matón Callejero Cicatrices',
    url: '/src/assets/images/portraits/veteran_brawler.webp',
    gender: 'M',
    styles: ['Brawler', 'Powerhouse'],
    regions: ['US', 'MX', 'UK'],
    veteran: true,
    allowMirror: true,
  },
  {
    id: 'lucha_emerald',
    label: 'Campeón Máscara Esmeralda',
    url: '/src/assets/images/portraits/lucha_emerald.webp',
    gender: 'M',
    masked: true,
    styles: ['Técnico', 'Aéreo'],
    regions: ['MX'],
    allowMirror: true,
  },
  {
    id: 'puro_junior',
    label: 'Junior Pesado Japonés',
    url: '/src/assets/images/portraits/puro_junior.webp',
    gender: 'M',
    styles: ['Aéreo', 'Técnico'],
    regions: ['JP'],
    allowMirror: true,
  },
  {
    id: 'british_tech',
    label: 'Virtuoso Catch Londres',
    url: '/src/assets/images/portraits/british_tech.webp',
    gender: 'M',
    styles: ['Técnico'],
    regions: ['UK', 'CA'],
    allowMirror: true,
  },
  {
    id: 'showman_pompadour',
    label: 'Estrella Pompadour Dorado',
    url: '/src/assets/images/portraits/showman_pompadour.webp',
    gender: 'M',
    styles: ['Showman'],
    regions: ['US', 'CA'],
    allowMirror: true,
  },
  {
    id: 'woman_flyer_blonde',
    label: 'Voladora Atlética Rubia',
    url: '/src/assets/images/portraits/woman_flyer_blonde.webp',
    gender: 'F',
    styles: ['Aéreo', 'Showman'],
    regions: ['US', 'CA', 'UK'],
    allowMirror: true,
  },
  {
    id: 'woman_tech_latina',
    label: 'Técnica Implacable Latina',
    url: '/src/assets/images/portraits/woman_tech_latina.webp',
    gender: 'F',
    styles: ['Técnico', 'Brawler'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'luchadora_phoenix',
    label: 'Luchadora Fénix Esmeralda y Oro',
    url: '/src/assets/images/luchadora_phoenix_portrait_1797383110908.webp',
    gender: 'F',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'joshi_striker',
    label: 'Guerrera Joshi Strong Style',
    url: '/src/assets/images/joshi_striker_portrait_1797383112396.webp',
    gender: 'F',
    styles: ['Técnico', 'Brawler'],
    regions: ['JP'],
    allowMirror: false,
  },
  {
    id: 'cruiser_flyer_mx',
    label: 'Volador Relámpago Plata y Azul',
    url: '/src/assets/images/cruiser_flyer_mx_portrait_1797383111836.webp',
    gender: 'M',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: false,
  },
  {
    id: 'powerhouse_viking',
    label: 'Coloso Powerhouse Barba Trenzada',
    url: '/src/assets/images/powerhouse_viking_portrait_1797383112665.webp',
    gender: 'M',
    styles: ['Powerhouse', 'Brawler'],
    regions: ['US', 'UK', 'CA'],
    allowMirror: true,
  },
  {
    id: 'canadian_tech',
    label: 'Técnico Atlético de Ontario',
    url: '/src/assets/images/canadian_tech_portrait_1797383112308.webp',
    gender: 'M',
    styles: ['Técnico', 'Brawler'],
    regions: ['CA'],
    allowMirror: false,
  },
  {
    id: 'aristocrat_heel',
    label: 'Rudo Aristócrata Abrigo Dorado',
    url: '/src/assets/images/aristocrat_heel_portrait_1797383112492.webp',
    gender: 'M',
    styles: ['Showman', 'Técnico'],
    regions: ['US', 'UK', 'CA'],
    allowMirror: false,
  },
];

// Curated visual metadata & mask personas verified against all 6 portrait sheets
const ML_PERSONAS: Record<number, PortraitPersonaTheme> = {
  0: {
    names: ['El Águila Dorada', 'Cóndor Imperial'],
    aliases: ['Alas del Imperio', 'Soberano Dorado'],
    finishers: ['Vuelo del Cóndor', 'Picada Dorada'],
    bioTrait: 'porta una majestuosa máscara dorada con alas carmesí',
  },
  1: {
    names: ['Ángel Celeste', 'Guardián Azulino'],
    aliases: ['Escudo del Cielo', 'Centella Celeste'],
    finishers: ['Plancha Celestial', 'Cruz Azul'],
    bioTrait: 'viste una clásica máscara azul celeste con cruz plateada',
  },
  2: {
    names: ['Toro Veneno', 'Diablo Neón'],
    aliases: ['Furia Tóxica', 'Cornada Nocturna'],
    finishers: ['Embestida Venenosa', 'Destello Verde'],
    bioTrait: 'intimida con su máscara negra de cuernos verde neón',
  },
  3: {
    names: ['Calavera Roja', 'Espectro Blanco'],
    aliases: ['Sombra del Panteón', 'Heraldo Carmesí'],
    finishers: ['Sentencia de Hueso', 'Cráneo Final'],
    bioTrait: 'impone respeto con su máscara blanca de calavera y trazos rojos',
  },
  4: {
    names: ['Centella Púrpura', 'Duque Violeta'],
    aliases: ['Majestad Aérea', 'Relámpago Real'],
    finishers: ['Mística Violeta', 'Giro Imperial'],
    bioTrait: 'combina elegancia y vuelos con su máscara morada de franjas doradas',
  },
  5: {
    names: ['Avispón Dorado', 'Furia Amarilla'],
    aliases: ['Aguijón Letal', 'Rayo Dorado'],
    finishers: ['Picadura 450', 'Zumbido Mortal'],
    bioTrait: 'deslumbra en el aire con su máscara amarilla rayada en negro',
  },
  6: {
    names: ['Oni de Plata', 'Kishin Plateado'],
    aliases: ['Espíritu Demoníaco', 'Máscara de Hierro'],
    finishers: ['Ira del Oni', 'Garra Plateada'],
    bioTrait: 'porta una temible máscara plateada de demonio oni con cuernos',
  },
  7: {
    names: ['Tigre de Bengala', 'Tigre Salvaje'],
    aliases: ['Garra del Oriente', 'Felino Indomable'],
    finishers: ['Suplex del Tigre', 'Zarpa Salvaje'],
    bioTrait: 'rinde homenaje a las grandes leyendas con su feroz máscara de tigre',
  },
  8: {
    names: ['Furia Esmeralda', 'Cruz de Jade'],
    aliases: ['Corazón Azteca', 'Templo Verde'],
    finishers: ['Huracarrana Esmeralda', 'Llave de Jade'],
    bioTrait: 'defiende la tradición técnica con su máscara esmeralda y cruz dorada',
  },
  9: {
    names: ['Centinela Negro', 'Ciber-Sombra'],
    aliases: ['Visor Táctico', 'Operador Nocturno'],
    finishers: ['Impacto Binario', 'Código Oscuro'],
    bioTrait: 'oculta su rostro tras una máscara negra táctica con visor azul',
  },
  10: {
    names: ['Llama Carmesí', 'Fuego Blanco'],
    aliases: ['Infierno Aéreo', 'Volcán del Ring'],
    finishers: ['Antorcha Mortal', 'Flama 630'],
    bioTrait: 'enciende la arena con su máscara roja envuelta en flamas blancas',
  },
  11: {
    names: ['Ciclón Azul', 'Cometa Celeste'],
    aliases: ['Viento de Plata', 'Tormenta del Ring'],
    finishers: ['Torbellino Azul', 'Plancha Celeste'],
    bioTrait: 'surca las cuerdas con su máscara azul metálico y detalles plateados',
  },
  12: {
    names: ['Fénix Blanco', 'Halcón Carmesí'],
    aliases: ['Vuelo Sagrado', 'Pluma Roja'],
    finishers: ['Ala Carmesí', 'Renacer 450'],
    bioTrait: 'sobresale por su máscara blanca adornada con flamas carmesí',
  },
  13: {
    names: ['Caballero Oscuro', 'Rey de Ébano'],
    aliases: ['Nobleza Negra', 'Soberano de Oro'],
    finishers: ['Cruz de Ébano', 'Veredicto Oscuro'],
    bioTrait: 'impresiona con su elegante máscara negra bordada en oro',
  },
  14: {
    names: ['Meteoro del Pacífico', 'Fuego Azul'],
    aliases: ['Choque Tropical', 'Cometa Naranja'],
    finishers: ['Bomba Meteoro', 'Estallido Solar'],
    bioTrait: 'fusiona velocidad y potencia con su máscara azul de flamas naranjas',
  },
  15: {
    names: ['El Príncipe Morado', 'Cráneo Púrpura'],
    aliases: ['Soberano de las Sombras', 'Señor Violeta'],
    finishers: ['Sentencia Púrpura', 'Mística de Calavera'],
    bioTrait: 'porta su inconfundible máscara morada de calavera y capa real',
  },
  16: {
    names: ['Minotauro de Oro', 'Toro Dorado'],
    aliases: ['Fuerza Cornuda', 'Coloso de Bronce'],
    finishers: ['Embestida Dorada', 'Martinete del Toro'],
    bioTrait: 'atropella a sus rivales con su máscara dorada de grandes cuernos',
  },
  17: {
    names: ['Código Cian', 'Neón Nocturno'],
    aliases: ['Pulso Digital', 'Sombra Eléctrica'],
    finishers: ['Destello Cian', 'Reinicio Aéreo'],
    bioTrait: 'moderniza la lucha aérea con su máscara negra de líneas cian',
  },
  18: {
    names: ['Jaguar Esmeralda', 'Ciclón Verde'],
    aliases: ['Furia de la Selva', 'Salto Dorado'],
    finishers: ['Garra Esmeralda', 'Tornillo Verde'],
    bioTrait: 'honra la escuela clásica con su máscara verde y amarilla',
  },
  19: {
    names: ['Halcón de Plata', 'Águila Carmesí'],
    aliases: ['Depredador del Aire', 'Vuelo Imperial'],
    finishers: ['Picada Plateada', 'Alas de Plata'],
    bioTrait: 'domina las alturas con su máscara plateada y emblema de águila roja',
  },
  20: {
    names: ['El Rayo Chicali', 'Relámpago Azul'],
    aliases: ['Tormenta de Mexicali', 'Trueno de Baja'],
    finishers: ['Descarga Chicali', 'Impacto Eléctrico'],
    bioTrait: 'electriza cada arena con su máscara azul cruzada por rayos eléctricos',
  },
  21: {
    names: ['Oni Carmesí', 'Demonio Rojo'],
    aliases: ['Pesadilla del Ring', 'Furia Infernal'],
    finishers: ['Garras del Averno', 'Fuego Oni'],
    bioTrait: 'siembra respeto con su máscara demoníaca negra y roja de cuernos oscuros',
  },
  22: {
    names: ['Sol de Oro', 'Guerrero Plateado'],
    aliases: ['Resplandor Real', 'Astro Dorado'],
    finishers: ['Destello Solar', 'Plancha de Oro'],
    bioTrait: 'brilla bajo los reflectores con su máscara dorada y plateada',
  },
  23: {
    names: ['Huesos Negros', 'Calaca Nocturna'],
    aliases: ['Guardia del Panteón', 'Sombra Mortal'],
    finishers: ['Lápida Final', 'Quebradora Ósea'],
    bioTrait: 'desafía la lona con su máscara de calavera blanca y negra',
  },
  24: {
    names: ['Infierno Naranja', 'Llamarada Negra'],
    aliases: ['Calor Extremo', 'Volcán Vivo'],
    finishers: ['Explosión Naranja', 'Bomba Ígnea'],
    bioTrait: 'desata intensidad con su máscara naranja de flamas negras',
  },
  25: {
    names: ['Soberano Esmeralda', 'Místico Verde'],
    aliases: ['Heredero del Templo', 'Guardia de Jade'],
    finishers: ['Llave Esmeralda', 'Nudo de Jade'],
    bioTrait: 'representa el llaveo clásico con su máscara esmeralda y cruz dorada',
  },
  26: {
    names: ['Titán Violeta', 'Toro Púrpura'],
    aliases: ['Bestia Real', 'Coloso Violeta'],
    finishers: ['Azote Violeta', 'Cornada Imperial'],
    bioTrait: 'impone presencia física con su máscara púrpura y plateada de cuernos',
  },
  27: {
    names: ['Sombra Carmesí', 'Colmillo Rojo'],
    aliases: ['Cazador Nocturno', 'Filo Escarlata'],
    finishers: ['Estocada Roja', 'Castigo Nocturno'],
    bioTrait: 'ataca sin tregua tras su amenazante máscara negra con trazos rojos',
  },
  28: {
    names: ['Huracán Blanco', 'Tormenta Celeste'],
    aliases: ['Furia del Cielo', 'Relámpago Blanco'],
    finishers: ['Ciclón Blanco', 'Salto Celeste'],
    bioTrait: 'vuela sin frenos con su máscara azul rey y flamas blancas',
  },
  29: {
    names: ['Tigre Dorado', 'Rey Felino'],
    aliases: ['Rugido de Oro', 'Furia Salvaje'],
    finishers: ['Zarpa Dorada', 'Bomba Felina'],
    bioTrait: 'conquista las arenas con su icónica máscara dorada de tigre',
  },
  30: {
    names: ['Cruz Carmesí', 'Barón Escarlata'],
    aliases: ['Guardián Borgoña', 'Linaje Rojo'],
    finishers: ['Mística Escarlata', 'Sello Carmesí'],
    bioTrait: 'combina elegancia y contundencia con su máscara vino y cruz dorada',
  },
  31: {
    names: ['Estrella de Plata', 'Centella Plateada'],
    aliases: ['Brillo Eléctrico', 'Cometa de Plata'],
    finishers: ['Meteoro Plateado', 'Destello Azul'],
    bioTrait: 'deslumbra al público con su máscara plateada de destellos azules',
  },
  32: {
    names: ['Tigre Negro', 'Flama Oscura'],
    aliases: ['Acechador Nocturno', 'Garra Ígnea'],
    finishers: ['Salto del Tigre Negro', 'Zarpazo Oscuro'],
    bioTrait: 'sorprende desde las cuerdas con su máscara negra de flamas naranjas',
  },
  33: {
    names: ['Alas Blancas', 'Ángel Carmesí'],
    aliases: ['Vuelo Puro', 'Fénix Celeste'],
    finishers: ['Plancha Angelical', 'Giro Carmesí'],
    bioTrait: 'conquista a la afición con su máscara blanca de alas rojas',
  },
  34: {
    names: ['Emperador Púrpura', 'Duque de Oro'],
    aliases: ['Mística Imperial', 'Corona Violeta'],
    finishers: ['Corona Púrpura', 'Candado Real'],
    bioTrait: 'exhibe porte estelar con su máscara morada adornada en oro',
  },
  35: {
    names: ['Cráneo Esmeralda', 'Espectro Verde'],
    aliases: ['Muerte Jade', 'Calavera de Plata'],
    finishers: ['Guillotina Esmeralda', 'Sello de Jade'],
    bioTrait: 'hiela la sangre de sus rivales con su máscara de calavera verde y plata',
  },
};

const WL_MASKED_PERSONAS: Record<number, PortraitPersonaTheme> = {
  6: {
    names: ['Diosa Esmeralda', 'Jade Imperial'],
    aliases: ['Princesa Verde', 'Luz Esmeralda'],
    finishers: ['Vuelo Esmeralda', 'Llave de Jade'],
    bioTrait: 'porta una elegante máscara esmeralda y oro',
  },
  7: {
    names: ['Fénix Escarlata', 'Ala Carmesí'],
    aliases: ['Fuego del Ring', 'Pluma Roja'],
    finishers: ['Renacer Escarlata', 'Plancha del Fénix'],
    bioTrait: 'brilla con su máscara roja y plateada de ave fénix',
  },
  8: {
    names: ['Pantera Azul', 'Jaguar Celeste'],
    aliases: ['Furia Felina', 'Reina Azul'],
    finishers: ['Zarpa Azul', 'Salto de Pantera'],
    bioTrait: 'acecha el cuadrilátero con su máscara azul de pantera',
  },
  9: {
    names: ['Mariposa Púrpura', 'Morfo Violeta'],
    aliases: ['Vuelo Místico', 'Alas Violetas'],
    finishers: ['Espiral Violeta', 'Mística Mariposa'],
    bioTrait: 'deslumbra en el aire con su máscara morada de mariposa',
  },
  10: {
    names: ['Serpiente de Jade', 'Cobra Esmeralda'],
    aliases: ['Veneno Verde', 'Reina Reptil'],
    finishers: ['Mordida de Jade', 'Candado Cobra'],
    bioTrait: 'intimida con su singular máscara verde de serpiente',
  },
  11: {
    names: ['Centella Chicali', 'Rayo Femenil'],
    aliases: ['Chispa Eléctrica', 'Tormenta Dorada'],
    finishers: ['Descarga Femenil', 'Plancha Eléctrica'],
    bioTrait: 'electriza las gradas con su máscara azul de rayos dorados',
  },
  15: {
    names: ['Estrella Americana', 'Dama Libertad'],
    aliases: ['Orgullo de Barras', 'Estrella del Norte'],
    finishers: ['Lanza Estelar', 'Bomba Americana'],
    bioTrait: 'luce una vibrante máscara de barras y estrellas',
  },
  17: {
    names: ['Relámpago Azul Femenil', 'Centella Celeste'],
    aliases: ['Furia de Baja', 'Rayo Celeste'],
    finishers: ['Impacto Celeste', 'Huracarrana Azul'],
    bioTrait: 'vuela desde la tercera cuerda con su máscara azul y oro de relámpagos',
  },
  19: {
    names: ['La Catrina Roja', 'Rosa Calavera'],
    aliases: ['Dama del Mictlán', 'Flor Eterna'],
    finishers: ['Sentencia Catrina', 'Nudo del Mictlán'],
    bioTrait: 'honra la tradición mexicana con su máscara artística de catrina',
  },
  21: {
    names: ['Ciber-Estrella', 'Neón Violeta'],
    aliases: ['Pulso Futurista', 'Reina Digital'],
    finishers: ['Destello Cibernético', 'Salto Neón'],
    bioTrait: 'porta una moderna máscara cibernética con luces neón',
  },
  22: {
    names: ['Araña Nocturna', 'Viuda Azul'],
    aliases: ['Red Mortal', 'Sombra Arácnida'],
    finishers: ['Telaraña Azul', 'Candado Viuda'],
    bioTrait: 'teje sumisiones con su máscara azul marino de telaraña',
  },
  23: {
    names: ['Viuda de Bronce', 'Araña Dorada'],
    aliases: ['Trampa de Oro', 'Seda Letal'],
    finishers: ['Picadura de Bronce', 'Llave Arácnida'],
    bioTrait: 'atrapa a sus rivales con su máscara bronce y plata de telaraña',
  },
  25: {
    names: ['Reina Azteca', 'Sol de Tenochtitlán'],
    aliases: ['Emperatriz Dorada', 'Guerrera del Templo'],
    finishers: ['Sacrificio Azteca', 'Plancha del Templo'],
    bioTrait: 'impone majestuosidad con su penacho y máscara ceremonial azteca',
  },
  26: {
    names: ['Estrella Cósmica', 'Nebulosa Azul'],
    aliases: ['Constelación Viva', 'Luz Sideral'],
    finishers: ['Cometa Cósmico', 'Caída Sideral'],
    bioTrait: 'brilla en cada vuelo con su máscara azul de constelaciones',
  },
  27: {
    names: ['La Tigresa Dorada', 'Garra Felina'],
    aliases: ['Fiera del Ring', 'Reina Tigre'],
    finishers: ['Zarpazo Dorado', 'Suplex Tigresa'],
    bioTrait: 'desata furia sobre la lona con su máscara de tigresa',
  },
  28: {
    names: ['Diosa del Sol', 'Pluma Carmesí'],
    aliases: ['Fuego Ceremonial', 'Carnaval Real'],
    finishers: ['Danza Solar', 'Giro Carmesí'],
    bioTrait: 'cautiva a la arena con su máscara ceremonial emplumada',
  },
  29: {
    names: ['Neón Azteca', 'Prisma Jade'],
    aliases: ['Fulgor Moderno', 'Estrella Neón'],
    finishers: ['Destello Prisma', 'Salto Neón'],
    bioTrait: 'combina tradición y modernidad con su máscara geométrica neón',
  },
  31: {
    names: ['Flama Violeta', 'Furia Rosa'],
    aliases: ['Chispa Púrpura', 'Tormenta Neón'],
    finishers: ['Tornillo Violeta', 'Estrella Rosa'],
    bioTrait: 'electriza la división femenil con su máscara violeta de flamas',
  },
  32: {
    names: ['Esmeralda Neón', 'Fulgor Cibernético'],
    aliases: ['Ritmo Eléctrico', 'Vanguardia Verde'],
    finishers: ['Rayo Esmeralda', 'Plancha Neón'],
    bioTrait: 'domina las alturas con su máscara fucsia y verde neón',
  },
  33: {
    names: ['Sirena Azul', 'Perla del Pacífico'],
    aliases: ['Marea Alta', 'Reina del Océano'],
    finishers: ['Olas del Pacífico', 'Sumisión Marina'],
    bioTrait: 'resalta con su máscara turquesa inspirada en el océano',
  },
  34: {
    names: ['Forja Imperial', 'Valquiria Mecánica'],
    aliases: ['Acero y Bronce', 'Relojera Letal'],
    finishers: ['Engranaje Final', 'Martinete de Bronce'],
    bioTrait: 'impacta con su original máscara de bronce y engranajes',
  },
  35: {
    names: ['Valkiria de Plata', 'Águila Real Femenil'],
    aliases: ['Alas de Acero', 'Soberana Plateada'],
    finishers: ['Vuelo de Valkiria', 'Plancha Real'],
    bioTrait: 'impone respeto con su máscara alada plateada y dorada',
  },
};

const WL_UNMASKED = new Set([0, 1, 2, 3, 4, 5, 12, 13, 14, 16, 18, 20, 24, 30]);
const WL_LATIN_OR_US = new Set([1, 3, 5, 12, 13, 14, 16, 18, 24, 30]);

const WJ_JP = new Set([0, 1, 6, 12, 18, 24, 30]);
const WJ_UK_FLAG = new Set([7, 13, 19]);
const WJ_SHOWMAN = new Set([17, 28, 34]);
const WJ_BRAWLER = new Set([9, 12, 18]);

const ML_JP = new Set([6, 7, 21, 29]);

const MP_JP = new Set([28, 34]);
const MP_MX = new Set([1, 2, 11, 13, 14, 18, 23, 25, 31]);

const MT_JP = new Set([0, 1, 6, 12, 18, 19, 24, 30]);
const MT_MX = new Set([16, 17, 23, 31, 32, 33, 34, 35]);

const MS_JP = new Set([35]);
const MS_MX = new Set([25, 33]);
const MS_VETERAN = new Set([4, 5, 11, 16, 17, 22, 23, 28, 30, 31, 32, 33, 34, 35]);
const MS_SHOWMAN = new Set([1, 2, 3, 6, 7, 8, 12, 13, 14, 18, 19, 20, 21, 24, 25]);

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

const GENERATED_216_PORTRAITS: PortraitCatalogEntry[] = [
  // 36 Female Luchadoras & International (wl_00..35)
  ...Array.from({ length: 36 }, (_, i): PortraitCatalogEntry => {
    const masked = !WL_UNMASKED.has(i);
    const regions: CountryCode[] =
      i === 15
        ? ['US', 'MX']
        : i === 27
        ? ['MX', 'JP']
        : masked
        ? ['MX', 'US']
        : WL_LATIN_OR_US.has(i)
        ? ['MX', 'US']
        : ['US', 'UK', 'CA'];
    const bioTrait =
      i === 0
        ? 'destaca por su porte atlético y trenzas de combate'
        : i === 4
        ? 'luce cabellera plateada con destellos violetas'
        : i === 20
        ? 'impone actitud rebelde con su estilo punk bicolor'
        : WL_MASKED_PERSONAS[i]?.bioTrait;

    return {
      id: `wl_${pad2(i)}`,
      label: masked ? `Luchadora Enmascarada ${pad2(i)}` : `Luchadora Internacional ${pad2(i)}`,
      url: `/src/assets/images/roster_portraits/wl_${pad2(i)}.webp`,
      gender: 'F',
      masked,
      styles: masked ? ['Aéreo', 'Técnico'] : ['Aéreo', 'Técnico', 'Showman', 'Brawler'],
      regions,
      allowMirror: true,
      bioTrait,
      persona: WL_MASKED_PERSONAS[i],
    };
  }),
  // 36 Female Joshi Japanese, UK, CA & US Heels/Technicians (wj_00..35)
  ...Array.from({ length: 36 }, (_, i): PortraitCatalogEntry => {
    const isJp = WJ_JP.has(i);
    const isUkFlag = WJ_UK_FLAG.has(i);
    const masked = i === 6;
    const styles: WrestlingStyle[] = WJ_SHOWMAN.has(i)
      ? ['Showman', 'Técnico']
      : WJ_BRAWLER.has(i)
      ? ['Brawler', 'Powerhouse', 'Técnico']
      : ['Técnico', 'Brawler', 'Aéreo'];
    const regions: CountryCode[] = isJp
      ? ['JP']
      : isUkFlag
      ? ['UK']
      : ['US', 'UK', 'CA'];

    const persona: PortraitPersonaTheme | undefined = masked
      ? {
          names: ['Kaguya Oscura', 'Sombra Kabuki'],
          aliases: ['Emperatriz de Tokio', 'Flor Oscura'],
          finishers: ['Niebla Kabuki', 'Patada Lunar'],
          bioTrait: 'intimida en el puroresu con su máscara negra y dorada estilo kabuki',
        }
      : undefined;

    const bioTrait = isUkFlag
      ? 'luce con orgullo los colores de la bandera británica'
      : persona?.bioTrait ?? (WJ_SHOWMAN.has(i) ? 'porta gafas oscuras y presencia televisiva' : undefined);

    return {
      id: `wj_${pad2(i)}`,
      label: isJp ? `Guerrera Joshi ${pad2(i)}` : `Estrella Femenil ${pad2(i)}`,
      url: `/src/assets/images/roster_portraits/wj_${pad2(i)}.webp`,
      gender: 'F',
      masked,
      styles,
      regions,
      allowMirror: !isUkFlag,
      bioTrait,
      persona,
    };
  }),
  // 36 Male Masked Luchadores & Cruiserweights (ml_00..35)
  ...Array.from({ length: 36 }, (_, i): PortraitCatalogEntry => {
    const isJp = ML_JP.has(i);
    return {
      id: `ml_${pad2(i)}`,
      label: `Enmascarado Aéreo ${pad2(i)}`,
      url: `/src/assets/images/roster_portraits/ml_${pad2(i)}.webp`,
      gender: 'M',
      masked: true,
      styles: i % 3 === 0 ? ['Aéreo', 'Powerhouse', 'Técnico'] : ['Aéreo', 'Técnico'],
      regions: isJp ? ['JP'] : ['MX', 'US'],
      allowMirror: true,
      bioTrait: ML_PERSONAS[i]?.bioTrait,
      persona: ML_PERSONAS[i],
    };
  }),
  // 36 Male Powerhouses & Brawlers (mp_00..35)
  ...Array.from({ length: 36 }, (_, i): PortraitCatalogEntry => {
    const isJp = MP_JP.has(i);
    const isMx = MP_MX.has(i);
    return {
      id: `mp_${pad2(i)}`,
      label: `Coloso Brawler ${pad2(i)}`,
      url: `/src/assets/images/roster_portraits/mp_${pad2(i)}.webp`,
      gender: 'M',
      masked: false,
      styles: ['Powerhouse', 'Brawler'],
      regions: isJp ? ['JP'] : isMx ? ['MX', 'US'] : ['US', 'UK', 'CA'],
      allowMirror: true,
      bioTrait: isJp
        ? 'impone fuerza marcial y físico imponente de escuela japonesa'
        : i % 6 === 0
        ? 'luce chaqueta de cuero con picos y cicatrices de guerra'
        : undefined,
    };
  }),
  // 36 Male Technical, Japanese Puroresu & Latino Flyers (mt_00..35)
  ...Array.from({ length: 36 }, (_, i): PortraitCatalogEntry => {
    const isJp = MT_JP.has(i);
    const isMx = MT_MX.has(i);
    return {
      id: `mt_${pad2(i)}`,
      label: isJp
        ? `Puroresu Técnico ${pad2(i)}`
        : isMx
        ? `Volador Atlético ${pad2(i)}`
        : `Maestro Técnico ${pad2(i)}`,
      url: `/src/assets/images/roster_portraits/mt_${pad2(i)}.webp`,
      gender: 'M',
      masked: false,
      styles: isMx ? ['Aéreo', 'Técnico'] : ['Técnico', 'Brawler', 'Aéreo'],
      regions: isJp ? ['JP'] : isMx ? ['MX', 'US'] : ['UK', 'CA', 'US'],
      allowMirror: true,
      bioTrait: isJp
        ? 'viste chaqueta de entrenamiento del dojo nipón'
        : undefined,
    };
  }),
  // 36 Male Showmen, Suits & Grizzled Veterans (ms_00..35)
  ...Array.from({ length: 36 }, (_, i): PortraitCatalogEntry => {
    const isVeteran = MS_VETERAN.has(i);
    const isShowman = MS_SHOWMAN.has(i);
    const isJp = MS_JP.has(i);
    const isMx = MS_MX.has(i);
    return {
      id: `ms_${pad2(i)}`,
      label: isVeteran ? `Veterano Estratega ${pad2(i)}` : `Showman Estelar ${pad2(i)}`,
      url: `/src/assets/images/roster_portraits/ms_${pad2(i)}.webp`,
      gender: 'M',
      masked: false,
      veteran: isVeteran,
      styles: isShowman ? ['Showman', 'Técnico'] : ['Showman', 'Técnico', 'Brawler'],
      regions: isJp ? ['JP'] : isMx ? ['MX', 'US'] : ['US', 'UK', 'CA'],
      allowMirror: true,
      bioTrait: isJp
        ? 'impone autoridad como maestro veterano del puroresu japonés'
        : isShowman
        ? 'destaca por su atuendo extravagante de gala y carisma estelar'
        : undefined,
    };
  }),
];

PORTRAIT_LIBRARY.push(
  ...GENERATED_216_PORTRAITS,
  {
    id: 'legend_reina_mx',
    label: 'Leyenda Enmascarada Plata y Oro',
    url: '/src/assets/images/legend_reina_mx_1797463409606.webp',
    gender: 'F',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    veteran: true,
    allowMirror: true,
    reservedForIds: ['leg_5'],
  },
  {
    id: 'legend_kaori_jp',
    label: 'Leyenda Joshi Puroresu',
    url: '/src/assets/images/legend_kaori_jp_1797463409685.webp',
    gender: 'F',
    styles: ['Técnico', 'Brawler'],
    regions: ['JP'],
    veteran: true,
    allowMirror: true,
    reservedForIds: ['leg_6'],
  },
  {
    id: 'legend_gordy_ca',
    label: 'Leyenda Powerhouse de Canadá',
    url: '/src/assets/images/legend_gordy_ca_1797463409021.webp',
    gender: 'M',
    styles: ['Powerhouse', 'Brawler'],
    regions: ['CA', 'US'],
    veteran: true,
    allowMirror: false,
  },
  {
    id: 'legend_roldan_us',
    label: 'Ícono Showman Veterano',
    url: '/src/assets/images/legend_roldan_us_1797463410268.webp',
    gender: 'M',
    styles: ['Showman', 'Técnico'],
    regions: ['US', 'MX'],
    veteran: true,
    allowMirror: true,
    reservedForIds: ['leg_8'],
  },
  {
    id: 'extra_relampago_mx',
    label: 'Volador Relámpago Cobalto',
    url: '/src/assets/images/extra_relampago_mx_1797463408992.webp',
    gender: 'M',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'extra_freya_uk',
    label: 'Técnica Británica Esmeralda',
    url: '/src/assets/images/extra_freya_uk_1797463411757.webp',
    gender: 'F',
    styles: ['Técnico', 'Brawler'],
    regions: ['UK'],
    allowMirror: false,
  },
  {
    id: 'extra_kenzo_jp',
    label: 'Golpeador Strong Style Japón',
    url: '/src/assets/images/extra_kenzo_jp_1797463423667.webp',
    gender: 'M',
    styles: ['Brawler', 'Técnico'],
    regions: ['JP'],
    allowMirror: true,
  },
  {
    id: 'extra_maya_mx',
    label: 'Voladora Turquesa y Coral',
    url: '/src/assets/images/extra_maya_mx_1797463422995.webp',
    gender: 'F',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX', 'US'],
    allowMirror: true,
  },
  {
    id: 'extra_connor_ca',
    label: 'Matón Barbudo de Cuero',
    url: '/src/assets/images/extra_connor_ca_1797463425991.webp',
    gender: 'M',
    styles: ['Brawler', 'Powerhouse'],
    regions: ['CA', 'UK', 'US'],
    allowMirror: true,
  },
  {
    id: 'extra_haruka_jp',
    label: 'Aérea Futurista Tokio',
    url: '/src/assets/images/extra_haruka_jp_1797463425130.webp',
    gender: 'F',
    styles: ['Aéreo', 'Técnico'],
    regions: ['JP'],
    allowMirror: true,
  },
  {
    id: 'extra_donovan_us',
    label: 'Showman Traje Blanco y Oro',
    url: '/src/assets/images/extra_donovan_us_1797463426424.webp',
    gender: 'M',
    styles: ['Showman', 'Técnico'],
    regions: ['US', 'CA'],
    allowMirror: true,
  },
  {
    id: 'extra_natalia_us',
    label: 'Powerhouse Carmesí Remaches',
    url: '/src/assets/images/extra_natalia_us_1797463429044.webp',
    gender: 'F',
    styles: ['Powerhouse', 'Brawler'],
    regions: ['US', 'CA'],
    allowMirror: true,
  },
  {
    id: 'ms_36',
    label: 'Showman Estelar 36',
    url: '/src/assets/images/roster_portraits/ms_36.webp',
    gender: 'M',
    masked: false,
    styles: ['Showman', 'Técnico'],
    regions: ['US', 'CA', 'UK'],
    allowMirror: true,
  },
  {
    id: 'headshot_leg_3',
    label: 'Jack "El Titán" Vance (Estudio)',
    url: '/src/assets/images/portraits/headshot_leg_3.webp',
    gender: 'M',
    masked: false,
    styles: ['Showman', 'Powerhouse'],
    regions: ['US'],
    veteran: true,
    allowMirror: false,
    reservedForIds: ['leg_3'],
  },
  {
    id: 'headshot_leg_4',
    label: 'Sir Reginald Black (Estudio)',
    url: '/src/assets/images/portraits/headshot_leg_4.webp',
    gender: 'M',
    masked: false,
    styles: ['Técnico'],
    regions: ['UK'],
    veteran: true,
    allowMirror: false,
    reservedForIds: ['leg_4'],
  },
  {
    id: 'headshot_leg_7',
    label: 'Gordy Tremblay (Estudio)',
    url: '/src/assets/images/portraits/headshot_leg_7.webp',
    gender: 'M',
    masked: false,
    styles: ['Powerhouse', 'Brawler'],
    regions: ['CA'],
    veteran: true,
    allowMirror: false,
    reservedForIds: ['leg_7'],
  },
  {
    id: 'headshot_us_apex_r_1',
    label: 'Trent Hayes (Estudio)',
    url: '/src/assets/images/portraits/headshot_us_apex_r_1.webp',
    gender: 'M',
    masked: false,
    styles: ['Showman', 'Técnico'],
    regions: ['US'],
    allowMirror: false,
    reservedForIds: ['us_apex_r_1'],
  },
  {
    id: 'headshot_w_3',
    label: 'Adrián Halcón (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_3.webp',
    gender: 'M',
    masked: false,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX'],
    allowMirror: false,
    reservedForIds: ['w_3'],
  },
  {
    id: 'headshot_w_4',
    label: 'Valeria Tormenta (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_4.webp',
    gender: 'F',
    masked: false,
    styles: ['Brawler', 'Powerhouse'],
    regions: ['US'],
    allowMirror: false,
    reservedForIds: ['w_4'],
  },
  {
    id: 'headshot_w_5',
    label: 'Kaito Takahashi (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_5.webp',
    gender: 'M',
    masked: false,
    styles: ['Técnico'],
    regions: ['JP'],
    allowMirror: false,
    reservedForIds: ['w_5'],
  },
  {
    id: 'headshot_w_6',
    label: 'Sebastián Luxe (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_6.webp',
    gender: 'M',
    masked: false,
    styles: ['Showman'],
    regions: ['US'],
    allowMirror: false,
    reservedForIds: ['w_6'],
  },
  {
    id: 'headshot_w_7',
    label: 'Estrella Jade (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_7.webp',
    gender: 'F',
    masked: true,
    styles: ['Aéreo'],
    regions: ['MX'],
    allowMirror: false,
    reservedForIds: ['w_7'],
  },
  {
    id: 'headshot_w_8',
    label: 'Bruno Coloso (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_8.webp',
    gender: 'M',
    masked: false,
    styles: ['Powerhouse', 'Brawler'],
    regions: ['UK'],
    allowMirror: false,
    reservedForIds: ['w_8'],
  },
  {
    id: 'headshot_w_9',
    label: 'Mateo Navarro (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_9.webp',
    gender: 'M',
    masked: false,
    styles: ['Técnico'],
    regions: ['UK'],
    allowMirror: false,
    reservedForIds: ['w_9'],
  },
  {
    id: 'headshot_w_10',
    label: 'Damián Sombra (Estudio)',
    url: '/src/assets/images/portraits/headshot_w_10.webp',
    gender: 'M',
    masked: false,
    styles: ['Brawler', 'Aéreo'],
    regions: ['MX'],
    allowMirror: false,
    reservedForIds: ['w_10'],
  },
  {
    id: 'headshot_ca_maple_r_1',
    label: 'Owen MacLeod (Estudio)',
    url: '/src/assets/images/portraits/headshot_ca_maple_r_1.webp',
    gender: 'M',
    masked: false,
    styles: ['Aéreo', 'Powerhouse', 'Brawler'],
    regions: ['CA'],
    allowMirror: false,
    reservedForIds: ['ca_maple_r_1'],
  },
  {
    id: 'headshot_ca_maple_r_3',
    label: 'Tristan Côté (Estudio)',
    url: '/src/assets/images/portraits/headshot_ca_maple_r_3.webp',
    gender: 'M',
    masked: false,
    styles: ['Aéreo', 'Técnico'],
    regions: ['CA'],
    allowMirror: false,
    reservedForIds: ['ca_maple_r_3'],
  },
  {
    id: 'headshot_uk_britannia_r_1',
    label: 'Liam Crawford (Estudio)',
    url: '/src/assets/images/portraits/headshot_uk_britannia_r_1.webp',
    gender: 'M',
    masked: false,
    styles: ['Showman', 'Técnico'],
    regions: ['UK'],
    allowMirror: false,
    reservedForIds: ['uk_britannia_r_1'],
  },
  {
    id: 'headshot_mx_vertigo_r_1',
    label: 'Saúl Armenta (Estudio Enmascarado)',
    url: '/src/assets/images/portraits/headshot_mx_vertigo_r_1.webp',
    gender: 'M',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX'],
    allowMirror: false,
    reservedForIds: ['mx_vertigo_r_1'],
  },
  {
    id: 'headshot_cal_3',
    label: 'Alma Dorada (Estudio Enmascarada)',
    url: '/src/assets/images/portraits/headshot_cal_3.webp',
    gender: 'F',
    masked: true,
    styles: ['Aéreo', 'Técnico'],
    regions: ['MX'],
    allowMirror: false,
    reservedForIds: ['cal_3'],
  },
  {
    id: 'headshot_us_apex_r_15',
    label: 'Dominic McAllister (Estudio)',
    url: '/src/assets/images/portraits/headshot_us_apex_r_15.webp',
    gender: 'M',
    masked: false,
    styles: ['Showman', 'Técnico'],
    regions: ['UK'],
    allowMirror: false,
    reservedForIds: ['us_apex_r_15'],
  }
);

const PORTRAIT_BY_URL = new Map<string, PortraitCatalogEntry>(
  PORTRAIT_LIBRARY.map((entry) => [entry.url, entry])
);

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function getPortraitEntry(url?: string): PortraitCatalogEntry | undefined {
  if (!url) return undefined;
  const canonical = CANONICAL_PORTRAIT_TO_CHARACTER.get(url);
  if (canonical) {
    return {
      id: canonical.id,
      label: canonical.name,
      url: canonical.portraitUrl,
      gender: canonical.gender,
      masked: canonical.masked,
      styles: [canonical.style],
      regions: [canonical.nationality],
      allowMirror: false,
      reservedForIds: [canonical.id],
    };
  }
  return PORTRAIT_BY_URL.get(url);
}

/**
 * Selects the best-fitting photorealistic portrait for a wrestler, ensuring:
 * 1) Strict gender match (F -> F portraits, M -> M portraits).
 * 2) Strict global uniqueness across all rosters/groups before any reuse.
 * 3) Strict regional/ethnicity coherence (Japanese wrestlers strictly receive Japanese/Asian portraits;
 *    UK-flagged gear stays on UK talent; Mexican luchadores match masked/Hispanic portraits).
 */
export function pickBestPortraitForWrestler(
  wrestler: Pick<Wrestler, 'id' | 'gender' | 'style' | 'nationality' | 'age'> & {
    avatar?: { maskType?: string };
  },
  usedPortraits: Set<string>,
  globalCounts?: Map<string, number>,
  options?: { strictUnused?: boolean; strictRegion?: boolean }
): string {
  const targetGender: Gender = wrestler.gender === 'F' ? 'F' : 'M';
  let candidates = PORTRAIT_LIBRARY.filter((p) => p.gender === targetGender);
  if (candidates.length === 0) candidates = PORTRAIT_LIBRARY;
  if (options?.strictUnused) {
    candidates = candidates.filter((p) => !usedPortraits.has(p.url));
  }
  candidates = candidates.filter(
    (p) => !p.reservedForIds?.length || p.reservedForIds.includes(wrestler.id)
  );
  if (options?.strictRegion) {
    candidates = candidates.filter((p) => p.regions.includes(wrestler.nationality));
  }
  if (candidates.length === 0) {
    return '';
  }

  const wantsMask = Boolean(wrestler.avatar?.maskType && wrestler.avatar.maskType !== 'none');
  const age = wrestler.age ?? 28;
  const isVeteran = age >= 39;

  // Hard age-stage guard: do not hand retired 55-60yo veteran portraits to young active talent
  // when non-veteran candidates are available.
  if (!isVeteran) {
    const nonVetUnused = candidates.filter((p) => !p.veteran && !usedPortraits.has(p.url));
    if (nonVetUnused.length > 0) {
      candidates = nonVetUnused;
    } else {
      const nonVetAny = candidates.filter((p) => !p.veteran);
      if (nonVetAny.length > 0) {
        candidates = nonVetAny;
      }
    }
  }

  const seedHash = hashSeed(wrestler.id || 'w');

  let bestUrl = candidates[0].url;
  let bestScore = -Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const p = candidates[i];
    let score = 0;

    if (!usedPortraits.has(p.url)) score += 100000;
    if (p.reservedForIds?.includes(wrestler.id)) score += 50000;
    const globalUse = globalCounts?.get(p.url) ?? 0;
    score -= globalUse * 250;

    // Strong ethnicity/region lock so Japanese wrestlers match Asian portraits & Union Jack stays UK
    const regionIdx = p.regions.indexOf(wrestler.nationality);
    if (regionIdx === 0) {
      score += wrestler.nationality === 'JP' ? 800 : 220;
    } else if (regionIdx > 0) {
      score += wrestler.nationality === 'JP' ? 550 : 140;
    } else {
      if (wrestler.nationality === 'JP') score -= 1200;
      else if (p.regions.length === 1) score -= 500;
      else score -= 180;
    }

    // Prefer more region-specific portraits so broad multi-region portraits remain available as wildcards
    score += (5 - Math.min(5, p.regions.length)) * 22;

    // Encourage scarce-region preservation: US wrestlers prefer MX/US or US-primary over UK-exclusive-feeling sets
    if (wrestler.nationality === 'US' && p.regions.includes('UK') && !p.regions.includes('MX')) {
      score -= 15;
    }

    if (wantsMask && p.masked) score += 95;
    else if (!wantsMask && p.masked) score -= 90;
    else if (wantsMask && !p.masked) score -= 70;

    if (p.styles.includes(wrestler.style)) score += 20;
    if (Boolean(p.veteran) === isVeteran) score += 18;
    else if (p.veteran && !isVeteran) score -= 600;

    // Deterministic tie-breaker per wrestler ID
    score += ((seedHash + i * 37) % 19) * 0.1;

    if (score > bestScore) {
      bestScore = score;
      bestUrl = p.url;
    }
  }

  return bestUrl;
}

/**
 * Computes subtle deterministic studio lighting / framing variants so every wrestler's
 * card feels distinct across the 11-league universe while never reversing text.
 */
export function getPortraitStudioVariant(
  wrestler: Pick<Wrestler, 'id' | 'portraitUrl' | 'accentColor'>
): {
  mirror: boolean;
  filterCss: string;
} {
  const entry = getPortraitEntry(wrestler.portraitUrl);
  const h = hashSeed(`${wrestler.id}_${wrestler.portraitUrl}`);
  const mirror = Boolean(entry?.allowMirror) && h % 2 === 1;
  const contrastChoices = [
    'contrast(1.03) saturate(1.02)',
    'contrast(1.06) brightness(0.98) saturate(1.06)',
    'contrast(1.02) saturate(0.94)',
    'contrast(1.05) sepia(0.08) saturate(1.05)',
  ];
  return {
    mirror,
    filterCss: contrastChoices[h % contrastChoices.length],
  };
}
