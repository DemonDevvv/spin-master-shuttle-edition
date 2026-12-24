import { ModifierId, WorldId } from './types';

export type StoryCharacterId =
  | 'lyra'
  | 'kael'
  | 'oracle'
  | 'chaos_lord'
  | 'abyss_echo'
  | 'omega'
  | 'everest_titan'
  | 'aurora_spirit';

export interface StoryDialogueLine {
  speaker: StoryCharacterId;
  text: string;
}

export interface StoryChapterDef {
  id: number; // 1..60
  act: number; // 1..12
  indexInAct: number; // 1..5
  world: WorldId;
  title: string;
  subtitle: string;
  killsTarget: number;
  isBoss: boolean;
  bossKind?: number;
  modifier: ModifierId;
  rewardCoins: number;
  rewardCrystals: number;
  rewardEssence: number;
  intro: StoryDialogueLine[];
  outro: StoryDialogueLine[];
}

export interface StoryMilestoneDef {
  chapters: number;
  label: string;
  coins: number;
  crystals: number;
  essence: number;
}

export interface StoryCharacterMeta {
  name: string;
  role: string;
  color: string;
  crest: string;
}

export const STORY_CHARACTERS: Record<StoryCharacterId, StoryCharacterMeta> = {
  lyra: { name: 'Cmdt. Lyra', role: 'Piloto Shuttle', color: '#38bdf8', crest: 'LY' },
  kael: { name: 'Ing. Kael', role: 'Armero Orbital', color: '#fbbf24', crest: 'KL' },
  oracle: { name: 'IA Oráculo', role: 'Núcleo Táctico', color: '#34d399', crest: 'OR' },
  chaos_lord: { name: 'Soberano Caos', role: 'Heraldo', color: '#f472b6', crest: 'SC' },
  abyss_echo: { name: 'Eco del Abismo', role: 'Voz Antigua', color: '#a78bfa', crest: 'EA' },
  omega: { name: 'Arquitecto Ω', role: 'Entidad Final', color: '#f43f5e', crest: 'Ω' },
  everest_titan: { name: 'Titán del Everest', role: 'Guardián Glacial', color: '#7dd3fc', crest: 'EV' },
  aurora_spirit: { name: 'Espíritu Aurora', role: 'Voz Boreal', color: '#2dd4bf', crest: 'AU' },
};

export interface StoryActDef {
  act: number;
  world: WorldId;
  title: string;
  desc: string;
  color: string;
}

export const STORY_ACTS: StoryActDef[] = [
  { act: 1, world: 'cryo', title: 'Acto I · Despertar Helado', desc: 'La defensa orbital se reactiva en Bahía Criogénica.', color: '#38bdf8' },
  { act: 2, world: 'magma', title: 'Acto II · Forja de Ceniza', desc: 'Los núcleos térmicos arden bajo asedio volcánico.', color: '#fb923c' },
  { act: 3, world: 'volt', title: 'Acto III · Tormenta Nexo', desc: 'Bobinas salvajes perturban la sincronía Shuttle.', color: '#facc15' },
  { act: 4, world: 'eclipse', title: 'Acto IV · Eclipse Fracturado', desc: 'Sombras astrales distorsionan el tiempo.', color: '#c084fc' },
  { act: 5, world: 'aether', title: 'Acto V · Santuario del Etéreo', desc: 'Reliquias vivas despiertan drones antiguos.', color: '#2dd4bf' },
  { act: 6, world: 'abyss', title: 'Acto VI · Fosa del Abismo', desc: 'Asalto al núcleo caótico del Arquitecto Ω.', color: '#f43f5e' },
  { act: 7, world: 'chrono_city', title: 'Acto VII · Metrópolis Cronos', desc: 'Paradojas temporales en la ciudadela reloj.', color: '#22d3ee' },
  { act: 8, world: 'omega_rift', title: 'Acto VIII · Grieta del Infinito', desc: 'Batalla final más allá del tiempo y el espacio.', color: '#fbbf24' },
  { act: 9, world: 'cryo', title: 'Acto IX · Cumbre Everest', desc: 'La cima helada despierta bajo ventiscas ancestrales.', color: '#7dd3fc' },
  { act: 10, world: 'celestial_forge', title: 'Acto X · Forja Celestial', desc: 'Las estrellas forjan las armas definitivas de V7.', color: '#fde047' },
  { act: 11, world: 'singularity_core', title: 'Acto XI · Núcleo de Singularidad', desc: 'La gravedad colapsa ante los Guardianes del Quásar.', color: '#e879f9' },
  { act: 12, world: 'omega_rift', title: 'Acto XII · Trono del Cénit Infinito', desc: 'El ascenso supremo al Dios Everest Ω V7.', color: '#a855f7' },
];

