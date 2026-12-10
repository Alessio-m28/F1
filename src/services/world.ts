import { CARD_BY_ID, CATALOG } from '../data/catalog';
import { RARITIES, RARITY_ORDER } from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import { clamp, hashString, seededRandom, uid } from '../utils/format';
import { buildMarketContext, netProceeds, priceOf } from './economy';
import { FRIEND_TRADE_RATIO, isFriend, STANDARD_TRADE_RATIO } from './friends';
import { notifySale } from './notifications';
import type {
  Auction,
  Collectors,
  GameState,
  Listing,
  MarketTrade,
  OwnedCard,
  TradeCardRef,
  TradeOffer,
} from './gameTypes';
import { accruePacks } from './packs';

/**
 * Local world simulation.
 *
 * The game has no mandatory account and no server, so other traders are
 * simulated collectors. Their activity is clearly labelled in the UI
 * ("collectionneurs simulés"). Everything they do — listings, sales, bids,
 * trades — goes through the same state transitions as the player's actions and
 * is recorded in the same price history. No price history is invented: an
 * empty market simply shows "données insuffisantes".
 */

export const COLLECTOR_PRESETS: Array<Omit<Collectors, 'inventory'>> = [
  { id: 'tifoso-88', name: 'Tifoso_88', color: '#DC0000', motto: 'Rossi per sempre.' },
  { id: 'grid-ghost', name: 'GridGhost', color: '#8b93a1', motto: 'Je collectionne les trajectoires.' },
  { id: 'apex-huntress', name: 'ApexHuntress', color: '#b06bff', motto: 'Late braking, late bidding.' },
  { id: 'boxbox-ben', name: 'BoxBox_Ben', color: '#47d16c', motto: 'Box box box… pour acheter.' },
  { id: 'silver-arrow', name: 'SilverArrow', color: '#c8ced8', motto: 'L\'argent ne rouille pas.' },
  { id: 'monaco-mick', name: 'MonacoMick', color: '#3d8bff', motto: 'Rascasse est à moi.' },
  { id: 'papaya-lou', name: 'PapayaLou', color: '#ff8000', motto: 'Papaya rules, papaya cards.' },
  { id: 'kimi-fan-4', name: 'KimiFan4Ever', color: '#7dd3fc', motto: 'Bwoah. Just collecting.' },
  { id: 'rain-master', name: 'RainMaster', color: '#4ce0d2', motto: 'Je roule mieux sous la pluie.' },
  { id: 'vintage-63', name: 'Vintage63', color: '#ffcc4d', motto: 'Avant l\'aileron, il y avait le courage.' },
];

const BY_RARITY = new Map<RarityKey, CardDef[]>();
for (const card of CATALOG) {
  const list = BY_RARITY.get(card.rarity) ?? [];
  list.push(card);
  BY_RARITY.set(card.rarity, list);
}

const NON_MEME = CATALOG.filter((c) => c.category !== 'meme');
export const MARKET_TARGET_LISTINGS = 72;
export const MARKET_TARGET_AUCTIONS = 12;

function randomCard(rng: () => number, rarity?: RarityKey): CardDef {
  const pool = (rarity ? BY_RARITY.get(rarity) : undefined) ?? NON_MEME;
  return pool[Math.floor(rng() * pool.length)];
}

function cardValue(state: GameState, cardId: string): number {
  const card = CARD_BY_ID.get(cardId);
  if (!card) return 0;
  return priceOf(card, buildMarketContext(state));
}

/* ------------------------------------------------------------------ worlds */

export function createCollectors(seed: number): Collectors[] {
  return COLLECTOR_PRESETS.map((preset, index) => {
    const rng = seededRandom(seed + index * 7919);
    const inventory: string[] = [];
    for (let i = 0; i < 14; i++) {
      inventory.push(randomCard(rng).id);
    }
    return { ...preset, inventory: Array.from(new Set(inventory)) };
  });
}

export function createListing(
  state: GameState,
  now: number,
  card: CardDef,
  seller: { id: string; name: string },
  rng: () => number,
): Listing {
  const value = priceOf(card, buildMarketContext(state));
  const price = Math.max(10, Math.round((value * (0.92 + rng() * 0.34)) / 5) * 5);
  return {
    id: uid('lst'),
    cardId: card.id,
    price,
    sellerId: seller.id,
    sellerName: seller.name,
    createdAt: now,
    expiresAt: now + (2 + Math.floor(rng() * 5)) * 24 * 3600_000,
    origin: seller.id === state.playerId ? 'player' : 'npc',
  };
}

