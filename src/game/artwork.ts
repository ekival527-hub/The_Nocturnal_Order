import castleIllustration from '../assets/images/diary_castle_dracula_1798239814645.jpg';
import labIllustration from '../assets/images/diary_frankenstein_lab_1798239814218.jpg';
import demeterIllustration from '../assets/images/diary_ship_demeter_1798239815374.jpg';
import wolfIllustration from '../assets/images/diary_blood_moon_wolf_1798239815326.jpg';
import trophyIllustration from '../assets/images/grand_trophy_sovereign_1798239814600.jpg';

export const GRAND_TROPHY_IMAGE = trophyIllustration;

export interface IllustrationInfo {
  src: string;
  caption: string;
}

const CLUE_ARTWORK_MAP: Record<string, IllustrationInfo> = {
  ch1_harker_1: {
    src: castleIllustration,
    caption: 'Grabado I · Castillo de Drácula bajo la Luna Helada',
  },
  ch1_mina_1: {
    src: wolfIllustration,
    caption: 'Grabado II · Aullidos en el Paso del Borgo',
  },
  ch2_victor_1: {
    src: labIllustration,
    caption: 'Grabado III · La Torre Voltaica de Ingolstadt',
  },
  ch2_creature_1: {
    src: wolfIllustration,
    caption: 'Grabado IV · Sombras tras el Jardín del Laboratorio',
  },
  ch3_seward_1: {
    src: demeterIllustration,
    caption: 'Grabado V · Última Travesía del Barco Demeter',
  },
  ch3_vanhelsing_1: {
    src: castleIllustration,
    caption: 'Grabado VI · La Abadía y el Legado de Van Helsing',
  },
  ch4_walton_1: {
    src: demeterIllustration,
    caption: 'Grabado VII · El Navío Polar entre la Bruma',
  },
  ch4_mina_final: {
    src: trophyIllustration,
    caption: 'Grabado VIII · El Cáliz del Alba y el Perdón',
  },
};

const CHAPTER_FALLBACK_ART: readonly IllustrationInfo[] = [
  { src: castleIllustration, caption: 'Castillo de Drácula bajo la Luna Helada' },
  { src: labIllustration, caption: 'Torre Voltaica de Frankenstein' },
  { src: demeterIllustration, caption: 'Última Travesía del Barco Demeter' },
  { src: wolfIllustration, caption: 'Bosque del Hombre Lobo y la Luna Roja' },
];

export function getClueIllustration(clueId: string, chapterIndex: number): IllustrationInfo {
  return (
    CLUE_ARTWORK_MAP[clueId] ||
    CHAPTER_FALLBACK_ART[chapterIndex % CHAPTER_FALLBACK_ART.length] ||
    CHAPTER_FALLBACK_ART[0]
  );
}

export function getChapterPuzzleArtwork(chapterIndex: number): IllustrationInfo {
  return (
    CHAPTER_FALLBACK_ART[
      ((Math.floor(chapterIndex) % CHAPTER_FALLBACK_ART.length) +
        CHAPTER_FALLBACK_ART.length) %
        CHAPTER_FALLBACK_ART.length
    ] || CHAPTER_FALLBACK_ART[0]
  );
}

export {
  JIGSAW_GRID_SIZE,
  JIGSAW_TILE_COUNT,
  createShuffledJigsaw,
  swapJigsawTiles,
  isJigsawSolved,
  countJigsawCorrect,
} from './jigsaw';