export const STORY_MILESTONES: StoryMilestoneDef[] = [
  { chapters: 5, label: 'Acto I completado', coins: 115, crystals: 4, essence: 3 },
  { chapters: 10, label: 'Acto II completado', coins: 200, crystals: 6, essence: 5 },
  { chapters: 15, label: 'Acto III completado', coins: 310, crystals: 8, essence: 8 },
  { chapters: 20, label: 'Acto IV completado', coins: 440, crystals: 12, essence: 12 },
  { chapters: 25, label: 'Acto V completado', coins: 615, crystals: 16, essence: 16 },
  { chapters: 30, label: 'Acto VI completado', coins: 880, crystals: 22, essence: 22 },
  { chapters: 35, label: 'Acto VII completado', coins: 1145, crystals: 28, essence: 28 },
  { chapters: 40, label: 'Saga Infinita completada', coins: 1760, crystals: 45, essence: 45 },
  { chapters: 45, label: 'Cumbre Everest conquistada', coins: 2300, crystals: 55, essence: 55 },
  { chapters: 50, label: 'Forja Celestial dominada', coins: 2950, crystals: 70, essence: 70 },
  { chapters: 55, label: 'Singularidad superada', coins: 3700, crystals: 85, essence: 85 },
  { chapters: 60, label: 'Leyenda Everest V7', coins: 5200, crystals: 120, essence: 120 },
];