export function createNpcAuction(state: GameState, now: number, rng: () => number): Auction {
  const collector = state.collectors[Math.floor(rng() * state.collectors.length)];
  const card = randomCard(rng, rng() < 0.35 ? 'legendary' : undefined);
  const value = priceOf(card, buildMarketContext(state));
  const startPrice = Math.max(10, Math.round((value * (0.55 + rng() * 0.25)) / 5) * 5);
  const endsAt = now + Math.round(2 + rng() * 20) * 3600_000;
  const auction: Auction = {
    id: uid('auc'),
    cardId: card.id,
    sellerId: collector.id,
    sellerName: collector.name,
    startPrice,
    buyoutPrice: Math.round((value * (1.45 + rng() * 0.3)) / 5) * 5,
    createdAt: now,
    endsAt,
    bids: [],
    origin: 'npc',
    settled: false,
  };
  const watchers = Math.floor(rng() * 3);
  for (let i = 0; i < watchers; i++) {
    const bidder = state.collectors[Math.floor(rng() * state.collectors.length)];
    if (bidder.id === auction.sellerId) continue;
    const amount = Math.round((startPrice * (1.03 + rng() * 0.16)) / 5) * 5;
    auction.bids.push({
      id: uid('bid'),
      bidderId: bidder.id,
      bidderName: bidder.name,
      amount,
      at: now - Math.floor(rng() * 3600_000),
    });
  }
  auction.bids.sort((a, b) => a.amount - b.amount);
  return auction;
}

/* ------------------------------------------------------------------ helpers */

function addActivity(
  state: GameState,
  kind: GameState['activity'][number]['kind'],
  text: string,
  extra: Partial<Pick<GameState['activity'][number], 'amount' | 'cardId'>> = {},
): void {
  state.activity.unshift({ id: uid('act'), at: Date.now(), kind, text, ...extra });
  state.activity = state.activity.slice(0, 60);
}

function recordTrade(
  state: GameState,
  cardId: string,
  price: number,
  buyerId: string,
  sellerId: string,
  channel: MarketTrade['channel'],
  at = Date.now(),
): void {
  const card = CARD_BY_ID.get(cardId);
  if (!card) return;
  state.marketTrades.push({
    id: uid('trd'),
    cardId,
    price,
    at,
    buyerId,
    sellerId,
    channel,
    rarity: card.rarity,
  });
  if (state.marketTrades.length > 5000) {
    state.marketTrades = state.marketTrades.slice(-5000);
  }
}

export function addOwnedCard(
  state: GameState,
  cardId: string,
  source: OwnedCard['source'],
  at = Date.now(),
  existingUid?: string,
  variant?: OwnedCard['variant'],
): OwnedCard {
  const owned: OwnedCard = {
    uid: existingUid ?? uid('own'),
    cardId,
    acquiredAt: at,
    source,
    favorite: false,
    ...(variant ? { variant } : {}),
  };
  state.collection.push(owned);
  state.stats.cardsObtained += 1;
  return owned;
}

export function removeOwnedCard(state: GameState, cardUid: string): OwnedCard | null {
  const index = state.collection.findIndex((c) => c.uid === cardUid);
  if (index === -1) return null;
  return state.collection.splice(index, 1)[0];
}

/** Every card instance currently committed to a listing, auction or trade. */
export function committedCardUids(state: GameState): Set<string> {
  const set = new Set<string>();
  for (const listing of state.listings) if (listing.cardUid) set.add(listing.cardUid);
  for (const auction of state.auctions) {
    if (auction.cardUid && !auction.settled) set.add(auction.cardUid);
  }
  for (const trade of state.trades) {
    if (trade.status === 'proposed') {
      for (const ref of trade.give) if (ref.cardUid) set.add(ref.cardUid);
    }
  }
  return set;
}

export function activeIncomingTrades(state: GameState): TradeOffer[] {
  return state.trades.filter((t) => t.direction === 'incoming' && t.status === 'proposed');
}

/* --------------------------------------------------------------- NPC trades */

