import { CATALOG } from '../data/catalog';
import type { CardDef, RarityKey } from '../data/types';
import { hashString, seededRandom } from '../utils/format';
import type { AdventState, GameState } from './gameTypes';

/**
 * Christmas advent calendar: one door from 1 to 24 December, each with a gift.
 * Doors open at local midnight and stay open until the end of the month, so a
 * player who joins late can still claim every unlocked gift.
 */

export const ADVENT_DAYS = 24;

interface AdventGift {
  credits?: number;
  bonusPacks?: number;
  /** Cards are picked from the catalogue with a fixed seed per year and door. */
  cardRarity?: RarityKey;
}

const GIFTS: AdventGift[] = [
  { credits: 500 },
  { bonusPacks: 1 },
  { credits: 750 },
  { credits: 1000 },
  { bonusPacks: 1 },
  { credits: 1500 },
  { cardRarity: 'epic' },
  { credits: 1000 },
  { bonusPacks: 2 },
  { credits: 2000 },
  { bonusPacks: 1 },
  { credits: 2500 },
  { cardRarity: 'epic' },
  { bonusPacks: 1 },
  { credits: 3000 },
  { bonusPacks: 2 },
  { credits: 4000 },
  { cardRarity: 'legendary' },
  { bonusPacks: 1 },
  { credits: 5000 },
  { bonusPacks: 2 },
  { credits: 7500 },
  { bonusPacks: 2 },
  { credits: 10000, bonusPacks: 3, cardRarity: 'legendary' },
];

export interface ResolvedGift extends AdventGift {
  day: number;
  card?: CardDef;
}

export function adventYear(now = Date.now()): number {
  return new Date(now).getFullYear();
}

/** 0 outside December, otherwise 1..24 (all doors after the 24th). */
export function adventDay(now = Date.now()): number {
  const date = new Date(now);
  if (date.getMonth() !== 11) return 0;
  return Math.min(ADVENT_DAYS, date.getDate());
}

export function isAdventSeason(now = Date.now()): boolean {
  return new Date(now).getMonth() === 11;
}

function pickCard(rarity: RarityKey, year: number, day: number): CardDef | undefined {
  const pool = CATALOG.filter((card) => card.rarity === rarity);
  if (pool.length === 0) return undefined;
  const rng = seededRandom(hashString(`advent:${year}:${day}`));
  return pool[Math.floor(rng() * pool.length)];
}

export function giftForDay(day: number, year: number): ResolvedGift {
  const gift = GIFTS[Math.min(ADVENT_DAYS, Math.max(1, day)) - 1];
  return {
    ...gift,
    day,
    ...(gift.cardRarity ? { card: pickCard(gift.cardRarity, year, day) } : {}),
  };
}

/** Short label shown on the door and in the reward toast. */
export function giftLabel(gift: ResolvedGift): string {
  const parts: string[] = [];
  if (gift.credits) parts.push(`${gift.credits.toLocaleString('fr-FR')} F1C`);
  if (gift.bonusPacks) parts.push(`${gift.bonusPacks} booster${gift.bonusPacks > 1 ? 's' : ''} bonus`);
  if (gift.card) parts.push(`${gift.card.name}`);
  return parts.join(' + ');
}

export function sanitizeAdvent(input: unknown, now = Date.now()): AdventState {
  const raw = (input ?? {}) as Partial<AdventState>;
  const year = adventYear(now);
  if (raw.year !== year) return { year, claimed: [] };
  return {
    year,
    claimed: Array.from(
      new Set(
        (Array.isArray(raw.claimed) ? raw.claimed : []).filter(
          (day): day is number => Number.isInteger(day) && day >= 1 && day <= ADVENT_DAYS,
        ),
      ),
    ),
  };
}

export interface AdventDoor {
  day: number;
  gift: ResolvedGift;
  unlocked: boolean;
  claimed: boolean;
  /** Today's door, highlighted in the grid. */
  today: boolean;
}

export function adventDoors(state: GameState, now = Date.now()): AdventDoor[] {
  const unlocked = adventDay(now);
  return Array.from({ length: ADVENT_DAYS }, (_, index) => {
    const day = index + 1;
    return {
      day,
      gift: giftForDay(day, state.advent.year),
      unlocked: day <= unlocked,
      claimed: state.advent.claimed.includes(day),
      today: day === unlocked,
    };
  });
}

export function claimableAdventCount(state: GameState, now = Date.now()): number {
  const unlocked = adventDay(now);
  return Array.from({ length: unlocked }, (_, index) => index + 1).filter(
    (day) => !state.advent.claimed.includes(day),
  ).length;
}

/** Milliseconds until the next door opens, or null when all are open. */
export function msUntilNextDoor(now = Date.now()): number | null {
  const date = new Date(now);
  if (date.getMonth() !== 11) return null;
  if (date.getDate() >= ADVENT_DAYS) return null;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime() - now;
}

/** Milliseconds until the event closes (1 January, local time). */
export function msUntilAdventEnds(now = Date.now()): number {
  const date = new Date(now);
  return new Date(date.getFullYear() + (date.getMonth() === 11 ? 1 : 0), 0, 1).getTime() - now;
}
