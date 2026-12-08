import { CATALOG, cardEligibleForPack } from '../data/catalog';
import { PACK_TIMER, PACKS, type PackConfig, type PackId } from '../data/packs';
import { RARITIES, RARITY_ORDER } from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import type { PackTimerState } from './gameTypes';

/**
 * Pack draws and the free-open timer.
 *
 * The timer is anchored on epoch milliseconds only, so timezone changes, DST
 * and page refreshes cannot create extra opens. Everything is derived from the
 * saved `lastTick` timestamp.
 */

const pools = new Map<PackId, Map<RarityKey, CardDef[]>>();

function poolFor(pack: PackConfig): Map<RarityKey, CardDef[]> {
  const cached = pools.get(pack.id);
  if (cached) return cached;
  const byRarity = new Map<RarityKey, CardDef[]>();
  for (const card of CATALOG) {
    if (!cardEligibleForPack(card, pack)) continue;
    const list = byRarity.get(card.rarity) ?? [];
    list.push(card);
    byRarity.set(card.rarity, list);
  }
  pools.set(pack.id, byRarity);
  return byRarity;
}

export function packPoolSize(packId: PackId): number {
  const pack = PACKS[packId];
  let total = 0;
  for (const list of poolFor(pack).values()) total += list.length;
  return total;
}

function rollRarity(pack: PackConfig, rng: () => number): RarityKey {
  const roll = rng() * 100;
  let acc = 0;
  for (const key of RARITY_ORDER) {
    acc += pack.odds[key];
    if (roll <= acc) return key;
  }
  return 'common';
}

function pickFrom(pack: PackConfig, rarity: RarityKey, rng: () => number, exclude: Set<string>): CardDef | null {
  const pool = poolFor(pack);
  const exact = (pool.get(rarity) ?? []).filter((c) => !exclude.has(c.id));
  if (exact.length > 0) return exact[Math.floor(rng() * exact.length)];
  // Fall back upward, then downward, so a pool never yields an empty slot.
  const order = RARITIES[rarity].order;
  for (let step = 1; step < RARITY_ORDER.length; step++) {
    const up = RARITY_ORDER[order + step];
    if (up) {
      const list = (pool.get(up) ?? []).filter((c) => !exclude.has(c.id));
      if (list.length) return list[Math.floor(rng() * list.length)];
    }
    const down = RARITY_ORDER[order - step];
    if (down) {
      const list = (pool.get(down) ?? []).filter((c) => !exclude.has(c.id));
      if (list.length) return list[Math.floor(rng() * list.length)];
    }
  }
  const any = Array.from(pool.values()).flat();
  return any.length ? any[Math.floor(rng() * any.length)] : null;
}

/** Rarities at or above the guaranteed floor, weighted by their pack odds. */
function pickGuaranteed(pack: PackConfig, floor: RarityKey, rng: () => number, exclude: Set<string>): CardDef | null {
  const candidates = RARITY_ORDER.filter((r) => RARITIES[r].order >= RARITIES[floor].order && pack.odds[r] > 0);
  const weights = candidates.map((r) => pack.odds[r]);
  const total = weights.reduce((a, b) => a + b, 0) || 1;
  let roll = rng() * total;
  for (let i = 0; i < candidates.length; i++) {
    roll -= weights[i];
    if (roll <= 0) {
      const card = pickFrom(pack, candidates[i], rng, exclude);
      if (card) return card;
    }
  }
  return pickFrom(pack, floor, rng, exclude);
}

export interface PackDraw {
  packId: PackId;
  cards: CardDef[];
  /** True when the guaranteed slot had to be inserted. */
  guaranteeApplied: boolean;
}

/**
 * Draw the cards of a pack. Pure: does not touch the collection or wallet.
 * `rng` is injectable so pulls can be reproduced in tests.
 */
export function drawPack(packId: PackId, rng: () => number = Math.random): PackDraw {
  const pack = PACKS[packId];
  const cards: CardDef[] = [];
  const exclude = new Set<string>();

  for (let i = 0; i < pack.cards; i++) {
    const rarity = rollRarity(pack, rng);
    const card = pickFrom(pack, rarity, rng, exclude);
    if (card) {
      cards.push(card);
      exclude.add(card.id);
    }
  }

  let guaranteeApplied = false;
  if (pack.guaranteed) {
    const hasGuarantee = cards.some((c) => RARITIES[c.rarity].order >= RARITIES[pack.guaranteed!].order);
    if (!hasGuarantee && cards.length > 0) {
      const replacement = pickGuaranteed(pack, pack.guaranteed, rng, exclude);
      if (replacement) {
        cards[cards.length - 1] = replacement;
        guaranteeApplied = true;
      }
    }
  }

  // Reveal order: the rarest cards come last so the ceremony peaks at the end.
  cards.sort((a, b) => {
    const byRarity = RARITIES[a.rarity].order - RARITIES[b.rarity].order;
    if (byRarity !== 0) return byRarity;
    return a.baseValue - b.baseValue || a.name.localeCompare(b.name, 'fr');
  });

  return { packId, cards, guaranteeApplied };
}

/** Add elapsed time to the saved pack pool. Never exceeds the 20-pack cap. */
export function accruePacks(packs: PackTimerState, now: number): PackTimerState {
  if (packs.available >= PACK_TIMER.maxAvailable) {
    return packs.lastTick === now ? packs : { ...packs, lastTick: now };
  }
  const elapsed = now - packs.lastTick;
  if (elapsed < PACK_TIMER.intervalMs) return packs;
  const gained = Math.floor(elapsed / PACK_TIMER.intervalMs);
  const available = Math.min(PACK_TIMER.maxAvailable, packs.available + gained);
  const anchor = packs.lastTick + gained * PACK_TIMER.intervalMs;
  return {
    available,
    lastTick: available >= PACK_TIMER.maxAvailable ? now : anchor,
  };
}

/** Milliseconds until the next free open, or null when the pool is full. */
export function msUntilNextPack(packs: PackTimerState): number | null {
  if (packs.available >= PACK_TIMER.maxAvailable) return null;
  return Math.max(0, packs.lastTick + PACK_TIMER.intervalMs - Date.now());
}

/** 0..1 progress towards the next open. */
export function packProgress(packs: PackTimerState): number {
  if (packs.available >= PACK_TIMER.maxAvailable) return 1;
  const elapsed = Date.now() - packs.lastTick;
  return Math.min(1, Math.max(0, elapsed / PACK_TIMER.intervalMs));
}

export function consumePack(packs: PackTimerState, now: number): PackTimerState {
  if (packs.available <= 0) return packs;
  const nextAvailable = packs.available - 1;
  // When the pool was full the anchor was "now", so the timer restarts here.
  const anchor = packs.available >= PACK_TIMER.maxAvailable ? now : packs.lastTick;
  return { available: nextAvailable, lastTick: anchor };
}