export function createIncomingTrade(state: GameState, now: number, rng: () => number): TradeOffer | null {
  const committed = committedCardUids(state);
  const targets = state.collection.filter((c) => !committed.has(c.uid) && !c.favorite);
  if (targets.length === 0) return null;
  // Prefer trading for something the player actually values.
  targets.sort((a, b) => {
    const ca = CARD_BY_ID.get(a.cardId);
    const cb = CARD_BY_ID.get(b.cardId);
    return (cb ? RARITIES[cb.rarity].order : 0) - (ca ? RARITIES[ca.rarity].order : 0);
  });
  const target = targets[Math.floor(rng() * Math.min(targets.length, 6))];
  const targetCard = CARD_BY_ID.get(target.cardId);
  if (!targetCard) return null;
  const partner = state.collectors[Math.floor(rng() * state.collectors.length)];
  const targetValue = cardValue(state, target.cardId);

  const receive: TradeCardRef[] = [];
  let offerCredits = Math.round((targetValue * (0.45 + rng() * 0.15)) / 5) * 5;

  if (partner.inventory.length > 0 && rng() < 0.55) {
    const inventoryCards = partner.inventory
      .map((id) => CARD_BY_ID.get(id))
      .filter((c): c is CardDef => Boolean(c))
      .sort(
        (a, b) =>
          Math.abs(cardValue(state, a.id) - targetValue * 0.6) -
          Math.abs(cardValue(state, b.id) - targetValue * 0.6),
      );
    const sweetener = inventoryCards[0];
    if (sweetener) {
      receive.push({ cardId: sweetener.id, from: 'partner' });
      offerCredits = Math.max(0, offerCredits - Math.round(cardValue(state, sweetener.id) * 0.55));
    }
  }

  return {
    id: uid('trd'),
    partnerId: partner.id,
    partnerName: partner.name,
    partnerColor: partner.color,
    direction: 'incoming',
    status: 'proposed',
    createdAt: now,
    expiresAt: now + 48 * 3600_000,
    give: [{ cardId: target.cardId, cardUid: target.uid, from: 'player' }],
    receive,
    giveCredits: 0,
    receiveCredits: offerCredits,
    message: pickMessage(rng),
  };
}

const MESSAGES = [
  'Cette carte compléterait mon album. Intéressé ?',
  'Je propose un échange équitable, à toi de voir.',
  'Elle me manque depuis des mois. Dis-moi oui !',
  'Je peux ajouter des crédits si nécessaire.',
  'Un échange de collectionneur à collectionneur.',
];

function pickMessage(rng: () => number): string {
  return MESSAGES[Math.floor(rng() * MESSAGES.length)];
}

export interface TradeEvaluation {
  accepted: boolean;
  reason: string;
  offeredValue: number;
  requestedValue: number;
}

export function evaluateOutgoingTrade(state: GameState, trade: TradeOffer): TradeEvaluation {
  const given = trade.give.reduce((sum, ref) => sum + cardValue(state, ref.cardId), 0) + trade.giveCredits;
  const requested = trade.receive.reduce((sum, ref) => sum + cardValue(state, ref.cardId), 0) + trade.receiveCredits;
  const friend = isFriend(state, trade.partnerId);
  const ratio = friend ? FRIEND_TRADE_RATIO : STANDARD_TRADE_RATIO;
  const accepted = given >= requested * ratio && requested > 0;
  return {
    accepted,
    offeredValue: given,
    requestedValue: requested,
    reason: accepted
      ? friend
        ? 'Proposition acceptée : votre ami vous fait confiance.'
        : 'Proposition acceptée par le collectionneur.'
      : given < requested
        ? 'Votre offre est inférieure à la valeur demandée.'
        : 'Le collectionneur préfère conserver cette carte.',
  };
}

/**
 * Applies an accepted trade atomically. Returns false (and changes nothing) if
 * ownership or inventory changed since the offer was created.
 */