const CHAPTER_TEMPLATES: Array<{
  title: string;
  subtitle: string;
  modifier: ModifierId;
  intro: StoryDialogueLine[];
  outro: StoryDialogueLine[];
}> = [
  // ACT 1: Cryo
  {
    title: 'Señal en el Hielo',
    subtitle: 'Primera incursión hostil',
    modifier: 'none',
    intro: [
      { speaker: 'oracle', text: 'Alerta: anomalías geométricas rodean el Núcleo Glaciar.' },
      { speaker: 'lyra', text: 'Anillos listos. Limpiaremos el perímetro.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Buen corte, Lyra. Hay rastros de energía volcánica cerca.' },
    ],
  },
  {
    title: 'Corriente Ártica',
    subtitle: 'Enjambre veloz',
    modifier: 'blitz',
    intro: [
      { speaker: 'oracle', text: 'Velocistas detectados. Usa Dash y Hielo para frenarlos.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Ni uno tocó la estación. Sigamos.' },
    ],
  },
  {
    title: 'Eco de Escarcha',
    subtitle: 'Interferencia magnética',
    modifier: 'magnetic_field',
    intro: [
      { speaker: 'kael', text: 'Los sensores bailan; activa una sinergia de anillos si puedes.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Señal estabilizada. El jefe del sector se aproxima.' },
    ],
  },
  {
    title: 'Niebla Blanca',
    subtitle: 'Visibilidad baja',
    modifier: 'tactical_fog',
    intro: [
      { speaker: 'lyra', text: 'Visión reducida. Mantendré los anillos pegados al radar.' },
    ],
    outro: [
      { speaker: 'kael', text: 'El Gólem Criogénico acaba de despertar al final del corredor.' },
    ],
  },
  {
    title: 'Trono del Gólem',
    subtitle: 'Jefe de Acto I',
    modifier: 'none',
    intro: [
      { speaker: 'chaos_lord', text: 'Tu pequeño cristal no sobrevivirá a la grieta.' },
      { speaker: 'lyra', text: '¡Sobrecarga Shuttle lista! Derribemos al Gólem.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Acto I asegurado. Ruta abierta hacia la Forja Volcánica.' },
    ],
  },
  // ACT 2: Magma
  {
    title: 'Ceniza Viva',
    subtitle: 'Primer calor extremo',
    modifier: 'overheat',
    intro: [
      { speaker: 'kael', text: 'Aquí los enemigos estallan al caer. ¡Aléjate a tiempo!' },
    ],
    outro: [
      { speaker: 'lyra', text: 'El blindaje aguantó. Qué calor.' },
    ],
  },
  {
    title: 'Lluvia de Oro',
    subtitle: 'Convoy minero caído',
    modifier: 'coin_rain',
    intro: [
      { speaker: 'oracle', text: 'Cargamento dorado en caída. Aprovecha para reforzar tus spins.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Esas monedas nos darán ventaja contra los Acorazados.' },
    ],
  },
  {
    title: 'Muro de Escoria',
    subtitle: 'Oleada frenética',
    modifier: 'frenzy',
    intro: [
      { speaker: 'lyra', text: 'Vienen más rápido que nunca. ¡Acelera el giro!' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Detecto una firma gigante en la caldera.' },
    ],
  },
  {
    title: 'Falla de Plasma',
    subtitle: 'Élite en ascenso',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'kael', text: 'Los élites sueltan Esencia. ¡No dejes escapar ni uno!' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Esencia capturada. Prepárate para el Titán.' },
    ],
  },
  {
    title: 'Corazón del Titán',
    subtitle: 'Jefe de Acto II',
    modifier: 'overheat',
    intro: [
      { speaker: 'chaos_lord', text: 'Arde entre la escoria, piloto.' },
      { speaker: 'kael', text: 'Sierra y Fuego romperán su armadura rápido.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Acto II completado. Nexo Voltaico localizado.' },
    ],
  },
  // ACT 3: Volt
  {
    title: 'Pulso Inicial',
    subtitle: 'Carga acelerada',
    modifier: 'cosmic_pulse',
    intro: [
      { speaker: 'oracle', text: 'La energía eléctrica carga Shuttle +50% más rápido.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Me encanta este ritmo. ¡Más chispas!' },
    ],
  },
  {
    title: 'Bobina Desbocada',
    subtitle: 'Gravedad invertida',
    modifier: 'reverse_gravity',
    intro: [
      { speaker: 'kael', text: 'Cuidado con la trayectoria espiral. Usa Pulso para limpiar.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Vectores recalibrados con éxito.' },
    ],
  },
  {
    title: 'Chispa en Cadena',
    subtitle: 'Asalto relámpago',
    modifier: 'blitz',
    intro: [
      { speaker: 'lyra', text: 'Eléctrica + Hielo o Vórtice harán maravillas aquí.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Esa descarga iluminó todo el cuadrante.' },
    ],
  },
  {
    title: 'Horizonte Estático',
    subtitle: 'Frenesí voltaico',
    modifier: 'frenzy',
    intro: [
      { speaker: 'oracle', text: 'El Arconte desciende con escolta élite.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Es nuestro turno de cortar el voltaje.' },
    ],
  },
  {
    title: 'Torre del Arconte',
    subtitle: 'Jefe de Acto III',
    modifier: 'cosmic_pulse',
    intro: [
      { speaker: 'abyss_echo', text: 'La luz eléctrica solo atrasa el eclipse.' },
      { speaker: 'lyra', text: '¡Mantengan los drones firmes!' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Acto III superado. Eclipse Astral al frente.' },
    ],
  },
  // ACT 4: Eclipse
  {
    title: 'Sombra Astral',
    subtitle: 'Penumbra total',
    modifier: 'total_eclipse',
    intro: [
      { speaker: 'abyss_echo', text: 'Aquí los cristales cantan en la oscuridad.' },
    ],
    outro: [
      { speaker: 'kael', text: '¡Doble tasa de cristales! Sigue así.' },
    ],
  },
  {
    title: 'Espejismo Temporal',
    subtitle: 'Niebla espectral',
    modifier: 'tactical_fog',
    intro: [
      { speaker: 'oracle', text: 'Espectros y teleportadores en fase. Usa área.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Incluso en sombra, no pueden esquivar tres anillos.' },
    ],
  },
  {
    title: 'Fisura del Vacío',
    subtitle: 'Élite del eclipse',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'kael', text: 'Los spins Cristal, Plasma y Vacío brillan contra estos escudos.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Anillo dimensional abierto hacia el Oráculo oscuro.' },
    ],
  },
  {
    title: 'Reloj Quebrado',
    subtitle: 'Gravedad anómala',
    modifier: 'reverse_gravity',
    intro: [
      { speaker: 'lyra', text: 'El tiempo se curva… pero el núcleo Crono lo domina.' },
    ],
    outro: [
      { speaker: 'abyss_echo', text: 'Has llegado demasiado lejos, Shuttle.' },
    ],
  },
  {
    title: 'Velo del Oráculo',
    subtitle: 'Jefe de Acto IV',
    modifier: 'total_eclipse',
    intro: [
      { speaker: 'omega', text: 'Interesante pieza. Aún te falta comprender el diseño.' },
      { speaker: 'oracle', text: '¡Detecto la firma del Arquitecto Ω detrás del Eclipse!' },
    ],
    outro: [
      { speaker: 'lyra', text: '¡Iremos al Santuario Etéreo a por la verdad!' },
    ],
  },
  // ACT 5: Aether
  {
    title: 'Puerta de Jade',
    subtitle: 'Energía pura',
    modifier: 'cosmic_pulse',
    intro: [
      { speaker: 'kael', text: 'Aquí nacieron los Drones Compañeros y los anillos antiguos.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Sincronía al 120%. Todo responde a tu núcleo.' },
    ],
  },
  {
    title: 'Marea Prismática',
    subtitle: 'Lluvia de tesoros',
    modifier: 'coin_rain',
    intro: [
      { speaker: 'lyra', text: 'Equípate para el asalto final. No escatimes mejoras.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Forja de Sinergias calibrada al máximo.' },
    ],
  },
  {
    title: 'Danza Magnética',
    subtitle: 'Resonancia total',
    modifier: 'magnetic_field',
    intro: [
      { speaker: 'oracle', text: 'Combina Crono y Eclipse para controlar toda la arena.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Los protectores etéreos ceden el paso.' },
    ],
  },
  {
    title: 'Vanguardia del Caos',
    subtitle: 'Horda de élites',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'chaos_lord', text: 'No te dejaré cruzar al Abismo con vida.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Un paso más y enfrentaremos al Arquitecto.' },
    ],
  },
  {
    title: 'Guardián del Etéreo',
    subtitle: 'Jefe de Acto V',
    modifier: 'pure_chaos',
    intro: [
      { speaker: 'omega', text: 'Si vences al Heraldo, ven a reclamar tu destino.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Acto V completado. Se abre la Fosa del Abismo.' },
    ],
  },
  // ACT 6: Abyss (Final)
  {
    title: 'Umbral Carmesí',
    subtitle: 'Caos absoluto',
    modifier: 'pure_chaos',
    intro: [
      { speaker: 'lyra', text: 'Todo lo que construimos culmina aquí.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Aún queda energía para el golpe final.' },
    ],
  },
  {
    title: 'Fuego del Abismo',
    subtitle: 'Detonaciones en cadena',
    modifier: 'overheat',
    intro: [
      { speaker: 'oracle', text: 'Mantén escudo activo y aprovecha el rango Ω.' },
    ],
    outro: [
      { speaker: 'abyss_echo', text: 'El núcleo se inclina… por primera vez.' },
    ],
  },
  {
    title: 'Frenesí Final',
    subtitle: 'Velocidad máxima',
    modifier: 'frenzy',
    intro: [
      { speaker: 'lyra', text: '¡Nadie nos frena ahora!' },
    ],
    outro: [
      { speaker: 'kael', text: 'La cámara Omega está delante.' },
    ],
  },
  {
    title: 'Eco de los Reyes',
    subtitle: 'Doble vanguardia élite',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'chaos_lord', text: 'Has derrotado a mis legiones… ahora demuestra tu valía.' },
    ],
    outro: [
      { speaker: 'omega', text: 'Ven, Shuttle. Muéstrame tu giro definitivo.' },
    ],
  },
  {
    title: 'Arquitecto Omega',
    subtitle: 'Jefe Final · Saga Omega',
    modifier: 'pure_chaos',
    intro: [
      { speaker: 'omega', text: 'Yo dibujé las órbitas. Yo decidí tu límite.' },
      { speaker: 'lyra', text: '¡Entonces prepárate para ver cómo lo rompemos!' },
    ],
    outro: [
      { speaker: 'oracle', text: '¡Arquitecto Omega neutralizado! Pero una grieta temporal acaba de abrirse.' },
      { speaker: 'kael', text: 'Las coordenadas apuntan a Metrópolis Cronos. ¡La aventura continúa!' },
    ],
  },
  // ACT 7: Chronos City
  {
    title: 'Relojes Rotos',
    subtitle: 'Pulso temporal activo',
    modifier: 'cosmic_pulse',
    intro: [
      { speaker: 'oracle', text: 'Bienvenidos a Metrópolis Cronos. El tiempo aquí acelera los núcleos.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Nuestras habilidades cargan mucho más rápido aquí.' },
    ],
  },
  {
    title: 'Avenida Cuántica',
    subtitle: 'Gemelos y teletransporte',
    modifier: 'blitz',
    intro: [
      { speaker: 'kael', text: 'Gemelos cuánticos al frente. ¡Cuidado con sus saltos!' },
    ],
    outro: [
      { speaker: 'lyra', text: '¡Cortados en mil pedazos!' },
    ],
  },
  {
    title: 'Torre del Péndulo',
    subtitle: 'Gravedad invertida',
    modifier: 'reverse_gravity',
    intro: [
      { speaker: 'abyss_echo', text: 'El tiempo no perdona a los intrusos.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Péndulo asegurado. Ruta hacia la Bóveda de Obsidiana lista.' },
    ],
  },
  {
    title: 'Guardia de Obsidiana',
    subtitle: 'Blindaje extremo',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'kael', text: 'Usa Disco Cuántico o Plasma para perforar sus corazas.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'El Coloso de Obsidiana ha despertado.' },
    ],
  },
  {
    title: 'Coloso de Obsidiana',
    subtitle: 'Jefe de Acto VII',
    modifier: 'total_eclipse',
    intro: [
      { speaker: 'omega', text: 'Ni siquiera los Titanes del Tiempo sobrevivieron a este guardián.' },
    ],
    outro: [
      { speaker: 'oracle', text: '¡Coloso vencido! El portal a la Grieta Infinita está abierto.' },
    ],
  },
  // ACT 8: Omega Rift
  {
    title: 'Umbral Infinito',
    subtitle: 'Lluvia de élites',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'lyra', text: 'Último sector. ¡Todo nuestro arsenal al máximo!' },
    ],
    outro: [
      { speaker: 'kael', text: 'Recoge las cartas tácticas y prepara las sinergias.' },
    ],
  },
  {
    title: 'Horizonte Carmesí',
    subtitle: 'Sobrecalentamiento extremo',
    modifier: 'overheat',
    intro: [
      { speaker: 'oracle', text: 'Energía carmesí saturada. Usa Drones y Escudo Bóveda.' },
    ],
    outro: [
      { speaker: 'lyra', text: '¡Nada podrá detener la estrella Shuttle!' },
    ],
  },
  {
    title: 'Salón de las Estrellas',
    subtitle: 'Tormenta magnética',
    modifier: 'magnetic_field',
    intro: [
      { speaker: 'chaos_lord', text: 'Incluso yo respeto haber llegado tan lejos, Shuttle.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Solo dos guardianes nos separan del Dios del Vacío.' },
    ],
  },
  {
    title: 'Espectro Infinito',
    subtitle: 'Subjefe Dimensional',
    modifier: 'cosmic_pulse',
    intro: [
      { speaker: 'abyss_echo', text: 'Enfrenta al eco de mil dimensiones.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Solo quedas tú, Dios del Vacío.' },
    ],
  },
  {
    title: 'Dios del Vacío Ω',
    subtitle: 'Jefe Supremo · Gran Final',
    modifier: 'pure_chaos',
    intro: [
      { speaker: 'omega', text: 'Soy el principio y el fin de toda órbita. ¡Desaparece!' },
      { speaker: 'lyra', text: '¡Con mis anillos, drones e historia detrás… NO VAMOS A CAER!' },
    ],
    outro: [
      { speaker: 'oracle', text: '¡VICTORIA ABSOLUTA! La Grieta Infinita brilla en paz eterna.' },
      { speaker: 'kael', text: '¡Espera! Un pico helado imposible acaba de emerger desde otra dimensión…' },
      { speaker: 'everest_titan', text: 'Solo quien alcance la Cumbre Everest conocerá el verdadero Cénit.' },
    ],
  },
  // ACT 9: Cumbre Everest (41..45)
  {
    title: 'Sendero de Escarcha',
    subtitle: 'Ascenso a 8,848 m',
    modifier: 'tactical_fog',
    intro: [
      { speaker: 'aurora_spirit', text: 'La nieve aquí corta el acero. Solo los núcleos puros sobreviven.' },
      { speaker: 'lyra', text: 'Activen las cuchillas Escarcha Everest. ¡Empezamos la escalada!' },
    ],
    outro: [
      { speaker: 'kael', text: 'Superamos el campamento base. La tormenta se intensifica arriba.' },
    ],
  },
  {
    title: 'Grieta del Glaciar',
    subtitle: 'Corrientes heladas',
    modifier: 'hyper_speed',
    intro: [
      { speaker: 'oracle', text: 'Alerta térmica: enjambres glaciales avanzan a hipervelocidad.' },
    ],
    outro: [
      { speaker: 'lyra', text: '¡El giro boreal los partió en cristales!' },
    ],
  },
  {
    title: 'Muro de Ventisca',
    subtitle: 'Vanguardia de hielo',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'everest_titan', text: 'Cada paso hacia mi trono exige sangre, hielo y sinergia.' },
    ],
    outro: [
      { speaker: 'aurora_spirit', text: 'Siento vuestra determinación. Seguid ascendiendo.' },
    ],
  },
  {
    title: 'Paso de las Auroras',
    subtitle: 'Tormenta polar',
    modifier: 'neon_storm',
    intro: [
      { speaker: 'kael', text: 'Los rayos polares alimentan el Medidor Caos. ¡Aprovechadlo!' },
    ],
    outro: [
      { speaker: 'oracle', text: 'El Titán del Everest aguarda en la cúspide.' },
    ],
  },
  {
    title: 'Titán del Everest',
    subtitle: 'Jefe de Acto IX',
    modifier: 'pure_chaos',
    intro: [
      { speaker: 'everest_titan', text: 'Soy la montaña eterna. ¡Congelaos bajo mi sombra!' },
      { speaker: 'lyra', text: '¡Con mis anillos y el Dron Everest, ni una cima nos detendrá!' },
    ],
    outro: [
      { speaker: 'everest_titan', text: 'Impresionante… el camino hacia la Forja Celestial ahora es vuestro.' },
    ],
  },
  // ACT 10: Forja Celestial (46..50)
  {
    title: 'Yunque de Estrellas',
    subtitle: 'Fuego cósmico',
    modifier: 'overheat',
    intro: [
      { speaker: 'aurora_spirit', text: 'En esta forja nacen las lanzas Valquiria y los martillos Titán.' },
    ],
    outro: [
      { speaker: 'kael', text: '¡Qué energía! Todo el arsenal brilla con luz estelar.' },
    ],
  },
  {
    title: 'Río de Oro Solar',
    subtitle: 'Riqueza infinita',
    modifier: 'ultra_greed',
    intro: [
      { speaker: 'oracle', text: 'Tasa de oro multiplicada por 2.4. Recolecta todo lo que puedas.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Con este botín podremos desbloquear los spins V7.' },
    ],
  },
  {
    title: 'Bastión Valquiria',
    subtitle: 'Doble amenaza',
    modifier: 'double_boss',
    intro: [
      { speaker: 'kael', text: 'Élites de refuerzo sin descanso. ¡Activa Soberano y Prisma Δ!' },
    ],
    outro: [
      { speaker: 'aurora_spirit', text: 'Habéis probado ser dignos del manto Valquiria.' },
    ],
  },
  {
    title: 'Crisol Boreal',
    subtitle: 'Pulso celestial',
    modifier: 'cosmic_pulse',
    intro: [
      { speaker: 'lyra', text: 'Sobrecarga Shuttle cargando al máximo. ¡Rompamos sus líneas!' },
    ],
    outro: [
      { speaker: 'oracle', text: 'La Guardiana Aurora desciende para la prueba final de la Forja.' },
    ],
  },
  {
    title: 'Guardiana Aurora',
    subtitle: 'Jefe de Acto X',
    modifier: 'neon_storm',
    intro: [
      { speaker: 'aurora_spirit', text: 'Solo si resistís mi danza de luces entraréis al Núcleo Singular.' },
      { speaker: 'lyra', text: '¡Entonces bailemos entre rayos y estrellas!' },
    ],
    outro: [
      { speaker: 'aurora_spirit', text: 'Magnífico. Mi luz ahora guía vuestro núcleo hacia la Singularidad.' },
    ],
  },
  // ACT 11: Núcleo de Singularidad (51..55)
  {
    title: 'Horizonte Púrpura',
    subtitle: 'Gravedad colapsada',
    modifier: 'reverse_gravity',
    intro: [
      { speaker: 'oracle', text: 'Advertencia: las trayectorias enemigas se curvan violentamente.' },
    ],
    outro: [
      { speaker: 'kael', text: 'Anillos compactos y cápsula precisa… ¡imparables!' },
    ],
  },
  {
    title: 'Cámara del Quásar',
    subtitle: 'Velocidad extrema',
    modifier: 'hyper_speed',
    intro: [
      { speaker: 'abyss_echo', text: 'Aquí el tiempo no avanza… solo gira hacia el abismo.' },
    ],
    outro: [
      { speaker: 'lyra', text: '¡Ni un quásar nos sigue el ritmo!' },
    ],
  },
  {
    title: 'Marea de Obsidiana',
    subtitle: 'Asedio de élites',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'chaos_lord', text: '¡Los colmillos de obsidiana partirán vuestro escudo en dos!' },
    ],
    outro: [
      { speaker: 'kael', text: 'Esos élites dejaron una montaña de Esencia Caos.' },
    ],
  },
  {
    title: 'Vórtice Infinito',
    subtitle: 'Eclipse de singularidad',
    modifier: 'total_eclipse',
    intro: [
      { speaker: 'oracle', text: 'Cristales dobles detectados. Preparaos para el Emperador Quásar.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Una puerta más y alcanzaremos el Trono del Cénit.' },
    ],
  },
  {
    title: 'Emperador Quásar',
    subtitle: 'Jefe de Acto XI',
    modifier: 'pure_chaos',
    intro: [
      { speaker: 'omega', text: 'Mi último heraldo antes del verdadero Everest Ω.' },
      { speaker: 'lyra', text: '¡No vamos a frenar ahora!' },
    ],
    outro: [
      { speaker: 'oracle', text: '¡Singularidad estabilizada! Acceso concedido al Trono del Cénit.' },
    ],
  },
  // ACT 12: Trono del Cénit Infinito (56..60)
  {
    title: 'Escalinata del Cénit',
    subtitle: 'Prueba suprema I',
    modifier: 'double_boss',
    intro: [
      { speaker: 'everest_titan', text: 'Desde aquí ya se divisa el cielo de los dioses.' },
      { speaker: 'aurora_spirit', text: 'Nuestras armas V7 brillan juntas contra la oscuridad.' },
    ],
    outro: [
      { speaker: 'lyra', text: '¡Cuatro capítulos más para la leyenda eterna!' },
    ],
  },
  {
    title: 'Lluvia de Titanes',
    subtitle: 'Prueba suprema II',
    modifier: 'elite_rain',
    intro: [
      { speaker: 'kael', text: 'Élites blindados en masa. Que rujan las Sierras Supernova.' },
    ],
    outro: [
      { speaker: 'oracle', text: 'Integridad del núcleo óptima. Continuad al último bastión.' },
    ],
  },
  {
    title: 'Tormenta de la Corona',
    subtitle: 'Prueba suprema III',
    modifier: 'ultra_greed',
    intro: [
      { speaker: 'chaos_lord', text: 'Os concedo mi último respeto, campeones Shuttle.' },
    ],
    outro: [
      { speaker: 'lyra', text: 'Oro y cristales al máximo. ¡Hora de la ascensión final!' },
    ],
  },
  {
    title: 'Antesala del Infinito',
    subtitle: 'Prueba suprema IV',
    modifier: 'cosmic_pulse',
    intro: [
      { speaker: 'aurora_spirit', text: 'Todas las habilidades al 100%. ¡Vuestro momento ha llegado!' },
    ],
    outro: [
      { speaker: 'everest_titan', text: 'Ahí está… el Dios Everest Ω V7.' },
    ],
  },
  {
    title: 'Dios Everest Ω V7',
    subtitle: 'Jefe Supremo Final · Gran Cumbre V7',
    modifier: 'pure_chaos',
    intro: [
      { speaker: 'omega', text: '¿Creísteis que el infinito tenía techo? ¡YO SOY LA CUMBRE!' },
      { speaker: 'lyra', text: '¡Con 12 Actos, 60 capítulos y el Cénit Everest Ω… LA CUMBRE ES NUESTRA!' },
    ],
    outro: [
      { speaker: 'oracle', text: '¡HAZANA INMORTAL! Los 60 capítulos del Modo Historia han sido conquistados.' },
      { speaker: 'kael', text: '¡Eres oficialmente Leyenda Suprema del Monte Everest V7.0!' },
      { speaker: 'aurora_spirit', text: '¡Las estrellas del Cénit brillarán por siempre con tu nombre!' },
    ],
  },
];

