import { CARD_BY_ID } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { CardDef } from '../data/types';
import { hashString } from '../utils/format';
import { priceOf, type CardMarketContext } from './economy';
import type { Collectors, FriendLink, GameState } from './gameTypes';

/**
 * Friends are local relationships with the game's simulated collectors.
 * There is no account system: the circle is saved with the collection and
 * presence is deterministic, clearly labelled as simulated in the UI.
 */

export const FRIEND_CODE_PREFIX = 'F1';

/**
 * Stable, shareable player code derived from the local player id. Two players
 * can add each other by typing this code; no account or server is involved.
 */
export function friendCode(playerId: string, createdAt = 0): string {
  // `playerId` is the same on every install ('local-player'), so the creation
  // timestamp is what makes two piles of cards distinguishable.
  const body = hashString(`friend-code:${playerId}:${createdAt}`)
    .toString(36)
    .toUpperCase()
    .padStart(6, '0')
    .slice(-6);
  return `${FRIEND_CODE_PREFIX}-${body}`;
}

/** Accepts `F1-ABC123`, `f1 abc123`, `abc123` and returns `F1-ABC123`. */
export function normalizeFriendCode(raw: string): string | null {
  const cleaned = raw.trim().toUpperCase().replace(/[\s_]+/g, '-').replace(/-+/g, '-');
  const match = cleaned.match(/^(?:F1-?)?([A-Z0-9]{4,10})$/);
  return match ? `${FRIEND_CODE_PREFIX}-${match[1]}` : null;
}

/** A friend added by code instead of a simulated collector profile. */
export function isRealFriend(friend: FriendLink): boolean {
  return typeof friend.code === 'string' && friend.code.length > 0;
}

export const FRIEND_TRADE_RATIO = 0.97;
export const STANDARD_TRADE_RATIO = 1.03;

const PRESENCE_WINDOW = 5 * 60_000;

export type FriendPresence = 'online' | 'away' | 'offline';

export const FRIEND_PRESENCE: Record<FriendPresence, { label: string; detail: string; color: string }> = {
  online: { label: 'En ligne', detail: 'Actif dans le paddock', color: '#47d16c' },
  away: { label: 'Absent', detail: 'De retour bientôt', color: '#ffcc4d' },
  offline: { label: 'Hors ligne', detail: 'Dans le garage', color: '#6f7887' },
};

const FRIEND_TITLES = [
  'Chasseur de raretés',
  'Gardien du garage',
  'Archiviste du paddock',
  'Négociateur de grille',
  'Collectionneur de livrées',
  'Mémoire des circuits',
];

export function isFriend(state: GameState, collectorId: string): boolean {
  return state.friends.some((friend) => friend.collectorId === collectorId);
}

/** Deterministic, slowly changing presence for a simulated collector. */
export function friendPresence(collectorId: string, now = Date.now()): FriendPresence {
  const slot = Math.floor(now / PRESENCE_WINDOW);
  const roll = hashString(`${collectorId}:presence:${slot}`) % 100;
  if (roll < 58) return 'online';
  if (roll < 78) return 'away';
  return 'offline';
}

export function collectorTitle(collector: Collectors): string {
  return FRIEND_TITLES[hashString(`${collector.id}:title`) % FRIEND_TITLES.length];
}

/** De-duplicated cards in a collector's inventory. */
export function collectorUniqueCards(collector: Collectors): CardDef[] {
  const seen = new Set<string>();
  const cards: CardDef[] = [];
  for (const cardId of collector.inventory) {
    if (seen.has(cardId)) continue;
    const card = CARD_BY_ID.get(cardId);
    if (!card) continue;
    seen.add(cardId);
    cards.push(card);
  }
  return cards;
}

export function collectorShowcase(collector: Collectors, limit = 4): CardDef[] {
  return collectorUniqueCards(collector)
    .sort((a, b) => {
      const byRarity = RARITIES[b.rarity].order - RARITIES[a.rarity].order;
      return byRarity !== 0 ? byRarity : b.baseValue - a.baseValue;
    })
    .slice(0, limit);
}

export function collectorValue(collector: Collectors, ctx: CardMarketContext): number {
  return Math.round(
    collectorUniqueCards(collector).reduce((sum, card) => sum + priceOf(card, ctx), 0),
  );
}