export function applyTrade(state: GameState, trade: TradeOffer): { ok: boolean; error?: string } {
  const partner = state.collectors.find((c) => c.id === trade.partnerId);
  if (!partner) return { ok: false, error: 'Collectionneur introuvable.' };

  for (const ref of trade.give) {
    if (!ref.cardUid || !state.collection.some((c) => c.uid === ref.cardUid)) {
      return { ok: false, error: 'Une carte proposée n\'est plus dans votre collection.' };
    }
  }
  for (const ref of trade.receive) {
    if (!partner.inventory.includes(ref.cardId)) {
      return { ok: false, error: `${partner.name} ne possède plus cette carte.` };
    }
  }
  if (trade.giveCredits > state.credits) {
    return { ok: false, error: 'Solde F1C insuffisant pour cet échange.' };
  }

  const givenCardIds: string[] = [];
  for (const ref of trade.give) {
    if (ref.cardUid) {
      removeOwnedCard(state, ref.cardUid);
      givenCardIds.push(ref.cardId);
      recordTrade(state, ref.cardId, cardValue(state, ref.cardId), trade.partnerId, state.playerId, 'trade');
    }
  }
  for (const ref of trade.receive) {
    addOwnedCard(state, ref.cardId, 'trade');
    partner.inventory = partner.inventory.filter((id) => id !== ref.cardId);
    recordTrade(state, ref.cardId, cardValue(state, ref.cardId), state.playerId, trade.partnerId, 'trade');
  }
  partner.inventory.push(...givenCardIds);

  state.credits += trade.receiveCredits - trade.giveCredits;
  state.stats.creditsEarned += trade.receiveCredits;
  state.stats.creditsSpent += trade.giveCredits;
  state.stats.tradesCompleted += 1;
  trade.status = 'settled';
  trade.respondedAt = Date.now();
  addActivity(
    state,
    'trade',
    `Échange conclu avec ${partner.name} : ${trade.give.length} carte(s) cédée(s), ${trade.receive.length} reçue(s).`,
    { amount: trade.receiveCredits - trade.giveCredits },
  );
  return { ok: true };
}

/* ---------------------------------------------------------------- auctions */

/**
 * Chance that a collector buys a listing at `price`, from the card's local
 * value. Fair prices sell fast, speculative prices mostly wait.
 */
function npcBuyChance(price: number, value: number): number {
  const ratio = price / Math.max(1, value);
  if (ratio <= 0.9) return 0.75;
  if (ratio <= 1.1) return 0.55;
  if (ratio <= 1.35) return 0.3;
  if (ratio <= 1.7) return 0.13;
  if (ratio <= 2.2) return 0.05;
  return 0.015;
}

/**
 * A collector pays the buyout price of a player auction and takes the card at
 * once. The seller is paid the net proceeds, like a normal sale.
 */
function npcBuyoutAuction(state: GameState, auction: Auction, now: number, rng: () => number): boolean {
  if (!auction.buyoutPrice) return false;
  const pool = state.collectors.filter((c) => c.id !== auction.sellerId);
  if (pool.length === 0) return false;
  const buyer = pool[Math.floor(rng() * pool.length)];
  const amount = auction.buyoutPrice;
  auction.bids.push({ id: uid('bid'), bidderId: buyer.id, bidderName: buyer.name, amount, at: now });
  auction.settled = true;
  auction.winnerId = buyer.id;
  auction.winnerName = buyer.name;
  auction.finalPrice = amount;
  buyer.inventory.push(auction.cardId);
  const proceeds = netProceeds(amount);
  state.credits = Number.isFinite(state.credits) ? state.credits + proceeds : state.credits;
  state.stats.creditsEarned += proceeds;
  state.stats.sales += 1;
  const card = CARD_BY_ID.get(auction.cardId);
  addActivity(
    state,
    'auction',
    `${buyer.name} a acheté immédiatement ${card?.name ?? 'votre lot'} pour ${amount} F1C (net ${proceeds} F1C).`,
    { amount: proceeds, cardId: auction.cardId },
  );
  notifySale(state, {
    cardId: auction.cardId,
    buyerName: buyer.name,
    price: amount,
    proceeds,
    channel: 'auction',
  }, now);
  recordTrade(state, auction.cardId, amount, buyer.id, auction.sellerId, 'auction', now);
  return true;
}

