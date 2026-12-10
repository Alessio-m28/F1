import { CARD_BY_ID } from '../data/catalog';
import { APP_VERSION, CHANGELOG } from '../data/changelog';
import { PACK_TIMER } from '../data/packs';
import { formatCredits, uid } from '../utils/format';
import type { AppNotification, GameState, Listing } from './gameTypes';

/**
 * Local notification triggers.
 *
 * The game has no server: saves live in each player's browser. A "broadcast"
 * therefore happens when a save is loaded or mutated — every returning player
 * gets the update notice on their first launch after a release, and the
 * 20/20 reserve notice the moment the timer fills. Messages are stored in the
 * save so they survive a reload and can be read from the bell.
 *
 * Market watches work the same way: the save holds the followed cards, and a
 * listing that has not been announced yet creates one message with its price.
 */

const MAX_NOTIFICATIONS = 40;
/** Old listing ids are dropped: the market only keeps a few dozen offers. */
const MAX_WATCH_HISTORY = 300;

function push(state: GameState, notification: AppNotification): void {
  state.notifications = [notification, ...state.notifications].slice(0, MAX_NOTIFICATIONS);
}

export interface SaleNotificationInput {
  cardId: string;
  buyerName: string;
  /** Price paid by the buyer, in F1C. */
  price: number;
  /** Credits the player receives after the market fee. */
  proceeds: number;
  channel: 'listing' | 'auction';
}

/**
 * Tells the player that a collector bought one of their cards. Called by the
 * simulated world the moment a listing or an auction is sold, so the message
 * also reaches the phone through the notification centre.
 */
export function notifySale(state: GameState, sale: SaleNotificationInput, now = Date.now()): void {
  const card = CARD_BY_ID.get(sale.cardId);
  if (!card) return;
  const where = sale.channel === 'auction' ? 'à votre enchère' : 'au marché';
  push(state, {
    id: uid('ntf'),
    kind: 'sale',
    title: `Vente : ${card.name}`,
    body: `${sale.buyerName} a acheté votre carte ${where} pour ${formatCredits(sale.price)}. Net ${formatCredits(sale.proceeds)} sur votre solde.`,
    at: now,
    read: false,
    cardId: card.id,
  });
}

/**
 * One message per watched card, with the cheapest new offer. Each current
 * listing is then marked as announced so the same offer never repeats.
 */
function withMarketAlerts(state: GameState, now: number): GameState {
  const watchedIds = state.watchedCards ?? [];
  if (watchedIds.length === 0) return state;
  const watched = new Set(watchedIds);
  const known = new Set(state.watchedListings ?? []);
  const fresh = state.listings.filter(
    (listing) => listing.origin !== 'player' && watched.has(listing.cardId) && !known.has(listing.id),
  );
  if (fresh.length === 0) return state;

  const cheapest = new Map<string, Listing>();
  for (const listing of fresh) {
    const current = cheapest.get(listing.cardId);
    if (!current || listing.price < current.price) cheapest.set(listing.cardId, listing);
  }

  const next: GameState = {
    ...state,
    notifications: [...state.notifications],
    watchedListings: [...(state.watchedListings ?? [])],
  };

  for (const listing of cheapest.values()) {
    const card = CARD_BY_ID.get(listing.cardId);
    if (!card) continue;
    push(next, {
      id: uid('ntf'),
      kind: 'market-watch',
      title: `${card.name} est au marché`,
      body: `${formatCredits(listing.price)} · vendeur ${listing.sellerName}. Appuyez pour ouvrir la carte.`,
      at: now,
      read: false,
      cardId: card.id,
    });
  }

  const announced = state.listings
    .filter((listing) => watched.has(listing.cardId))
    .map((listing) => listing.id);
  next.watchedListings = Array.from(new Set([...next.watchedListings, ...announced])).slice(-MAX_WATCH_HISTORY);
  return next;
}

/**
 * Adds the pending update / full-reserve / market-watch messages. Returns the
 * original state when there is nothing to do so the store can skip a render
 * and a save.
 */
export function withNotifications(state: GameState, now = Date.now()): GameState {
  const versionChanged = state.lastVersion !== APP_VERSION;
  const full = state.packs.available >= PACK_TIMER.maxAvailable;
  const needsFullNotice = full && state.packsFullNotified !== true;
  const needsFlagReset = !full && state.packsFullNotified === true;

  let next: GameState = state;
  if (versionChanged || needsFullNotice || needsFlagReset) {
    next = { ...state, notifications: [...state.notifications] };

    if (versionChanged) {
      const alreadyNotified = state.notifications.some(
        (entry) => entry.kind === 'update' && entry.version === APP_VERSION,
      );
      if (!alreadyNotified) {
        const latest = CHANGELOG[0];
        push(next, {
          id: uid('ntf'),
          kind: 'update',
          title: `Mise à jour ${APP_VERSION} publiée`,
          body: latest ? `${latest.title} — ${latest.summary}` : 'Une nouvelle version du jeu est disponible.',
          at: now,
          read: false,
          version: APP_VERSION,
        });
      }
      next.lastVersion = APP_VERSION;
    }

    if (needsFullNotice) {
      push(next, {
        id: uid('ntf'),
        kind: 'packs-full',
        title: 'Réserve de boosters pleine',
        body: `Vos ${PACK_TIMER.maxAvailable} boosters gratuits sont disponibles. Ouvrez-en un pour relancer le compteur.`,
        at: now,
        read: false,
      });
      next.packsFullNotified = true;
    } else if (needsFlagReset) {
      next.packsFullNotified = false;
    }
  }

  return withMarketAlerts(next, now);
}

export function unreadNotifications(state: GameState): number {
  return state.notifications.reduce((total, entry) => total + (entry.read ? 0 : 1), 0);
}
