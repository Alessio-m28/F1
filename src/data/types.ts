/**
 * Shared data contracts for the F1 LEGENDS historical database.
 *
 * Every record below is *factual metadata*. Humorous copy only ever lives in
 * `Meme` records, and each meme keeps its real-world `context` separate from
 * its joke so facts and jokes are never mixed.
 */

export type RarityKey =
  | 'common'
  | 'uncommon'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'mythic'
  | 'iconic';

export type CategoryKey = 'driver' | 'team' | 'circuit' | 'livery' | 'meme' | 'principal';

export type EditionKey =
  | 'standard'
  | 'first-edition'
  | 'world-champion'
  | 'race-winner'
  | 'hall-of-fame'
  | 'anniversary'
  | 'limited'
  | 'historical-moment';

/** A driver who entered at least one World Championship Grand Prix. */
export interface Driver {
  id: string;
  name: string;
  nationality: string;
  countryCode: string;
  born: string;
  died?: string;
  teams: string[];
  wins: number;
  podiums: number;
  poles: number;
  championships: number;
  firstYear: number;
  lastYear: number;
  number?: string;
  bio: string;
  /** Optional verified career highlights (max 3, short). */
  highlights?: string[];
}

/** A constructor that entered the World Championship. */
export interface Team {
  id: string;
  name: string;
  nationality: string;
  countryCode: string;
  firstYear: number;
  lastYear: number | null;
  championships: number;
  wins: number;
  podiums: number;
  poles: number;
  bio: string;
  /** [primary, secondary] livery colours, hex. */
  colors: [string, string];
  base?: string;
  formerNames?: string[];
}

/** A circuit that hosted at least one World Championship Grand Prix. */
export interface Circuit {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  city: string;
  firstYear: number;
  lastYear: number | null;
  lengthKm: number;
  turns: number;
  lapRecord?: { time: string; driver: string; year: number };
  bio: string;
  trivia: string[];
  /**
   * Stylised (not survey-accurate) track silhouette drawn in a 0–100 box.
   * Only `M`, `L`, `C`, `Q` and `Z` commands are used.
   */
  layout: string;
  /** Optional named corners used as flavour. */
  corners?: string[];
}

/** A real Formula 1 car / livery combination. */
export interface Livery {
  id: string;
  team: string;
  year: number;
  car: string;
  drivers: string[];
  sponsors: string[];
  /** [primary, secondary, accent] hex. */
  colors: [string, string, string];
  bio: string;
  wins?: number;
  championships?: number;
}

/** Motif identifiers used by the hand-drawn (vector) meme illustrations. */
export type MemeMotif =
  | 'radio'
  | 'strategy'
  | 'tyre'
  | 'pitstop'
  | 'podium'
  | 'trophy'
  | 'safetycar'
  | 'drs'
  | 'shoey'
  | 'engine'
  | 'helmet'
  | 'crash'
  | 'rain'
  | 'grid'
  | 'flag'
  | 'money'
  | 'binoculars'
  | 'calendar';

/**
 * A community meme. `context` documents the real event, `description` is the
 * joke. Nothing here is presented as an official statistic.
 */
export interface Meme {
  id: string;
  title: string;
  subject: string;
  quote?: string;
  description: string;
  context: string;
  rarity: RarityKey;
  motif: MemeMotif;
  tags?: string[];
}

export interface CardTheme {
  primary: string;
  secondary: string;
  accent: string;
}

export type ArtSpec =
  | { kind: 'driver'; number?: string; helmet?: [string, string] }
  | { kind: 'team'; colors: [string, string]; car?: string }
  | { kind: 'livery'; colors: [string, string, string]; car: string; sponsors: string[] }
  | { kind: 'circuit'; layout: string }
  | { kind: 'principal'; colors: [string, string] }
  | { kind: 'meme'; motif: MemeMotif };

/** A collectible card definition — the immutable part of a collection entry. */
export interface CardDef {
  id: string;
  category: CategoryKey;
  name: string;
  subtitle: string;
  rarity: RarityKey;
  edition: EditionKey;
  refId: string;
  year?: number;
  firstYear?: number;
  theme: CardTheme;
  meta: Record<string, string>;
  baseValue: number;
  flavor?: string;
  art: ArtSpec;
  /** Free-form tokens used by search and filters (driver, team, nation…). */
  tags: string[];
  motif?: MemeMotif;
}
