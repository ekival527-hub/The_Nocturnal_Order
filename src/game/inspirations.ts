export type HeroPersona =
  | 'crown_dracula'
  | 'anatomy_creature'
  | 'nocturnal_winged'
  | 'arcane_wanderer';

export interface HeroPersonaOption {
  id: HeroPersona;
  name: string;
  subtitle: string;
  badge: string;
  accentHex: string;
  description: string;
}

export const HERO_PERSONAS: readonly HeroPersonaOption[] = [
  {
    id: 'crown_dracula',
    name: 'Drácula',
    subtitle: 'Crown of Ancient Stone',
    badge: 'Capa Carmesí y Cáliz',
    accentHex: '#d94848',
    description:
      'Levita victoriana oscura, cuello alto con terciopelo carmesí, broche dorado y cáliz de rubí resplandeciente.',
  },
  {
    id: 'anatomy_creature',
    name: 'La Criatura',
    subtitle: 'Anatomy of Sorrow',
    badge: 'Cadenas y Rayos Voltaicos',
    accentHex: '#9d7bff',
    description:
      'Coloso de Frankenstein con suturas, electrodos metálicos, grilletes de hierro y arcos eléctricos violeta y azul.',
  },
  {
    id: 'nocturnal_winged',
    name: 'Señor Alado',
    subtitle: 'The Nocturnal Order',
    badge: 'Alas y Fuego Arcano',
    accentHex: '#5cc4ff',
    description:
      'Armadura de obsidiana, alas articuladas de murciélago, ojos carmesí y llama azul eléctrica en la mano.',
  },
  {
    id: 'arcane_wanderer',
    name: 'Caminante',
    subtitle: 'Sovereign Of The Night',
    badge: 'Capucha y Morral de Cuero',
    accentHex: '#63d2ba',
    description:
      'Capa rasgada con capucha profunda, morral de cuero con hebilla de latón y tres anillos de energía azul.',
  },
] as const;

export interface NocturnalOrderWork {
  id: string;
  title: string;
  subtitle: string;
  chapterMatch: string;
  mediaUrl: string;
  videoUrl?: string;
  audioUrl?: string;
  coverUrl?: string;
}

export const NOCTURNAL_ORDER_WORKS: readonly NocturnalOrderWork[] = [
  {
    id: 'nocturnal_the_ascent',
    title: 'The Ascent',
    subtitle: 'The Nocturnal Order · Videoclip Oficial',
    chapterMatch: 'Capítulo I · El Ascenso de Drácula',
    mediaUrl: '/assets/aistudio/The_Nocturnal_Order_The_Ascent_a94e02ee.mp4',
    videoUrl: '/assets/aistudio/video/the_ascent.mp4?v=3',
    audioUrl: '/assets/aistudio/audio/the_ascent.mp3?v=3',
    coverUrl: '/assets/aistudio/nocturnal_d68d8281.PNG',
  },
  {
    id: 'nocturnal_anatomy_of_sorrow',
    title: 'Anatomy of Sorrow',
    subtitle: 'The Nocturnal Order · Videoclip Oficial',
    chapterMatch: 'Capítulo II · Laboratorio de Frankenstein',
    mediaUrl: '/assets/aistudio/The_Nocturnal_Order_Anatomy_Of_Sorrow_66ae75e7.mp4',
    videoUrl: '/assets/aistudio/video/anatomy_of_sorrow.mp4?v=3',
    audioUrl: '/assets/aistudio/audio/anatomy_of_sorrow.mp3?v=3',
    coverUrl: '/assets/aistudio/nocturnal_d68d8281.PNG',
  },
  {
    id: 'nocturnal_sovereign_night',
    title: 'Sovereign of the Night',
    subtitle: 'The Nocturnal Order · Videoclip Oficial',
    chapterMatch: 'Capítulo III · Demeter, Lobo y Van Helsing',
    mediaUrl: '/assets/aistudio/The_Nocturnal_Order_Soverein_Of_The_Night__10262a61.mp4',
    videoUrl: '/assets/aistudio/video/sovereign_of_the_night.mp4?v=3',
    audioUrl: '/assets/aistudio/audio/sovereign_of_the_night.mp3?v=3',
    coverUrl: '/assets/aistudio/nocturnal_d68d8281.PNG',
  },
  {
    id: 'nocturnal_brides_of_dracula',
    title: 'The Brides of Dracula',
    subtitle: 'The Nocturnal Order · Videoclip Oficial',
    chapterMatch: 'Capítulo IV · Las Novias de Drácula',
    mediaUrl: '/assets/aistudio/The_Brides_Of_Dracula_ac989fd1.mp4',
    videoUrl: '/assets/aistudio/video/brides_of_dracula.mp4?v=3',
    audioUrl: '/assets/aistudio/audio/brides_of_dracula.mp3?v=3',
    coverUrl: '/assets/aistudio/nocturnal_d68d8281.PNG',
  },
] as const;

