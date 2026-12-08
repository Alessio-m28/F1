import type { EditionKey, RarityKey } from './types';

/**
 * Rarity configuration.
 *
 * Single source of truth for labels, colours, market multipliers and pack
 * weights. Tuning the economy happens here, not inside components.
 */
export interface RarityConfig {
  key: RarityKey;
  label: string;
  /** One-line French descriptor shown in the UI. */
  descriptor: string;
  color: string;
  colorSoft: string;
  /** Base market floor in F1 Credits. */
  floor: number;
  /** Multiplier applied to a card's intrinsic value. */
  multiplier: number;
  /** Visual intensity 0..1 used by frames/glows. */
  intensity: number;
  order: number;
}

export const RARITIES: Record<RarityKey, RarityConfig> = {
  common: {
    key: 'common',
    label: 'Commune',
    descriptor: 'Cartes de série, le socle de toute collection.',
    color: '#98a1ad',
    colorSoft: 'rgba(152,161,173,0.16)',
    floor: 18,
    multiplier: 1,
    intensity: 0.15,
    order: 0,
  },
  uncommon: {
    key: 'uncommon',
    label: 'Peu commune',
    descriptor: 'Un cran au-dessus : jeunes pilotes et seconds rôles.',
    color: '#47d16c',
    colorSoft: 'rgba(71,209,108,0.16)',
    floor: 55,
    multiplier: 1.9,
    intensity: 0.28,
    order: 1,
  },
  rare: {
    key: 'rare',
    label: 'Rare',
    descriptor: 'Vainqueurs de Grand Prix et machines de légende.',
    color: '#3d8bff',
    colorSoft: 'rgba(61,139,255,0.18)',
    floor: 165,
    multiplier: 4.2,
    intensity: 0.42,
    order: 2,
  },
  epic: {
    key: 'epic',
    label: 'Épique',
    descriptor: 'Champions, écuries mythiques et circuits sacrés.',
    color: '#b06bff',
    colorSoft: 'rgba(176,107,255,0.18)',
    floor: 480,
    multiplier: 9,
    intensity: 0.55,
    order: 3,
  },
  legendary: {
    key: 'legendary',
    label: 'Légendaire',
    descriptor: 'Icônes du sport, cartes très recherchées.',
    color: '#ffcc4d',
    colorSoft: 'rgba(255,204,77,0.18)',
    floor: 1450,
    multiplier: 21,
    intensity: 0.7,
    order: 4,
  },
  mythic: {
    key: 'mythic',
    label: 'Mythique',
    descriptor: 'Rareté extrême. Quelques dizaines d\'exemplaires par collection.',
    color: '#ff3d2e',
    colorSoft: 'rgba(255,61,46,0.2)',
    floor: 5200,
    multiplier: 48,
    intensity: 0.85,
    order: 5,
  },
  iconic: {
    key: 'iconic',
    label: 'Iconique',
    descriptor: 'La rareté ultime, finition holographique animée.',
    color: '#eaf4ff',
    colorSoft: 'rgba(234,244,255,0.22)',
    floor: 16500,
    multiplier: 110,
    intensity: 1,
    order: 6,
  },
};

export const RARITY_ORDER: RarityKey[] = [
  'common',
  'uncommon',
  'rare',
  'epic',
  'legendary',
  'mythic',
  'iconic',
];

/**
 * Every card list must sort through these helpers so the rarest-first order
 * can never drift between the collection, the market, a pack recap or a
 * duplicate group. RARITY_ORDER is the only place the hierarchy is written.
 */
export const rarityRank = (rarity: RarityKey): number => RARITIES[rarity].order;

export const compareRarityAsc = (a: RarityKey, b: RarityKey): number => rarityRank(a) - rarityRank(b);

export const compareRarityDesc = (a: RarityKey, b: RarityKey): number => rarityRank(b) - rarityRank(a);

export const byRarityAsc = <T extends { rarity: RarityKey }>(a: T, b: T): number =>
  compareRarityAsc(a.rarity, b.rarity);

export const byRarityDesc = <T extends { rarity: RarityKey }>(a: T, b: T): number =>
  compareRarityDesc(a.rarity, b.rarity);

/** Copy + sort a card list; descending means « de la plus rare à la moins rare ». */
export function sortCardsByRarity<T extends { rarity: RarityKey }>(
  cards: readonly T[],
  direction: 'asc' | 'desc' = 'desc',
): T[] {
  return [...cards].sort(direction === 'asc' ? byRarityAsc : byRarityDesc);
}

export const rarityConfig = (r: RarityKey): RarityConfig => RARITIES[r];

export function rarityAtLeast(r: RarityKey, floor: RarityKey): boolean {
  return RARITIES[r].order >= RARITIES[floor].order;
}

export function stepDown(r: RarityKey, steps = 1): RarityKey {
  const idx = Math.max(0, RARITIES[r].order - steps);
  return RARITY_ORDER[idx];
}

export function stepUp(r: RarityKey, steps = 1): RarityKey {
  const idx = Math.min(RARITY_ORDER.length - 1, RARITIES[r].order + steps);
  return RARITY_ORDER[idx];
}

export interface EditionConfig {
  key: EditionKey;
  label: string;
  short: string;
  description: string;
  /** Intrinsic value multiplier for this edition. */
  valueMultiplier: number;
  accent: string;
}

export const EDITIONS: Record<EditionKey, EditionConfig> = {
  standard: {
    key: 'standard',
    label: 'Standard',
    short: 'BASE',
    description: 'Édition de base de la collection.',
    valueMultiplier: 1,
    accent: '#98a1ad',
  },
  'first-edition': {
    key: 'first-edition',
    label: 'Première Édition',
    short: '1RE',
    description: 'Carte du tout premier tirage, marquée du sceau Première Édition.',
    valueMultiplier: 1.35,
    accent: '#c8ced8',
  },
  'world-champion': {
    key: 'world-champion',
    label: 'Champion du Monde',
    short: 'CDM',
    description: 'Rend hommage à un titre mondial conquis sur la piste.',
    valueMultiplier: 2.1,
    accent: '#ffcc4d',
  },
  'race-winner': {
    key: 'race-winner',
    label: 'Vainqueur de Course',
    short: 'VIC',
    description: 'Réservée aux pilotes ayant franchi la ligne en tête.',
    valueMultiplier: 1.5,
    accent: '#3d8bff',
  },
  'hall-of-fame': {
    key: 'hall-of-fame',
    label: 'Panthéon',
    short: 'PANT',
    description: 'Panthéon du sport automobile, tirages très limités.',
    valueMultiplier: 2.8,
    accent: '#b06bff',
  },
  anniversary: {
    key: 'anniversary',
    label: 'Anniversaire',
    short: 'ANN',
    description: 'Édition anniversaire d\'une saison ou d\'un lieu historique.',
    valueMultiplier: 1.8,
    accent: '#c8ced8',
  },
  limited: {
    key: 'limited',
    label: 'Édition Limitée',
    short: 'LTD',
    description: 'Série limitée, uniquement disponible dans les boosters limités.',
    valueMultiplier: 2.4,
    accent: '#e10600',
  },
  'historical-moment': {
    key: 'historical-moment',
    label: 'Moment Historique',
    short: 'HIST',
    description: 'Un instant qui a changé l\'histoire de la Formule 1.',
    valueMultiplier: 1.9,
    accent: '#ff7a3d',
  },
};

export const editionConfig = (e: EditionKey): EditionConfig => EDITIONS[e];