export function settleAuctions(state: GameState, now: number): void {
  for (const auction of state.auctions) {
    if (auction.settled || auction.endsAt > now) continue;
    const bids = [...auction.bids].sort((a, b) => b.amount - a.amount);
    const top = bids[0];
    auction.settled = true;

    if (!top) {
      if (auction.origin === 'player' && auction.cardUid) {
        addOwnedCard(state, auction.cardId, 'auction', now, auction.cardUid);
        addActivity(state, 'auction', `Enchère terminée sans offre : ${auction.cardId} vous est restituée.`);
      }
      continue;
    }

    auction.winnerId = top.bidderId;
    auction.winnerName = top.bidderName;
    auction.finalPrice = top.amount;

    const playerBid = bids.find((b) => b.bidderId === state.playerId);
    if (playerBid && top.bidderId !== state.playerId) {
      state.credits += playerBid.amount;
      addActivity(state, 'auction', `Vous avez été surenchéri : ${playerBid.amount} F1C remboursés.`, {
        amount: playerBid.amount,
      });
    }

    if (top.bidderId === state.playerId) {
      addOwnedCard(state, auction.cardId, 'auction', now);
      state.stats.auctionsWon += 1;
      state.stats.creditsSpent += top.amount;
      const card = CARD_BY_ID.get(auction.cardId);
      addActivity(state, 'auction', `Enchère remportée : ${card?.name ?? auction.cardId}.`, {
        amount: -top.amount,
        cardId: auction.cardId,
      });
    }

    if (auction.origin === 'player') {
      const proceeds = netProceeds(top.amount);
      state.credits += proceeds;
      state.stats.creditsEarned += proceeds;
      state.stats.sales += 1;
      addActivity(state, 'auction', `Votre enchère est vendue ${top.amount} F1C (net ${proceeds} F1C).`, {
        amount: proceeds,
      });
      notifySale(state, {
        cardId: auction.cardId,
        buyerName: top.bidderName,
        price: top.amount,
        proceeds,
        channel: 'auction',
      }, auction.endsAt);
    }

    recordTrade(
      state,
      auction.cardId,
      top.amount,
      top.bidderId,
      auction.sellerId,
      'auction',
      auction.endsAt,
    );
  }
}

/* -------------------------------------------------------------------- world */

export interface WorldTickResult {
  state: GameState;
  changed: boolean;
}

/**
 * Advances the simulated world: free-pack accrual, market churn, auction bids
 * and settlement, partner answers to outgoing trades. Safe to call often.
 */