export const GAME_TITLE = 'Drácula: Soberano de la Noche';

export const BAND_DEDICATION = {
  bandName: 'The Nocturnal Order',
  roleLabel: 'Banda Original de la Música',
  trackTitle: 'The Nocturnal Order · Repertorio Oficial',
  wishBanner:
    'Banda sonora original de The Nocturnal Order · Que la música ilumine cada paso en la oscuridad hacia un gran 2027.',
  audioPath: '/assets/aistudio/audio/the_ascent.mp3?v=3',
  artworkPath: '/assets/aistudio/nocturnal_d68d8281.PNG',
} as const;

export const MOTIVATIONAL_MESSAGES_2027: readonly string[] = [
  'Incluso en la noche más densa, tu luz interior supera cualquier sombra. ¡Que el 2027 te traiga metas cumplidas!',
  'Cada paso firme transforma la incertidumbre en coraje. Avanza con alegría: un gran 2027 te espera.',
  'Los acordes de The Nocturnal Order recuerdan que del arte y la pasión nacen obras eternas. ¡Cree en ti este 2027!',
  'Después de cada prueba vuelve el amanecer. Nunca dejes de luchar por tus sueños en este 2027.',
  'Cada logro de hoy es la base de un 2027 lleno de esperanza, bienestar y nuevos horizontes.',
  'Que el 2027 multiplique tu salud, tu serenidad y la fuerza para superar cualquier desafío.',
  'Como un farol encendido en la niebla, tu bondad y perseverancia guían el camino hacia un hermoso 2027.',
  'No temas empezar de nuevo cuando sea necesario: cada intento te acerca a tu mejor versión en 2027.',
  'Que la música de The Nocturnal Order te acompañe siempre. ¡Brinda por un 2027 inolvidable!',
  'Con paciencia, valor y corazón sereno, conquistarás todo lo que te propongas en este 2027.',
];

export type InspirationEvent = 'relic' | 'altar' | 'boss' | 'brazier' | 'chapter' | 'diary';

export function getNextInspirationIndex(
  currentIndex: number,
  total: number = MOTIVATIONAL_MESSAGES_2027.length,
): number {
  if (total <= 0) return 0;
  return (Math.abs(Math.floor(currentIndex)) + 1) % total;
}

export function getInspirationMessage(index: number): string {
  const len = MOTIVATIONAL_MESSAGES_2027.length;
  const safeIdx = ((Math.floor(index) % len) + len) % len;
  return MOTIVATIONAL_MESSAGES_2027[safeIdx];
}

export function getInspirationByEvent(event: InspirationEvent, seedIndex: number): string {
  const offsets: Record<InspirationEvent, number> = {
    relic: 1,
    altar: 3,
    brazier: 5,
    boss: 0,
    chapter: 7,
    diary: 2,
  };
  return getInspirationMessage(seedIndex + offsets[event]);
}

export function getYearWishMessage(
  outcome: 'paused' | 'victory' | 'campaign_complete' | 'defeat',
  chapterIndex: number,
): string {
  if (outcome === 'campaign_complete') {
    return '¡Felicidades! Has llevado la luz hasta el final. Que el 2027 sea un año de plenitud, éxitos y alegría infinita para ti.';
  }
  if (outcome === 'victory') {
    return getInspirationMessage(chapterIndex * 2 + 1);
  }
  if (outcome === 'defeat') {
    return 'Cada caída enseña y fortalece el espíritu. Levántate con ánimo: aún te esperan grandes triunfos camino al 2027.';
  }
  return getInspirationMessage(chapterIndex + 4);
}

export function getCycledTrackIndex(
  currentIndex: number,
  total: number,
  direction: 1 | -1 = 1,
): number {
  if (total <= 0) return 0;
  return (((currentIndex + direction) % total) + total) % total;
}

export function sanitizeTributeNote(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 140);
}
