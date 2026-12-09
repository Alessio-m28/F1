import { CARD_BY_ID, CATALOG } from '../data/catalog';
import { RARITIES, RARITY_ORDER } from '../data/rarities';
import type { CardDef, CategoryKey, RarityKey } from '../data/types';
import { clamp } from '../utils/format';
import type { GameState, MarketTrade, OwnedCard } from './gameTypes';

/** Marketplace commission taken by the house on every sale. */
export const SALE_FEE_RATE = 0.15;
export const SALE_FEE_PERCENT = Math.round(SALE_FEE_RATE * 100);
/** Minimum / maximum price a player can ask for a card. */
export const MIN_PRICE = 10;
export const MAX_PRICE = 2_000_000;
/** Maximum simultaneous active listings per player. */
export const MAX_PLAYER_LISTINGS = 25;
/** Instant buy-back applied to extra copies, as a share of the market value. */
export const DUPLICATE_BUYBACK_RATE = 0.3;
/** Buy-back floor, kept below the listing minimum so cheap copies stay cheap. */
export const MIN_BUYBACK_PRICE = 5;
/** Listing lifetime before automatic removal. */
export const LISTING_LIFETIME_MS = 7 * 24 * 3600_000;

const round5 = (n: number) => Math.max(MIN_PRICE, Math.round(n / 5) * 5);

/**
 * Market value of a card.
 *
 * The price is driven by the card's intrinsic value (rarity + historical
 * prestige), local supply (active listings) and real local demand (recorded
 * transactions for that card). No random component, and no invented history:
 * if a card has never traded locally, only its intrinsic value is used.
 */
export function estimateValue(
  card: CardDef,
  listingCount = 0,
  trades: MarketTrade[] = [],
): number {
  const rarity = RARITIES[card.rarity];
  const relevant = trades.filter((t) => t.cardId === card.id);
  const recent = relevant.filter((t) => t.at > Date.now() - 14 * 24 * 3600_000);

  const supply = clamp(1.12 - listingCount * 0.025, 0.78, 1.12);
  const demand = 1 + Math.min(0.55, recent.length * 0.055);
  const intrinsic = card.baseValue * supply * demand;

  let price = intrinsic;
  if (relevant.length > 0) {
    const recentPrices = relevant.slice(-6).map((t) => t.price);
    const avg = recentPrices.reduce((a, b) => a + b, 0) / recentPrices.length;
    // Blend intrinsic value with what collectors actually paid locally.
    price = intrinsic * 0.62 + avg * 0.38;
  }

  return round5(clamp(price, rarity.floor * 0.6, rarity.floor * 9));
}

export interface CardMarketContext {
  listingCounts: Map<string, number>;
  trades: MarketTrade[];
  /** Index by card id so pricing stays O(1) per card. */
  tradesByCard: Map<string, MarketTrade[]>;
}

export function buildMarketContext(state: GameState): CardMarketContext {
  const listingCounts = new Map<string, number>();
  for (const listing of state.listings) {
    listingCounts.set(listing.cardId, (listingCounts.get(listing.cardId) ?? 0) + 1);
  }
  const tradesByCard = new Map<string, MarketTrade[]>();
  for (const trade of state.marketTrades) {
    const list = tradesByCard.get(trade.cardId) ?? [];
    list.push(trade);
    tradesByCard.set(trade.cardId, list);
  }
  return { listingCounts, trades: state.marketTrades, tradesByCard };
}

export function priceOf(card: CardDef, ctx: CardMarketContext): number {
  return estimateValue(card, ctx.listingCounts.get(card.id) ?? 0, ctx.tradesByCard.get(card.id) ?? []);
}

/** Immediate sale price for a spare copy: below market, with no listing wait. */
export function duplicateBuybackPrice(card: CardDef, ctx: CardMarketContext): number {
  return Math.max(MIN_BUYBACK_PRICE, Math.round((priceOf(card, ctx) * DUPLICATE_BUYBACK_RATE) / 5) * 5);
}

export function feeFor(price: number): number {
  return Math.round(price * SALE_FEE_RATE);
}

export function netProceeds(price: number): number {
  return Math.max(0, price - feeFor(price));
}

export function collectionValue(collection: OwnedCard[], ctx: CardMarketContext): number {
  let total = 0;
  for (const owned of collection) {
    const card = CARD_BY_ID.get(owned.cardId);
    if (card) total += priceOf(card, ctx);
  }
  return total;
}

export function portfolioBreakdown(collection: OwnedCard[]): Array<{ rarity: RarityKey; count: number }> {
  const counts = new Map<RarityKey, number>();
  for (const owned of collection) {
    const card = CARD_BY_ID.get(owned.cardId);
    if (!card) continue;
    counts.set(card.rarity, (counts.get(card.rarity) ?? 0) + 1);
  }
  return RARITY_ORDER.map((rarity) => ({ rarity, count: counts.get(rarity) ?? 0 }))
    .filter((row) => row.count > 0);
}

export interface PriceWindowStats {
  current: number;
  average: number;
  high: number;
  low: number;
  volume: number;
  changePct: number | null;
  points: Array<{ at: number; price: number }>;
  sufficient: boolean;
}

