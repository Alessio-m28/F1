/**
 * Card variants: a rare finish rolled on top of the normal card. They are
 * cosmetic, independent of the card rarity, and stored on the owned instance
 * so two copies of the same card can have different finishes.
 */
export type VariantKey =
  | 'chrome'
  | 'gold'
  | 'rainbow'
  | 'carbon'
  | 'signature'
  | 'vintage'
  | 'black'
  | 'one-of-one';

export interface CardVariantDef {
  key: VariantKey;
  /** Full name shown on the card page. */
  label: string;
  /** Short badge printed on the card. */
  short: string;
  /** Chance per drawn card, in percent. Kept low on purpose. */
  odds: number;
  /** Accent colour used by the frame, chip and glow. */
  color: string;
  /** One line that explains the finish. */
  hint: string;
}

/** Ordered from the least to the rarest. The drop roll walks this list. */
export const CARD_VARIANTS: CardVariantDef[] = [
  {
    key: 'chrome',
    label: 'Chrome',
    short: 'CHROME',
    odds: 0.95,
    color: '#cfd8e6',
    hint: 'Finition métal poli, reflets argentés.',
  },
  {
    key: 'gold',
    label: 'Gold',
    short: 'GOLD',
    odds: 0.55,
    color: '#ffcc4d',
    hint: 'Cadre doré et halo chaud.',
  },
  {
    key: 'rainbow',
    label: 'Rainbow',
    short: 'RAINBOW',
    odds: 0.32,
    color: '#a98bff',
    hint: 'Reflets arc-en-ciel sur toute la surface.',
  },
  {
    key: 'carbon',
    label: 'Carbon',
    short: 'CARBON',
    odds: 0.22,
    color: '#7d8896',
    hint: 'Texture carbone sombre et liseré acier.',
  },
  {
    key: 'signature',
    label: 'Signature',
    short: 'SIGNATURE',
    odds: 0.13,
    color: '#f2e6c8',
    hint: 'Finition ivoire avec la griffe F1 Legends.',
  },
  {
    key: 'vintage',
    label: 'Vintage',
    short: 'VINTAGE',
    odds: 0.08,
    color: '#d2a06a',
    hint: 'Papier jauni et cadre sépia, comme une carte de 1970.',
  },
  {
    key: 'black',
    label: 'Black Edition',
    short: 'BLACK',
    odds: 0.045,
    color: '#e8edf5',
    hint: 'Cadre noir mat, lettrage blanc et liseré rouge.',
  },
  {
    key: 'one-of-one',
    label: 'One of One',
    short: '1 OF 1',
    odds: 0.008,
    color: '#ff3b2f',
    hint: 'Une seule carte de ce type dans toute la collection.',
  },
];

export const VARIANT_BY_KEY: Record<VariantKey, CardVariantDef> = Object.fromEntries(
  CARD_VARIANTS.map((variant) => [variant.key, variant]),
) as Record<VariantKey, CardVariantDef>;

const VARIANT_KEYS = new Set<string>(CARD_VARIANTS.map((variant) => variant.key));

export function isVariantKey(value: unknown): value is VariantKey {
  return typeof value === 'string' && VARIANT_KEYS.has(value);
}

/** Total chance that any variant is rolled on a single card. */
export const VARIANT_TOTAL_ODDS = CARD_VARIANTS.reduce((sum, variant) => sum + variant.odds, 0);

/**
 * Roll the finish of one drawn card. A null result is the normal card and the
 * common case: variants stay a event, not a habit.
 */
export function rollVariant(rng: () => number = Math.random): VariantKey | null {
  const roll = rng() * 100;
  if (roll > VARIANT_TOTAL_ODDS) return null;
  let acc = 0;
  for (const variant of CARD_VARIANTS) {
    acc += variant.odds;
    if (roll <= acc) return variant.key;
  }
  return null;
}
