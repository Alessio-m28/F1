import { CATALOG, CARD_BY_ID, CATEGORY_LABEL_PLURAL, CATEGORY_ORDER, CHAMPIONSHIP_YEARS } from '../data/catalog';
import { RARITIES, RARITY_ORDER, byRarityDesc } from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import { CARD_VARIANTS, type VariantKey } from '../data/variants';
import { drivers } from '../data/drivers';
import { duplicateBuybackPrice, type CardMarketContext } from './economy';
import type { GameState, OwnedCard } from './gameTypes';
import { committedCardUids } from './world';

/** Finish order, reused to keep the rarest copy when a card has several. */
const VARIANT_RANK = new Map(CARD_VARIANTS.map((variant, index) => [variant.key, index]));

/** Collection analytics and progression goals. */

export interface UniqueEntry {
  card: CardDef;
  count: number;
  favorite: boolean;
  firstUid: string;
  acquiredAt: number;
}

export function uniqueOwned(state: GameState): Map<string, UniqueEntry> {
  const map = new Map<string, UniqueEntry>();
  for (const owned of state.collection) {
    const card = CARD_BY_ID.get(owned.cardId);
    if (!card) continue;
    const existing = map.get(owned.cardId);
    if (existing) {
      existing.count += 1;
      existing.favorite = existing.favorite || owned.favorite;
    } else {
      map.set(owned.cardId, {
        card,
        count: 1,
        favorite: owned.favorite,
        firstUid: owned.uid,
        acquiredAt: owned.acquiredAt,
      });
    }
  }
  return map;
}

export function ownedCardIds(state: GameState): Set<string> {
  return new Set(state.collection.map((c) => c.cardId));
}

/**
 * The rarest finish owned for each card id. The catalog and the album show one
 * tile per card, so they carry the best copy the player has.
 */
export function bestOwnedVariants(collection: OwnedCard[]): Map<string, VariantKey> {
  const best = new Map<string, VariantKey>();
  for (const owned of collection) {
    if (!owned.variant) continue;
    const rank = VARIANT_RANK.get(owned.variant) ?? -1;
    const current = best.get(owned.cardId);
    if (!current || rank > (VARIANT_RANK.get(current) ?? -1)) best.set(owned.cardId, owned.variant);
  }
  return best;
}

export interface DuplicateSaleGroup {
  card: CardDef;
  /** Total copies owned, including protected ones. */
  owned: number;
  /** Extra copies that can be sold right now. */
  sellable: number;
  uids: string[];
  unitPrice: number;
  total: number;
}

/**
 * Extra copies that can be liquidated without breaking the collection:
 * one free copy of every card is always kept, favourites and copies engaged
 * in a listing, auction or trade are never touched.
 */
export function duplicateSaleGroups(state: GameState, ctx: CardMarketContext): DuplicateSaleGroup[] {
  const committed = committedCardUids(state);
  const byCard = new Map<string, OwnedCard[]>();
  for (const owned of state.collection) {
    const list = byCard.get(owned.cardId) ?? [];
    list.push(owned);
    byCard.set(owned.cardId, list);
  }

  const groups: DuplicateSaleGroup[] = [];
  for (const [cardId, copies] of byCard) {
    const card = CARD_BY_ID.get(cardId);
    if (!card) continue;
    const free = copies.filter((copy) => !committed.has(copy.uid));
    if (free.length < 2) continue;
    const keeper = free.find((copy) => copy.favorite) ?? free[0];
    const sellable = free.filter((copy) => copy.uid !== keeper.uid && !copy.favorite);
    if (sellable.length === 0) continue;
    const unitPrice = duplicateBuybackPrice(card, ctx);
    groups.push({
      card,
      owned: copies.length,
      sellable: sellable.length,
      uids: sellable.map((copy) => copy.uid),
      unitPrice,
      total: unitPrice * sellable.length,
    });
  }

  return groups.sort((a, b) => b.total - a.total || byRarityDesc(a.card, b.card));
}