export function priceWindow(
  trades: MarketTrade[],
  cardId: string,
  windowMs: number | null,
  now = Date.now(),
): PriceWindowStats {
  const from = windowMs === null ? 0 : now - windowMs;
  const rows = trades
    .filter((t) => t.cardId === cardId && t.at >= from)
    .sort((a, b) => a.at - b.at);
  if (rows.length === 0) {
    return {
      current: 0,
      average: 0,
      high: 0,
      low: 0,
      volume: 0,
      changePct: null,
      points: [],
      sufficient: false,
    };
  }
  const prices = rows.map((r) => r.price);
  const current = prices[prices.length - 1];
  const first = prices[0];
  return {
    current,
    average: Math.round(prices.reduce((a, b) => a + b, 0) / prices.length),
    high: Math.max(...prices),
    low: Math.min(...prices),
    volume: rows.length,
    changePct: rows.length >= 2 && first > 0 ? ((current - first) / first) * 100 : null,
    points: rows.map((r) => ({ at: r.at, price: r.price })),
    sufficient: rows.length >= 2,
  };
}

export interface MarketMover {
  cardId: string;
  name: string;
  rarity: RarityKey;
  changePct: number;
  volume: number;
  price: number;
}

export interface MarketOverview {
  topValue: Array<{ cardId: string; name: string; rarity: RarityKey; price: number; category: CategoryKey }>;
  mostSought: Array<{ cardId: string; name: string; rarity: RarityKey; demand: number; price: number }>;
  gainers: MarketMover[];
  losers: MarketMover[];
  mostTraded: Array<{ cardId: string; name: string; rarity: RarityKey; volume: number; price: number }>;
  volume24h: number;
  credits24h: number;
  trades24h: number;
  indexChangePct: number | null;
}

/**
 * Aggregates the *local* market. Every figure here is computed from trades that
 * were actually recorded in this browser profile.
 */
export function marketOverview(state: GameState, now = Date.now()): MarketOverview {
  const ctx = buildMarketContext(state);
  const window30 = now - 30 * 24 * 3600_000;
  const recent = state.marketTrades.filter((t) => t.at >= window30);

  const volumeByCard = new Map<string, number>();
  for (const t of recent) volumeByCard.set(t.cardId, (volumeByCard.get(t.cardId) ?? 0) + 1);

  const movers: MarketMover[] = [];
  for (const [cardId, volume] of volumeByCard) {
    const card = CARD_BY_ID.get(cardId);
    if (!card || volume < 2) continue;
    const stats = priceWindow(state.marketTrades, cardId, 7 * 24 * 3600_000, now);
    if (!stats.sufficient || stats.changePct === null) continue;
    movers.push({
      cardId,
      name: card.name,
      rarity: card.rarity,
      changePct: stats.changePct,
      volume,
      price: stats.current,
    });
  }
  movers.sort((a, b) => b.changePct - a.changePct);

  const topValue = CATALOG.map((card) => ({
    cardId: card.id,
    name: card.name,
    rarity: card.rarity,
    price: priceOf(card, ctx),
    category: card.category,
  }))
    .sort((a, b) => b.price - a.price)
    .slice(0, 8);

  const mostSought = Array.from(volumeByCard.entries())
    .map(([cardId, volume]) => {
      const card = CARD_BY_ID.get(cardId);
      if (!card) return null;
      return {
        cardId,
        name: card.name,
        rarity: card.rarity,
        demand: volume + (ctx.listingCounts.get(cardId) ?? 0) * 2,
        price: priceOf(card, ctx),
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.demand - a.demand)
    .slice(0, 8);

  const mostTraded = Array.from(volumeByCard.entries())
    .map(([cardId, volume]) => {
      const card = CARD_BY_ID.get(cardId);
      if (!card) return null;
      return { cardId, name: card.name, rarity: card.rarity, volume, price: priceOf(card, ctx) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => b.volume - a.volume)
    .slice(0, 8);

  const last24 = state.marketTrades.filter((t) => t.at >= now - 24 * 3600_000);
  const previous24 = state.marketTrades.filter(
    (t) => t.at >= now - 48 * 3600_000 && t.at < now - 24 * 3600_000,
  );
  const avg = (rows: MarketTrade[]) =>
    rows.length ? rows.reduce((sum, t) => sum + t.price, 0) / rows.length : 0;
  const avg24 = avg(last24);
  const avgPrev = avg(previous24);
  const indexChangePct =
    last24.length >= 2 && previous24.length >= 2 && avgPrev > 0
      ? ((avg24 - avgPrev) / avgPrev) * 100
      : null;

  return {
    topValue,
    mostSought,
    gainers: movers.slice(0, 6),
    losers: movers.slice(-6).reverse(),
    mostTraded,
    volume24h: last24.length,
    credits24h: last24.reduce((sum, t) => sum + t.price, 0),
    trades24h: last24.length,
    indexChangePct,
  };
}

export function cardTrend(
  state: GameState,
  cardId: string,
  windowMs: number | null,
  now = Date.now(),
): PriceWindowStats {
  return priceWindow(state.marketTrades, cardId, windowMs, now);
}

/** Rarity distribution of a list of card ids (used by pack reveal summaries). */
export function rarityCounts(cardIds: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const id of cardIds) {
    const card = CARD_BY_ID.get(id);
    if (!card) continue;
    out[card.rarity] = (out[card.rarity] ?? 0) + 1;
  }
  return out;
}
