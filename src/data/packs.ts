import type { CategoryKey, RarityKey } from './types';

/**
 * Pack configuration and pull rates.
 *
 * All probabilities live here so the economy can be tuned without touching the
 * UI. Each pack's odds must sum to 100.
 */

export type PackId =
  | 'classic'
  | 'legends'
  | 'constructors'
  | 'circuit'
  | 'champions'
  | 'meme'
  | 'limited';

export interface PackConfig {
  id: PackId;
  name: string;
  tagline: string;
  description: string;
  accent: string;
  accentSoft: string;
  /** Number of cards revealed per pack. */
  cards: number;
  /** Categories that can appear in this pack. */
  pool: CategoryKey[];
  /** Optional restriction on which card ids are eligible. */
  filter?: 'champions' | 'winners' | 'limited' | 'none';
  /** Percent chance per rarity per card. Must sum to 100. */
  odds: Record<RarityKey, number>;
  /** At least one card of this rarity is guaranteed. `null` = no guarantee. */
  guaranteed: RarityKey | null;
  /** Flavour label displayed on the pack wrapper. */
  series: string;
}

export const PACKS: Record<PackId, PackConfig> = {
  classic: {
    id: 'classic',
    name: 'Booster Classique',
    tagline: 'Toute l\'histoire, un tirage à la fois.',
    description:
      'Le booster de référence : pilotes, écuries, circuits et livrées sur plus de sept décennies de Formule 1.',
    accent: '#c8ced8',
    accentSoft: 'rgba(200,206,216,0.16)',
    cards: 5,
    pool: ['driver', 'team', 'circuit', 'livery'],
    filter: 'none',
    odds: {
      common: 52,
      uncommon: 27,
      rare: 13.5,
      epic: 5.6,
      legendary: 1.55,
      mythic: 0.3,
      iconic: 0.05,
    },
    guaranteed: 'uncommon',
    series: 'SÉRIE HÉRITAGE',
  },
  legends: {
    id: 'legends',
    name: 'Booster Légendes',
    tagline: 'Les dieux du paddock.',
    description:
      'Orienté pilotes : probabilités renforcées sur les légendes et les champions du monde.',
    accent: '#ffcc4d',
    accentSoft: 'rgba(255,204,77,0.16)',
    cards: 5,
    pool: ['driver'],
    filter: 'none',
    odds: {
      common: 34,
      uncommon: 27,
      rare: 20,
      epic: 12,
      legendary: 5.2,
      mythic: 1.5,
      iconic: 0.3,
    },
    guaranteed: 'rare',
    series: 'SÉRIE LÉGENDES',
  },
  constructors: {
    id: 'constructors',
    name: 'Booster Constructeurs',
    tagline: 'Machines, livrées, héritage.',
    description:
      'Cartes d\'écuries, de monoplaces et de livrées authentiques, de la 158 Alfetta aux monoplaces 2025.',
    accent: '#ff8000',
    accentSoft: 'rgba(255,128,0,0.16)',
    cards: 5,
    pool: ['team', 'livery'],
    filter: 'none',
    odds: {
      common: 40,
      uncommon: 29,
      rare: 18,
      epic: 9,
      legendary: 3.2,
      mythic: 0.75,
      iconic: 0.05,
    },
    guaranteed: 'rare',
    series: 'SÉRIE TECHNIQUE',
  },
  circuit: {
    id: 'circuit',
    name: 'Booster Circuits',
    tagline: 'Chaque virage a son histoire.',
    description:
      'Circuits disparus, tracés légendaires et temples modernes de la Formule 1.',
    accent: '#3d8bff',
    accentSoft: 'rgba(61,139,255,0.16)',
    cards: 4,
    pool: ['circuit'],
    filter: 'none',
    odds: {
      common: 42,
      uncommon: 30,
      rare: 17,
      epic: 8.4,
      legendary: 2.2,
      mythic: 0.38,
      iconic: 0.02,
    },
    guaranteed: 'uncommon',
    series: 'SÉRIE CIRCUITS',
  },
  champions: {
    id: 'champions',
    name: 'Booster Champions',
    tagline: 'Le cercle très fermé des rois.',
    description:
      'Uniquement des champions du monde et leurs monoplaces couronnées.',
    accent: '#b06bff',
    accentSoft: 'rgba(176,107,255,0.16)',
    cards: 3,
    pool: ['driver', 'livery'],
    filter: 'champions',
    odds: {
      common: 0,
      uncommon: 0,
      rare: 41,
      epic: 35,
      legendary: 16,
      mythic: 6.5,
      iconic: 1.5,
    },
    guaranteed: 'epic',
    series: 'SÉRIE CHAMPIONS',
  },
  meme: {
    id: 'meme',
    name: 'Booster Meme',
    tagline: 'BWOAH. C\'est tout.',
    description:
      'La catégorie humoristique : radios cultes, stratégies Ferrari et autres légendes du paddock.',
    accent: '#47d16c',
    accentSoft: 'rgba(71,209,108,0.16)',
    cards: 4,
    pool: ['meme'],
    filter: 'none',
    odds: {
      common: 40,
      uncommon: 28,
      rare: 18,
      epic: 9,
      legendary: 3.8,
      mythic: 0.95,
      iconic: 0.25,
    },
    guaranteed: 'uncommon',
    series: 'SÉRIE MEME',
  },
  limited: {
    id: 'limited',
    name: 'Booster Limité',
    tagline: 'Tirages rares, cartes exclusives.',
    description:
      'Booster premium de 3 cartes, avec des éditions limitées introuvables ailleurs et des chances accrues en Mythique et Iconique.',
    accent: '#e10600',
    accentSoft: 'rgba(225,6,0,0.18)',
    cards: 3,
    pool: ['driver', 'team', 'livery', 'circuit', 'meme'],
    filter: 'limited',
    odds: {
      common: 0,
      uncommon: 0,
      rare: 0,
      epic: 58,
      legendary: 28,
      mythic: 11,
      iconic: 3,
    },
    guaranteed: 'epic',
    series: 'SÉRIE LIMITÉE',
  },
};

/**
 * Boosters offered to the player. The other definitions stay available for
 * save compatibility and for reading old opening history, but the game now
 * only sells the Classic booster.
 */
export const PACK_LIST: PackConfig[] = [PACKS.classic];

export const rarityOddsRows = (pack: PackConfig) =>
  (Object.keys(pack.odds) as RarityKey[])
    .map((key) => ({ key, chance: pack.odds[key] }))
    .filter((row) => row.chance > 0);

/** Verify the pack table is internally consistent (used by tests/dev checks). */
export function validatePackOdds(): string[] {
  const errors: string[] = [];
  for (const pack of Object.values(PACKS)) {
    const total = Object.values(pack.odds).reduce((sum, v) => sum + v, 0);
    if (Math.abs(total - 100) > 0.001) {
      errors.push(`${pack.id}: odds sum to ${total}, expected 100`);
    }
  }
  return errors;
}

export const PACK_TIMER = {
  /** One free open every 5 minutes. */
  intervalMs: 5 * 60 * 1000,
  /** Packs pool caps at 20. */
  maxAvailable: 20,
  /** New players start with a few opens and a small wallet. */
  startingPacks: 5,
  startingCredits: 5000,
};