export function advanceWorld(state: GameState, now: number): WorldTickResult {
  const draft: GameState = {
    ...state,
    collection: [...state.collection],
    collectors: state.collectors.map((c) => ({ ...c, inventory: [...c.inventory] })),
    listings: [...state.listings],
    auctions: state.auctions.map((a) => ({ ...a, bids: [...a.bids] })),
    trades: state.trades.map((t) => ({ ...t })),
    marketTrades: [...state.marketTrades],
    activity: [...state.activity],
    notifications: [...state.notifications],
    stats: { ...state.stats },
    openedPacks: [...state.openedPacks],
    packs: state.packs,
    friends: state.friends.map((friend) => ({ ...friend })),
  };

  let changed = false;

  // Clock moving backwards (timezone/DST/manual change): re-anchor safely.
  if (draft.packs.lastTick > now) {
    draft.packs = { ...draft.packs, lastTick: now };
    changed = true;
  }
  const packs = accruePacks(draft.packs, now);
  if (packs.available !== draft.packs.available) {
    draft.packs = packs;
    changed = true;
    addActivity(draft, 'system', `Nouveau booster disponible (${packs.available}/20).`);
  } else if (packs.lastTick !== draft.packs.lastTick) {
    draft.packs = packs;
  }

  // Expire stale offers.
  for (const trade of draft.trades) {
    if (trade.status === 'proposed' && trade.expiresAt <= now) {
      trade.status = 'expired';
      changed = true;
    }
  }

  // Partner answers to outgoing proposals.
  for (const trade of draft.trades) {
    if (trade.direction === 'outgoing' && trade.status === 'proposed' && trade.respondAt && trade.respondAt <= now) {
      const evaluation = evaluateOutgoingTrade(draft, trade);
      trade.respondedAt = now;
      if (evaluation.accepted) {
        const result = applyTrade(draft, trade);
        if (!result.ok) {
          trade.status = 'declined';
          trade.declineReason = result.error;
        }
      } else {
        trade.status = 'declined';
        trade.declineReason = evaluation.reason;
      }
      changed = true;
      addActivity(
        draft,
        'trade',
        evaluation.accepted
          ? `${trade.partnerName} a accepté votre proposition d'échange.`
          : `${trade.partnerName} a refusé votre proposition.`,
      );
    }
  }

  // Auction settlement.
  const activeBefore = draft.auctions.filter((a) => !a.settled).length;
  settleAuctions(draft, now);
  if (draft.auctions.filter((a) => !a.settled).length !== activeBefore) changed = true;

  // Market churn is throttled so rapid navigation cannot flood the market.
  const sinceMarket = now - draft.lastMarketTick;
  if (sinceMarket >= 45_000) {
    const rng = seededRandom(hashString(`${draft.playerId}:${Math.floor(now / 45_000)}`));
    draft.lastMarketTick = now;
    changed = true;

    // Expired listings are removed; the card is simply relisted by its owner.
    const beforeCount = draft.listings.length;
    draft.listings = draft.listings.filter((l) => l.expiresAt > now);
    if (draft.listings.length !== beforeCount) changed = true;

    // Collector-to-collector sales feed the real local price history.
    const npcListings = draft.listings.filter((l) => l.origin === 'npc');
    if (npcListings.length > 0 && rng() < 0.85) {
      const sold = npcListings[Math.floor(rng() * npcListings.length)];
      const buyer = draft.collectors[Math.floor(rng() * draft.collectors.length)];
      if (buyer && buyer.id !== sold.sellerId) {
        draft.listings = draft.listings.filter((l) => l.id !== sold.id);
        recordTrade(draft, sold.cardId, sold.price, buyer.id, sold.sellerId, 'npc-market', now);
        const card = CARD_BY_ID.get(sold.cardId);
        addActivity(draft, 'market', `${buyer.name} a acheté ${card?.name ?? 'une carte'} à ${sold.sellerName} pour ${sold.price} F1C.`, {
          amount: sold.price,
          cardId: sold.cardId,
        });
      }
    }
    if (npcListings.length > 1 && rng() < 0.35) {
      const sold = npcListings[Math.floor(rng() * npcListings.length)];
      const buyer = draft.collectors[Math.floor(rng() * draft.collectors.length)];
      if (buyer && buyer.id !== sold.sellerId) {
        draft.listings = draft.listings.filter((l) => l.id !== sold.id);
        recordTrade(draft, sold.cardId, sold.price, buyer.id, sold.sellerId, 'npc-market', now);
      }
    }

    // Collectors buy the player's listings too, preferring the fair prices
    // and the cards they do not own yet. One sale per tick keeps the feed calm.
    const playerListings = draft.listings.filter(
      (l) => l.origin === 'player' && l.cardUid && now - l.createdAt >= 45_000,
    );
    if (playerListings.length > 0) {
      const scored = playerListings
        .map((listing) => ({ listing, value: cardValue(draft, listing.cardId) }))
        .sort(
          (a, b) =>
            a.listing.price / Math.max(1, a.value) - b.listing.price / Math.max(1, b.value),
        );
      for (const { listing, value } of scored) {
        if (rng() > npcBuyChance(listing.price, value)) continue;
        const candidates = draft.collectors.filter(
          (c) => c.id !== listing.sellerId && !c.inventory.includes(listing.cardId),
        );
        const fallback = draft.collectors.filter((c) => c.id !== listing.sellerId);
        const pool = candidates.length > 0 ? candidates : fallback;
        if (pool.length === 0) continue;
        const buyer = pool[Math.floor(rng() * pool.length)];
        const owned = listing.cardUid ? removeOwnedCard(draft, listing.cardUid) : null;
        draft.listings = draft.listings.filter((l) => l.id !== listing.id);
        changed = true;
        if (!owned) break;
        buyer.inventory.push(listing.cardId);
        const proceeds = netProceeds(listing.price);
        draft.credits = Number.isFinite(draft.credits) ? draft.credits + proceeds : draft.credits;
        draft.stats.creditsEarned += proceeds;
        draft.stats.sales += 1;
        const card = CARD_BY_ID.get(listing.cardId);
        recordTrade(draft, listing.cardId, listing.price, buyer.id, draft.playerId, 'market', now);
        addActivity(
          draft,
          'market',
          `${buyer.name} a acheté ${card?.name ?? 'votre carte'} pour ${listing.price} F1C (net ${proceeds} F1C).`,
          { amount: proceeds, cardId: listing.cardId },
        );
        notifySale(draft, {
          cardId: listing.cardId,
          buyerName: buyer.name,
          price: listing.price,
          proceeds,
          channel: 'listing',
        }, now);
        break;
      }
    }

    // Restock to keep the marketplace liquid.
    const npcCount = draft.listings.filter((l) => l.origin === 'npc').length;
    const toAdd = Math.max(0, Math.min(8, MARKET_TARGET_LISTINGS - npcCount));
    for (let i = 0; i < toAdd; i++) {
      const collector = draft.collectors[Math.floor(rng() * draft.collectors.length)];
      const ownedByCollector = collector.inventory.length ? collector.inventory : [randomCard(rng).id];
      const cardId = ownedByCollector[Math.floor(rng() * ownedByCollector.length)];
      const card = CARD_BY_ID.get(cardId);
      if (!card) continue;
      draft.listings.push(createListing(draft, now, card, { id: collector.id, name: collector.name }, rng));
    }

    // Auctions: NPC bids on live lots + new lots to keep the board full.
    for (const auction of draft.auctions) {
      if (auction.settled || auction.endsAt <= now) continue;
      // A collector may take a player's lot at the buyout price at any time.
      if (auction.origin === 'player' && auction.buyoutPrice && now - auction.createdAt >= 5 * 60_000) {
        const buyoutRng = seededRandom(hashString(`buyout:${auction.id}:${Math.floor(now / 45_000)}`));
        if (buyoutRng() < 0.12 && npcBuyoutAuction(draft, auction, now, buyoutRng)) {
          changed = true;
          continue;
        }
      }
      const bidRng = seededRandom(hashString(`${auction.id}:${Math.floor(now / 60_000)}`));
      if (bidRng() > 0.5) continue;
      const top = [...auction.bids].sort((a, b) => b.amount - a.amount)[0];
      if (auction.origin === 'player' && top?.bidderId === draft.playerId && bidRng() < 0.3) continue;
      const bidder = draft.collectors[Math.floor(bidRng() * draft.collectors.length)];
      if (!bidder || bidder.id === auction.sellerId) continue;
      if (top && top.bidderId === bidder.id) continue;
      const base = top ? top.amount : auction.startPrice;
      let amount = Math.round((base * (1.03 + bidRng() * 0.09)) / 5) * 5;
      if (auction.buyoutPrice && amount >= auction.buyoutPrice) {
        amount = auction.buyoutPrice;
      }
      if (top && amount <= top.amount) continue;
      auction.bids.push({
        id: uid('bid'),
        bidderId: bidder.id,
        bidderName: bidder.name,
        amount,
        at: now,
      });
      changed = true;
    }

    const activeAuctions = draft.auctions.filter((a) => !a.settled).length;
    if (activeAuctions < MARKET_TARGET_AUCTIONS) {
      draft.auctions.push(createNpcAuction(draft, now, rng));
      changed = true;
    }

    // Keep one or two live proposals on the table.
    if (activeIncomingTrades(draft).length < 2) {
      const lastIncoming = draft.trades
        .filter((t) => t.direction === 'incoming')
        .reduce((max, t) => Math.max(max, t.createdAt), 0);
      if (now - lastIncoming > 3 * 60_000) {
        const offer = createIncomingTrade(draft, now, rng);
        if (offer) {
          draft.trades.unshift(offer);
          changed = true;
        }
      }
    }
  }

  // Keep history bounded.
  if (draft.trades.length > 80) {
    draft.trades = draft.trades.slice(0, 80);
    changed = true;
  }
  if (draft.activity.length > 60) {
    draft.activity = draft.activity.slice(0, 60);
  }

  draft.lastSeenAt = now;
  return { state: draft, changed };
}

export { addActivity, recordTrade, cardValue, randomCard };

export function publicPriceLabel(value: number): string {
  return `${clamp(Math.round(value), 0, Number.MAX_SAFE_INTEGER).toLocaleString('fr-FR')} F1C`;
}

export function rarityLabel(rarity: RarityKey): string {
  return RARITIES[rarity].label;
}

export function rarityFeatureCards(rarity: RarityKey): CardDef[] {
  return (BY_RARITY.get(rarity) ?? []).slice(0, 12);
}

export { RARITY_ORDER };