export interface CatalogCompletion {
  unique: number;
  total: number;
  pct: number;
  byCategory: Array<{ category: string; owned: number; total: number; pct: number }>;
  byRarity: Array<{ rarity: RarityKey; owned: number; total: number; pct: number; color: string }>;
  duplicates: number;
}

export function completion(state: GameState): CatalogCompletion {
  const owned = ownedCardIds(state);
  const total = CATALOG.length;
  const unique = owned.size;
  return {
    unique,
    total,
    pct: total ? unique / total : 0,
    duplicates: state.collection.length - unique,
    byCategory: CATEGORY_ORDER.map((category) => {
      const pool = CATALOG.filter((c) => c.category === category);
      const have = pool.filter((c) => owned.has(c.id)).length;
      return {
        category: CATEGORY_LABEL_PLURAL[category],
        owned: have,
        total: pool.length,
        pct: pool.length ? have / pool.length : 0,
      };
    }),
    byRarity: RARITY_ORDER.map((rarity) => {
      const pool = CATALOG.filter((c) => c.rarity === rarity);
      const have = pool.filter((c) => owned.has(c.id)).length;
      return {
        rarity,
        owned: have,
        total: pool.length,
        pct: pool.length ? have / pool.length : 0,
        color: RARITIES[rarity].color,
      };
    }),
  };
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  current: number;
  total: number;
  to: string;
  accent: string;
}

/** Collection objectives requested in the brief. */
export function buildGoals(state: GameState): Goal[] {
  const owned = ownedCardIds(state);
  const countOwned = (pool: CardDef[]) => pool.filter((c) => owned.has(c.id)).length;

  const ferrari = CATALOG.filter((c) => c.tags.includes('Ferrari'));
  const iconic = CATALOG.filter((c) => c.rarity === 'iconic');
  const memes = CATALOG.filter((c) => c.category === 'meme');
  const season2021 = CATALOG.filter((c) => c.year === 2021);
  const championDrivers = CATALOG.filter((c) => c.category === 'driver' && c.tags.includes('world-champion'));

  const champions = drivers.filter((d) => d.championships > 0);
  const championsOwned = champions.filter((d) =>
    CATALOG.some((c) => c.category === 'driver' && c.refId === d.id && owned.has(c.id)),
  ).length;

  return [
    {
      id: 'ferrari',
      title: 'La Scuderia complète',
      description: 'Réunir toutes les cartes liées à Ferrari, de la 500 F2 à la SF-25.',
      current: countOwned(ferrari),
      total: ferrari.length,
      to: '/collection?q=Ferrari',
      accent: '#DC0000',
    },
    {
      id: 'champions',
      title: 'Tous les champions du monde',
      description: `Posséder au moins une carte pour chacun des ${champions.length} champions du monde.`,
      current: championsOwned,
      total: champions.length,
      to: '/hall',
      accent: '#ffcc4d',
    },
    {
      id: 'season-2021',
      title: 'Saison 2021',
      description: `La saison du titre de Verstappen : ${CHAMPIONSHIP_YEARS.filter((c) => c.year === 2021).length} carte(s) de champion.`,
      current: countOwned(season2021),
      total: Math.max(1, season2021.length),
      to: '/collection?q=2021',
      accent: '#3d8bff',
    },
    {
      id: 'iconic',
      title: 'Le cercle iconique',
      description: 'Obtenir toutes les cartes iconiques, la rareté holographique ultime.',
      current: countOwned(iconic),
      total: iconic.length,
      to: '/collection?rarity=iconic',
      accent: '#eaf4ff',
    },
    {
      id: 'memes',
      title: 'Compléter la Meme Collection',
      description: 'Toute la culture du paddock, du GP2 Engine au BWOAH.',
      current: countOwned(memes),
      total: memes.length,
      to: '/memes',
      accent: '#47d16c',
    },
    {
      id: 'champion-cards',
      title: 'Galerie des champions',
      description: 'Rassembler les éditions World Champion de chaque pilote titré.',
      current: countOwned(championDrivers),
      total: championDrivers.length,
      to: '/hall',
      accent: '#b06bff',
    },
  ];
}