export const STORY_CHAPTERS: StoryChapterDef[] = CHAPTER_TEMPLATES.map((tpl, idx) => {
  const id = idx + 1;
  const act = Math.floor(idx / 5) + 1;
  const indexInAct = (idx % 5) + 1;
  const actDef = STORY_ACTS[act - 1];
  const isBoss = indexInAct === 5;
  const bossKindMap: Record<number, number> = {
    5: 0,
    10: 5,
    15: 2,
    20: 6,
    25: 9,
    30: 10,
    35: 11,
    40: 13,
    45: 18,
    50: 19,
    55: 20,
    60: 21,
  };
  return {
    id,
    act,
    indexInAct,
    world: actDef.world,
    title: tpl.title,
    subtitle: tpl.subtitle,
    killsTarget: isBoss ? 1 : Math.round(14 + id * 2.2),
    isBoss,
    bossKind: isBoss ? bossKindMap[id] ?? 0 : undefined,
    modifier: tpl.modifier,
    rewardCoins: Math.round((60 + id * 28 + (isBoss ? 120 : 0)) * 0.44),
    rewardCrystals: isBoss ? 3 + act : id % 3 === 0 ? 2 : 1,
    rewardEssence: isBoss ? 3 + act : id >= 11 ? 1 : 0,
    intro: tpl.intro,
    outro: tpl.outro,
  };
});

export function getStoryChapter(id: number): StoryChapterDef {
  const clamped = Math.max(1, Math.min(STORY_CHAPTERS.length, Math.floor(id)));
  return STORY_CHAPTERS[clamped - 1];
}
