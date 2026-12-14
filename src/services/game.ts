import { CATALOG, CARD_BY_ID } from '../data/catalog';
import { APP_VERSION } from '../data/changelog';
import { PACK_BULK_LIMIT, PACKS, PACK_TIMER, type PackId } from '../data/packs';
import type { CardDef } from '../data/types';
import { isVariantKey, rollVariant, type VariantKey } from '../data/variants';
import { formatCredits, hashString, safeJsonParse, uid } from '../utils/format';
import { cardEligibleForPack } from '../data/catalog';
import {
  MAX_PLAYER_LISTINGS,
  MIN_PRICE,
  MAX_PRICE,
  SALE_FEE_RATE,
  buildMarketContext,
  netProceeds,
} from './economy';
import {
  SAVE_VERSION,
  type AppNotification,
  type Collectors,
  type FriendLink,
  type GameState,
  type Listing,
  type MissionScope,
  type OwnedCard,
  type PlayerStats,
  type TradeOffer,
  type TradeStatus,
} from './gameTypes';
import { ACHIEVEMENT_BY_ID, achievementReward, unclaimedAchievements, withAchievements } from './achievements';
import { withNotifications } from './notifications';
import {
  ADVENT_DAYS,
  adventDay,
  adventYear,
  giftForDay,
  giftLabel,
  sanitizeAdvent,
} from './advent';
import {
  createPeriod,
  missionClaimed,
  missionDone,
  periodMissions,
  sanitizeMissions,
  withMissions,
} from './missions';
import { WEEKEND_STAGE_BY_ID, type WeekendStageId } from '../data/weekend';
import {
  createWeekend,
  sanitizeWeekend,
  stageClaimed,
  stageDone,
  weekendCard,
  weekendRewardLabel,
  withWeekend,
} from './weekend';
import { duplicateSaleGroups } from './collection';
import { friendCode, normalizeFriendCode } from './friends';
import { FRIEND_GIFT_MAX_CARDS, decodeFriendGift, encodeFriendGift, type FriendGift } from './giftCodes';
import { accruePacks, consumePack, drawPack } from './packs';
import { clearSave, loadSave, saveGame, saveGameMirror } from './storage';
import {
  activeIncomingTrades,
  addActivity,
  addOwnedCard,
  advanceWorld,
  committedCardUids,
  createCollectors,
  createListing,
  createNpcAuction,
  cardValue,
  MARKET_TARGET_AUCTIONS,
  MARKET_TARGET_LISTINGS,
  randomCard,
  recordTrade,
  removeOwnedCard,
  applyTrade,
} from './world';

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

export interface StoreSnapshot {
  state: GameState;
  ready: boolean;
  error: string | null;
}

const clone = (state: GameState): GameState => ({
  ...state,
  collection: [...state.collection],
  collectors: state.collectors.map((c) => ({ ...c, inventory: [...c.inventory] })),
  friends: state.friends.map((f) => ({ ...f })),
  listings: [...state.listings],
  auctions: state.auctions.map((a) => ({ ...a, bids: [...a.bids] })),
  trades: state.trades.map((t) => ({ ...t, give: [...t.give], receive: [...t.receive] })),
  marketTrades: [...state.marketTrades],
  activity: [...state.activity],
  stats: { ...state.stats },
  achievements: [...state.achievements],
  notifications: [...state.notifications],
  claimedGiftIds: [...state.claimedGiftIds],
  watchedCards: [...state.watchedCards],
  watchedListings: [...state.watchedListings],
  openedPacks: [...state.openedPacks],
  packs: { ...state.packs },
  weekend: {
    ...state.weekend,
    baseline: { ...state.weekend.baseline },
    claimed: [...state.weekend.claimed],
  },
  advent: { year: state.advent.year, claimed: [...state.advent.claimed] },
  missions: {
    bonusPacks: state.missions.bonusPacks,
    daily: { ...state.missions.daily, baseline: { ...state.missions.daily.baseline }, ids: [...state.missions.daily.ids], claimed: [...state.missions.daily.claimed] },
    weekly: { ...state.missions.weekly, baseline: { ...state.missions.weekly.baseline }, ids: [...state.missions.weekly.ids], claimed: [...state.missions.weekly.claimed] },
  },
});

function emptyStats(): PlayerStats {
  return {
    packsOpened: 0,
    classicPacks: 0,
    ultraPacks: 0,
    cardsObtained: 0,
    creditsEarned: 0,
    creditsSpent: 0,
    sales: 0,
    purchases: 0,
    auctionsWon: 0,
    auctionsCreated: 0,
    tradesCompleted: 0,
    bidsPlaced: 0,
    tradesProposed: 0,
  };
}

export function createInitialState(now = Date.now()): GameState {
  const playerId = 'local-player';
  const stats = emptyStats();
  const base: GameState = {
    version: SAVE_VERSION,
    playerId,
    playerName: 'Collector',
    createdAt: now,
    lastSeenAt: now,
    credits: PACK_TIMER.startingCredits,
    infiniteCredits: false,
    packs: { available: PACK_TIMER.startingPacks, lastTick: now },
    collection: [],
    collectors: createCollectors(hashString(`seed:${now}`)),
    friends: [],
    listings: [],
    auctions: [],
    trades: [],
    marketTrades: [],
    activity: [],
    stats,
    missions: {
      daily: createPeriod('daily', stats, now),
      weekly: createPeriod('weekly', stats, now),
      bonusPacks: 0,
    },
    weekend: createWeekend(stats, now),
    advent: { year: adventYear(now), claimed: [] },
    achievements: [],
    notifications: [],
    claimedGiftIds: [],
    watchedCards: [],
    watchedListings: [],
    lastVersion: APP_VERSION,
    packsFullNotified: false,
    lastMarketTick: 0,
    openedPacks: [],
  };

  const rng = (() => {
    let a = hashString(`market:${now}`) >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();

  for (let i = 0; i < MARKET_TARGET_LISTINGS; i++) {
    const collector = base.collectors[Math.floor(rng() * base.collectors.length)];
    const inventory = collector.inventory.length ? collector.inventory : [randomCard(rng).id];
    const cardId = inventory[Math.floor(rng() * inventory.length)];
    const card = CARD_BY_ID.get(cardId);
    if (!card) continue;
    base.listings.push(createListing(base, now, card, { id: collector.id, name: collector.name }, rng));
  }
  for (let i = 0; i < MARKET_TARGET_AUCTIONS; i++) {
    base.auctions.push(createNpcAuction(base, now, rng));
  }

  base.activity = [
    {
      id: uid('act'),
      at: now,
      kind: 'system',
      text: 'Bienvenue dans F1 LEGENDS. Ouvrez votre premier booster pour démarrer la collection.',
    },
  ];
  return base;
}

/** Repair a loaded save: drop unknown cards, clamp numbers, fill new fields. */
export function sanitizeState(input: Partial<GameState> | null, now = Date.now()): GameState {
  const fallback = createInitialState(now);
  if (!input) return fallback;
  const state: GameState = { ...fallback, ...input } as GameState;
  state.version = SAVE_VERSION;
  state.playerId = input.playerId ?? 'local-player';
  const infiniteCredits = input.infiniteCredits === true;
  state.infiniteCredits = infiniteCredits;
  state.credits = infiniteCredits
    ? Number.POSITIVE_INFINITY
    : Number.isFinite(state.credits)
      ? Math.max(0, Math.round(state.credits))
      : PACK_TIMER.startingCredits;
  state.packs = {
    available: Math.min(PACK_TIMER.maxAvailable, Math.max(0, Math.floor(Number(state.packs?.available) || 0))),
    lastTick: Number.isFinite(state.packs?.lastTick) ? Number(state.packs.lastTick) : now,
  };
  state.collection = (Array.isArray(input.collection) ? input.collection : [])
    .filter((c): c is OwnedCard => Boolean(c && typeof c.uid === 'string' && CARD_BY_ID.has(c.cardId)))
    .map((card) => (isVariantKey(card.variant) ? card : { ...card, variant: undefined }));
  state.collectors = Array.isArray(input.collectors) && input.collectors.length
    ? input.collectors.filter((c): c is Collectors => Boolean(c && typeof c.id === 'string'))
    : fallback.collectors;
  for (const collector of state.collectors) {
    collector.inventory = (Array.isArray(collector.inventory) ? collector.inventory : []).filter((id) =>
      CARD_BY_ID.has(id),
    );
  }
  const collectorIds = new Set(state.collectors.map((collector) => collector.id));
  const friendIds = new Set<string>();
  state.friends = (Array.isArray(input.friends) ? input.friends : [])
    .filter((friend): friend is FriendLink => {
      if (!friend || typeof friend.collectorId !== 'string') return false;
      if (collectorIds.has(friend.collectorId)) return !friend.code;
      // Real players are kept through their friend code, not a collector row.
      return Boolean(normalizeFriendCode(typeof friend.code === 'string' ? friend.code : ''));
    })
    .map((friend) => {
      const code = friend.code ? normalizeFriendCode(friend.code) ?? undefined : undefined;
      if (!code) return friend;
      return {
        collectorId: `real:${code}`,
        since: Number.isFinite(friend.since) ? friend.since : now,
        code,
        name: typeof friend.name === 'string' ? friend.name.slice(0, 24) : code,
      };
    })
    .filter((friend) => {
      const key = friend.code ?? friend.collectorId;
      if (friendIds.has(key)) return false;
      friendIds.add(key);
      return true;
    })
    .map((friend) => ({
      collectorId: friend.collectorId,
      since: Number.isFinite(friend.since) ? friend.since : now,
      ...(friend.code ? { code: friend.code, name: friend.name ?? friend.code } : {}),
    }));
  state.listings = (Array.isArray(input.listings) ? input.listings : []).filter(
    (l): l is Listing => Boolean(l && CARD_BY_ID.has(l.cardId) && Number.isFinite(l.price)),
  );
  state.auctions = (Array.isArray(input.auctions) ? input.auctions : []).filter(
    (a) => Boolean(a && CARD_BY_ID.has(a.cardId) && Array.isArray(a.bids)),
  );
  state.trades = (Array.isArray(input.trades) ? input.trades : []).filter((t): t is TradeOffer =>
    Boolean(t && Array.isArray(t.give) && Array.isArray(t.receive)),
  );
  state.marketTrades = (Array.isArray(input.marketTrades) ? input.marketTrades : []).filter(
    (t) => Boolean(t && CARD_BY_ID.has(t.cardId)),
  );
  state.activity = (Array.isArray(input.activity) ? input.activity : []).slice(0, 60);
  state.stats = { ...emptyStats(), ...(input.stats ?? {}) };
  state.missions = sanitizeMissions(input.missions, state.stats, now);
  state.weekend = sanitizeWeekend(input.weekend, state.stats, now);
  state.advent = sanitizeAdvent(input.advent, now);
  const seenAchievements = new Set<string>();
  state.achievements = (Array.isArray(input.achievements) ? input.achievements : [])
    .filter((entry): entry is { id: string; at: number; claimedAt?: number } =>
      Boolean(entry && typeof entry.id === 'string' && ACHIEVEMENT_BY_ID.has(entry.id)),
    )
    .filter((entry) => {
      if (seenAchievements.has(entry.id)) return false;
      seenAchievements.add(entry.id);
      return true;
    })
    .map((entry) => ({
      id: entry.id,
      at: Number.isFinite(entry.at) ? entry.at : now,
      ...(Number.isFinite(entry.claimedAt) && Number(entry.claimedAt) > 0
        ? { claimedAt: Number(entry.claimedAt) }
        : {}),
    }));
  state.notifications = (Array.isArray(input.notifications) ? input.notifications : [])
    .filter((entry): entry is AppNotification =>
      Boolean(
        entry &&
          typeof entry.id === 'string' &&
          (entry.kind === 'update' ||
            entry.kind === 'packs-full' ||
            entry.kind === 'market-watch' ||
            entry.kind === 'sale') &&
          typeof entry.title === 'string' &&
          typeof entry.body === 'string',
      ),
    )
    .slice(0, 40)
    .map((entry) => ({
      id: entry.id,
      kind: entry.kind,
      title: entry.title.slice(0, 140),
      body: entry.body.slice(0, 400),
      at: Number.isFinite(entry.at) ? entry.at : now,
      read: entry.read === true,
      ...(typeof entry.version === 'string' ? { version: entry.version } : {}),
      ...((entry.kind === 'market-watch' || entry.kind === 'sale') &&
      typeof entry.cardId === 'string' &&
      CARD_BY_ID.has(entry.cardId)
        ? { cardId: entry.cardId }
        : {}),
    }));
  // Absent on old saves: the next withNotifications() call backfills the update
  // notice once, then stamps the current version.
  state.lastVersion = typeof input.lastVersion === 'string' ? input.lastVersion : undefined;
  state.packsFullNotified = input.packsFullNotified === true;
  state.openedPacks = Array.isArray(input.openedPacks) ? input.openedPacks.slice(0, 40) : [];
  // Old saves have no per-pack counters: count what the 40-entry history still
  // holds, then track the exact all-time totals from now on.
  if (typeof input.stats?.classicPacks !== 'number') {
    state.stats.classicPacks = state.openedPacks.filter((o) => o.packId === 'classic').length;
    state.stats.ultraPacks = state.openedPacks.filter((o) => o.packId === 'ultra').length;
  }
  state.watchedCards = Array.from(
    new Set(
      (Array.isArray(input.watchedCards) ? input.watchedCards : []).filter(
        (id): id is string => typeof id === 'string' && CARD_BY_ID.has(id),
      ),
    ),
  ).slice(0, 200);
  state.watchedListings = Array.from(
    new Set(
      (Array.isArray(input.watchedListings) ? input.watchedListings : []).filter(
        (id): id is string => typeof id === 'string',
      ),
    ),
  ).slice(-300);
  state.lastMarketTick = Number.isFinite(input.lastMarketTick) ? Number(input.lastMarketTick) : 0;
  state.claimedGiftIds = Array.from(
    new Set(
      (Array.isArray(input.claimedGiftIds) ? input.claimedGiftIds : []).filter(
        (id): id is string => typeof id === 'string' && id.length > 0,
      ),
    ),
  ).slice(-500);
  return state;
}

class GameStore {
  private snapshot: StoreSnapshot;
  private listeners = new Set<() => void>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private initializing = false;
  private saveError: string | null = null;

  constructor() {
    const now = Date.now();
    this.snapshot = { state: createInitialState(now), ready: false, error: null };
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): StoreSnapshot => this.snapshot;

  private emit(): void {
    for (const listener of this.listeners) listener();
  }

  private setSnapshot(snapshot: StoreSnapshot): void {
    this.snapshot = snapshot;
    this.emit();
  }

  async init(): Promise<void> {
    if (this.initializing || this.snapshot.ready) return;
    this.initializing = true;
    try {
      const stored = await loadSave();
      const now = Date.now();
      // Season 2 opens on a clean slate: saves from an older version are
      // discarded once, so every account restarts with the advent calendar.
      const saved = stored && stored.version === SAVE_VERSION ? stored : null;
      let state = sanitizeState(saved, now);
      state = accruePacks(state.packs, now) === state.packs ? state : { ...state, packs: accruePacks(state.packs, now) };
      const world = advanceWorld(state, now);
      // Backfill silently on load: the watcher uses this first snapshot as its
      // baseline, so old progress never triggers a wall of toasts. The update
      // and full-reserve notices are stored in the save, not toasted.
      const loaded = withNotifications(
        withAchievements(withWeekend(withMissions(world.state, now), now), now),
        now,
      );
      this.setSnapshot({ state: loaded, ready: true, error: null });
      if (!saved || world.changed || loaded !== world.state) this.scheduleSave(0);
    } catch {
      this.setSnapshot({ state: createInitialState(), ready: true, error: 'Sauvegarde illisible : une nouvelle partie a été initialisée.' });
    } finally {
      this.initializing = false;
    }
  }

  private scheduleSave(delay = 300): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      void this.persist();
    }, delay);
  }

  private async persist(): Promise<void> {
    try {
      await saveGame(this.snapshot.state);
      this.saveError = null;
    } catch {
      this.saveError = 'Impossible d\'enregistrer la sauvegarde locale (stockage plein ?).';
      this.setSnapshot({ ...this.snapshot, error: this.saveError });
    }
  }

  private commit(state: GameState): void {
    // Every mutation goes through here, so achievements and notification
    // triggers are checked against the new state before it is published.
    const now = Date.now();
    const next = withNotifications(withAchievements(withWeekend(withMissions(state, now), now), now), now);
    this.setSnapshot({ ...this.snapshot, state: next, error: this.saveError });
    this.scheduleSave(250);
  }

  /** Re-check achievements that depend on the clock (account age). */
  syncAchievements(): void {
    if (!this.snapshot.ready) return;
    const next = withAchievements(this.snapshot.state, Date.now());
    if (next !== this.snapshot.state) this.commit(next);
  }

  /* --------------------------------------------------------- achievements */

  claimAchievement(id: string): ActionResult<{ credits: number }> {
    const state = this.snapshot.state;
    const entry = state.achievements.find((candidate) => candidate.id === id);
    if (!entry) return { ok: false, error: 'Ce succès n’est pas encore débloqué.' };
    if (entry.claimedAt) return { ok: false, error: 'Cette récompense a déjà été récupérée.' };
    const def = ACHIEVEMENT_BY_ID.get(id);
    if (!def) return { ok: false, error: 'Succès introuvable.' };

    const credits = achievementReward(def);
    const now = Date.now();
    const next = clone(state);
    const target = next.achievements.find((candidate) => candidate.id === id)!;
    target.claimedAt = now;
    next.credits += credits;
    addActivity(next, 'wallet', `Succès « ${def.title} » : +${formatCredits(credits)}.`, { amount: credits });
    this.commit(next);
    return { ok: true, data: { credits } };
  }

  claimAllAchievements(): ActionResult<{ count: number; credits: number }> {
    const state = this.snapshot.state;
    const pending = unclaimedAchievements(state);
    if (pending.length === 0) return { ok: false, error: 'Aucune récompense à récupérer.' };

    const credits = pending.reduce((sum, def) => sum + achievementReward(def), 0);
    const ids = new Set(pending.map((def) => def.id));
    const now = Date.now();
    const next = clone(state);
    next.achievements = next.achievements.map((entry) =>
      ids.has(entry.id) ? { ...entry, claimedAt: now } : entry,
    );
    next.credits += credits;
    addActivity(
      next,
      'wallet',
      `${pending.length} récompense${pending.length > 1 ? 's' : ''} de succès récupérée${pending.length > 1 ? 's' : ''} : +${formatCredits(credits)}.`,
      { amount: credits },
    );
    this.commit(next);
    return { ok: true, data: { count: pending.length, credits } };
  }

  /* --------------------------------------------------------- notifications */

  /* ------------------------------------------------------- market watch */

  watchCard(cardId: string): void {
    const state = this.snapshot.state;
    if (!CARD_BY_ID.has(cardId) || state.watchedCards.includes(cardId)) return;
    const next = clone(state);
    next.watchedCards = [...next.watchedCards, cardId];
    this.commit(next);
  }

  unwatchCard(cardId: string): void {
    const state = this.snapshot.state;
    if (!state.watchedCards.includes(cardId)) return;
    const next = clone(state);
    next.watchedCards = next.watchedCards.filter((id) => id !== cardId);
    this.commit(next);
  }

  /* --------------------------------------------------------- notifications */

  markNotificationRead(id: string): void {
    const state = this.snapshot.state;
    if (!state.notifications.some((entry) => entry.id === id && !entry.read)) return;
    const next = clone(state);
    next.notifications = next.notifications.map((entry) =>
      entry.id === id ? { ...entry, read: true } : entry,
    );
    this.commit(next);
  }

  markAllNotificationsRead(): void {
    const state = this.snapshot.state;
    if (!state.notifications.some((entry) => !entry.read)) return;
    const next = clone(state);
    next.notifications = next.notifications.map((entry) => (entry.read ? entry : { ...entry, read: true }));
    this.commit(next);
  }

  flush(): Promise<void> {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    return this.persist();
  }

  /** Synchronous last-chance save for pagehide/visibilitychange. */
  flushSync(): void {
    saveGameMirror(this.snapshot.state);
  }

  /* ------------------------------------------------------------- packs */

  /**
   * Opens one or several boosters in a single atomic update. The requested
   * count is capped by the free reserve, the wallet, and PACK_BULK_LIMIT.
   */
  openPacks(
    packId: PackId,
    count: number,
  ): ActionResult<{
    cards: CardDef[];
    packsOpened: number;
    spentCredits: number;
    /** Finish rolled for each card, in the same order as `cards`. */
    variants: Array<VariantKey | null>;
  }> {
    const state = this.snapshot.state;
    const pack = PACKS[packId];
    if (!pack) return { ok: false, error: 'Booster inconnu.' };
    if (packId === 'bonus') return { ok: false, error: 'Ce booster s’ouvre depuis les missions.' };
    const price = pack.price;
    const requested = Math.max(1, Math.floor(Number.isFinite(count) ? count : 1));
    const affordable = price > 0 ? Math.floor(state.credits / price) : state.packs.available;
    const openings = Math.min(requested, affordable, PACK_BULK_LIMIT);
    if (openings <= 0) {
      return {
        ok: false,
        error:
          price > 0
            ? `Il manque ${formatCredits(price - state.credits)} pour ouvrir ce booster.`
            : 'Aucune ouverture disponible. La prochaine arrive dans quelques minutes.',
      };
    }

    const now = Date.now();
    const next = clone(state);
    const cards: CardDef[] = [];
    const variants: Array<VariantKey | null> = [];
    let packsOpened = 0;
    for (let i = 0; i < openings; i += 1) {
      const draw = drawPack(packId);
      if (draw.cards.length === 0) break;
      if (price > 0) next.credits = Math.max(0, next.credits - price);
      else next.packs = consumePack(next.packs, now);
      for (const card of draw.cards) {
        const variant = rollVariant();
        variants.push(variant);
        addOwnedCard(next, card.id, 'pack', now, undefined, variant ?? undefined);
      }
      next.stats.packsOpened += 1;
      if (packId === 'classic') next.stats.classicPacks += 1;
      else if (packId === 'ultra') next.stats.ultraPacks += 1;
      next.openedPacks.unshift({ id: uid('open'), packId, at: now, cardIds: draw.cards.map((c) => c.id) });
      cards.push(...draw.cards);
      packsOpened += 1;
    }
    if (packsOpened === 0) return { ok: false, error: 'Ce booster est indisponible pour le moment.' };

    next.openedPacks = next.openedPacks.slice(0, 40);
    const best = [...cards].sort((a, b) => b.baseValue - a.baseValue)[0];
    if (best && (!next.stats.bestPullId || best.baseValue > (CARD_BY_ID.get(next.stats.bestPullId)?.baseValue ?? 0))) {
      next.stats.bestPullId = best.id;
      next.stats.bestPullRarity = best.rarity;
    }
    const spentCredits = price * packsOpened;
    const packLabel = packsOpened > 1 ? `${pack.name} × ${packsOpened}` : pack.name;
    addActivity(
      next,
      'pack',
      price > 0
        ? `${packLabel} acheté${packsOpened > 1 ? 's' : ''} pour ${formatCredits(spentCredits)} : ${cards.length} cartes ajoutées.`
        : `${packLabel} ouvert${packsOpened > 1 ? 's' : ''} : ${cards.length} cartes ajoutées.`,
      { cardId: best?.id },
    );
    this.commit(next);
    return { ok: true, data: { cards, packsOpened, spentCredits, variants } };
  }

  openPack(packId: PackId): ActionResult<CardDef[]> {
    const result = this.openPacks(packId, 1);
    if (!result.ok || !result.data) return { ok: false, error: result.error };
    return { ok: true, data: result.data.cards };
  }

  /* ------------------------------------------------------ advent calendar */

  claimAdventGift(day: number): ActionResult<{ credits: number; bonusPacks: number; card?: CardDef }> {
    const state = this.snapshot.state;
    const now = Date.now();
    if (!Number.isInteger(day) || day < 1 || day > ADVENT_DAYS) {
      return { ok: false, error: 'Case du calendrier inconnue.' };
    }
    if (day > adventDay(now)) return { ok: false, error: 'Cette case n’est pas encore ouverte.' };
    if (state.advent.claimed.includes(day)) return { ok: false, error: 'Ce cadeau a déjà été récupéré.' };

    const gift = giftForDay(day, state.advent.year);
    const next = clone(state);
    next.advent.claimed = [...next.advent.claimed, day];
    if (gift.credits) next.credits += gift.credits;
    if (gift.bonusPacks) next.missions.bonusPacks += gift.bonusPacks;
    if (gift.card) {
      const variant = rollVariant();
      addOwnedCard(next, gift.card.id, 'advent', now, undefined, variant ?? undefined);
    }
    addActivity(next, 'system', `Calendrier de l’avent, case ${day} : ${giftLabel(gift)}.`, {
      amount: gift.credits,
      cardId: gift.card?.id,
    });
    this.commit(next);
    return {
      ok: true,
      data: { credits: gift.credits ?? 0, bonusPacks: gift.bonusPacks ?? 0, card: gift.card },
    };
  }

  /* ---------------------------------------------------------- missions */

  /** Opens boosters won from missions; they cost nothing and skip the timer. */
  openBonusPacks(count: number): ActionResult<{
    cards: CardDef[];
    packsOpened: number;
    variants: Array<VariantKey | null>;
  }> {
    const state = this.snapshot.state;
    const requested = Math.max(1, Math.floor(Number.isFinite(count) ? count : 1));
    const openings = Math.min(requested, state.missions.bonusPacks, PACK_BULK_LIMIT);
    if (openings <= 0) {
      return { ok: false, error: 'Aucun booster bonus disponible. Terminez une mission pour en gagner.' };
    }

    const now = Date.now();
    const next = clone(state);
    const cards: CardDef[] = [];
    const variants: Array<VariantKey | null> = [];
    let packsOpened = 0;
    for (let i = 0; i < openings; i += 1) {
      const draw = drawPack('bonus');
      if (draw.cards.length === 0) break;
      for (const card of draw.cards) {
        const variant = rollVariant();
        variants.push(variant);
        addOwnedCard(next, card.id, 'pack', now, undefined, variant ?? undefined);
      }
      next.stats.packsOpened += 1;
      next.openedPacks.unshift({ id: uid('open'), packId: 'bonus', at: now, cardIds: draw.cards.map((c) => c.id) });
      cards.push(...draw.cards);
      packsOpened += 1;
    }
    if (packsOpened === 0) return { ok: false, error: 'Ouverture impossible.' };
    next.missions.bonusPacks = Math.max(0, next.missions.bonusPacks - packsOpened);
    next.openedPacks = next.openedPacks.slice(0, 40);
    const best = [...cards].sort((a, b) => b.baseValue - a.baseValue)[0];
    if (best && (!next.stats.bestPullId || best.baseValue > (CARD_BY_ID.get(next.stats.bestPullId)?.baseValue ?? 0))) {
      next.stats.bestPullId = best.id;
      next.stats.bestPullRarity = best.rarity;
    }
    addActivity(
      next,
      'pack',
      `Booster${packsOpened > 1 ? 's' : ''} bonus ouvert${packsOpened > 1 ? 's' : ''} : ${cards.length} cartes ajoutées.`,
      { cardId: best?.id },
    );
    this.commit(next);
    return { ok: true, data: { cards, packsOpened, variants } };
  }

  claimMission(scope: MissionScope, id: string): ActionResult<{ bonusPacks: number }> {
    const state = this.snapshot.state;
    const period = state.missions[scope];
    const mission = periodMissions(period).find((candidate) => candidate.id === id);
    if (!mission) return { ok: false, error: 'Cette mission n’est plus active.' };
    if (missionClaimed(period, mission)) return { ok: false, error: 'Cette récompense a déjà été récupérée.' };
    if (!missionDone(period, mission, state.stats)) return { ok: false, error: 'Cette mission n’est pas terminée.' };

    const next = clone(state);
    const target = next.missions[scope];
    target.claimed = [...target.claimed, mission.id];
    next.missions.bonusPacks += mission.reward;
    addActivity(
      next,
      'wallet',
      `Mission « ${mission.title} » réussie : +${mission.reward} booster${mission.reward > 1 ? 's' : ''} bonus.`,
    );
    this.commit(next);
    return { ok: true, data: { bonusPacks: mission.reward } };
  }

  /* -------------------------------------------------------- weekend grand prix */

  claimWeekendStage(id: string): ActionResult<{ credits: number; bonusPacks: number; card?: CardDef }> {
    const state = this.snapshot.state;
    const now = Date.now();
    const stage = WEEKEND_STAGE_BY_ID.get(id as WeekendStageId);
    if (!stage) return { ok: false, error: 'Cette manche n’existe pas.' };
    if (stageClaimed(state, stage)) return { ok: false, error: 'Cette récompense a déjà été récupérée.' };
    if (!stageDone(state, stage)) return { ok: false, error: 'Cette manche n’est pas encore terminée.' };

    const next = clone(state);
    next.weekend.claimed = [...next.weekend.claimed, stage.id];
    let credits = 0;
    let bonusPacks = 0;
    let card: CardDef | undefined;

    if (stage.reward.kind === 'credits') {
      credits = stage.reward.credits;
      next.credits += credits;
    } else if (stage.reward.kind === 'pack') {
      bonusPacks = stage.reward.packs;
      next.missions.bonusPacks += bonusPacks;
    } else {
      card = weekendCard(now);
      addOwnedCard(next, card.id, 'weekend', now, undefined, 'signature');
    }

    addActivity(next, 'system', `Grand Prix du week-end, ${stage.name} : ${weekendRewardLabel(stage)}.`, {
      amount: credits || undefined,
      cardId: card?.id,
    });
    this.commit(next);
    return { ok: true, data: { credits, bonusPacks, card } };
  }

  /**
   * Local easter-egg code. "jojo" unlocks an unlimited wallet. The boolean is
   * persisted because JSON cannot represent Infinity.
   */
  redeemSecretCode(code: string): ActionResult {
    if (code.trim().toLowerCase() !== 'jojo') {
      return { ok: false, error: 'Code secret invalide.' };
    }
    const next = clone(this.snapshot.state);
    if (!next.infiniteCredits) {
      next.infiniteCredits = true;
      next.credits = Number.POSITIVE_INFINITY;
      addActivity(next, 'wallet', 'Code secret activé : portefeuille illimité.');
      this.commit(next);
    }
    return { ok: true };
  }

  /* -------------------------------------------------------------- market */

  listCard(cardUid: string, price: number): ActionResult {
    const state = this.snapshot.state;
    const owned = state.collection.find((c) => c.uid === cardUid);
    if (!owned) return { ok: false, error: 'Carte introuvable dans votre collection.' };
    if (!Number.isFinite(price) || price < MIN_PRICE) return { ok: false, error: `Prix minimum : ${MIN_PRICE} F1C.` };
    if (price > MAX_PRICE) return { ok: false, error: 'Prix maximum dépassé.' };
    if (state.listings.filter((l) => l.origin === 'player').length >= MAX_PLAYER_LISTINGS) {
      return { ok: false, error: `Maximum ${MAX_PLAYER_LISTINGS} annonces simultanées.` };
    }
    if (committedCardUids(state).has(cardUid)) {
      return { ok: false, error: 'Cette carte est déjà engagée dans une annonce, une enchère ou un échange.' };
    }
    const next = clone(state);
    const now = Date.now();
    next.listings.unshift({
      id: uid('lst'),
      cardId: owned.cardId,
      cardUid: owned.uid,
      price: Math.round(price),
      sellerId: next.playerId,
      sellerName: next.playerName,
      createdAt: now,
      expiresAt: now + 7 * 24 * 3600_000,
      origin: 'player',
    });
    addActivity(next, 'market', `Mise en vente de ${CARD_BY_ID.get(owned.cardId)?.name ?? 'une carte'} à ${Math.round(price)} F1C.`, {
      cardId: owned.cardId,
    });
    this.commit(next);
    return { ok: true };
  }

  /**
   * Instant bulk sale of spare copies. One free copy of every card is kept;
   * favourites and committed cards are excluded by duplicateSaleGroups().
   */
  sellDuplicateCards(cardIds?: string[]): ActionResult<{ sold: number; credits: number }> {
    const state = this.snapshot.state;
    const allowed = cardIds ? new Set(cardIds) : null;
    const groups = duplicateSaleGroups(state, buildMarketContext(state)).filter(
      (group) => !allowed || allowed.has(group.card.id),
    );
    if (groups.length === 0) {
      return { ok: false, error: 'Aucun doublon vendable : les favoris et les cartes engagées sont protégés.' };
    }

    const next = clone(state);
    let sold = 0;
    let earned = 0;
    let lastCardId: string | undefined;
    for (const group of groups) {
      for (const cardUid of group.uids) {
        if (!removeOwnedCard(next, cardUid)) continue;
        sold += 1;
        earned += group.unitPrice;
        lastCardId = group.card.id;
      }
    }
    if (sold === 0) return { ok: false, error: 'Ces doublons ne sont plus disponibles.' };

    next.credits = Number.isFinite(next.credits) ? next.credits + earned : next.credits;
    next.stats.creditsEarned += earned;
    next.stats.sales += sold;
    addActivity(
      next,
      'market',
      `Vente express : ${sold} doublon${sold > 1 ? 's' : ''} vendu${sold > 1 ? 's' : ''} pour ${formatCredits(earned)}.`,
      { amount: earned, cardId: lastCardId },
    );
    this.commit(next);
    return { ok: true, data: { sold, credits: earned } };
  }

  cancelListing(id: string): ActionResult {
    const state = this.snapshot.state;
    const listing = state.listings.find((l) => l.id === id);
    if (!listing) return { ok: false, error: 'Annonce introuvable.' };
    if (listing.origin !== 'player') return { ok: false, error: 'Cette annonce appartient à un autre collectionneur.' };
    const next = clone(state);
    next.listings = next.listings.filter((l) => l.id !== id);
    addActivity(next, 'market', 'Annonce annulée, la carte reste dans votre collection.');
    this.commit(next);
    return { ok: true };
  }

  buyListing(id: string): ActionResult {
    const state = this.snapshot.state;
    const listing = state.listings.find((l) => l.id === id);
    if (!listing) return { ok: false, error: 'Annonce introuvable ou déjà vendue.' };
    if (listing.sellerId === state.playerId) return { ok: false, error: 'Vous ne pouvez pas acheter votre propre annonce.' };
    if (state.credits < listing.price) return { ok: false, error: 'Solde F1C insuffisant.' };

    const next = clone(state);
    const now = Date.now();
    next.listings = next.listings.filter((l) => l.id !== id);
    next.credits -= listing.price;
    next.stats.creditsSpent += listing.price;
    next.stats.purchases += 1;
    addOwnedCard(next, listing.cardId, 'market', now);
    const seller = next.collectors.find((c) => c.id === listing.sellerId);
    if (seller) {
      const idx = seller.inventory.indexOf(listing.cardId);
      if (idx >= 0) seller.inventory.splice(idx, 1);
    }
    recordTrade(next, listing.cardId, listing.price, next.playerId, listing.sellerId, 'market', now);
    addActivity(next, 'market', `Achat de ${CARD_BY_ID.get(listing.cardId)?.name ?? 'une carte'} pour ${listing.price} F1C.`, {
      amount: -listing.price,
      cardId: listing.cardId,
    });
    this.commit(next);
    return { ok: true };
  }

  /* ------------------------------------------------------------ auctions */

  createAuction(input: { uid: string; startPrice: number; durationHours: number; buyoutPrice?: number }): ActionResult {
    const state = this.snapshot.state;
    const owned = state.collection.find((c) => c.uid === input.uid);
    if (!owned) return { ok: false, error: 'Carte introuvable dans votre collection.' };
    if (committedCardUids(state).has(input.uid)) {
      return { ok: false, error: 'Cette carte est déjà engagée dans une opération.' };
    }
    if (!Number.isFinite(input.startPrice) || input.startPrice < MIN_PRICE) {
      return { ok: false, error: `Prix de départ minimum : ${MIN_PRICE} F1C.` };
    }
    if (input.buyoutPrice !== undefined && input.buyoutPrice <= input.startPrice) {
      return { ok: false, error: 'Le prix d\'achat immédiat doit dépasser le prix de départ.' };
    }
    const hours = Math.min(168, Math.max(1, Math.round(input.durationHours)));
    const next = clone(state);
    const now = Date.now();
    removeOwnedCard(next, owned.uid);
    next.auctions.unshift({
      id: uid('auc'),
      cardId: owned.cardId,
      cardUid: owned.uid,
      sellerId: next.playerId,
      sellerName: next.playerName,
      startPrice: Math.round(input.startPrice),
      buyoutPrice: input.buyoutPrice ? Math.round(input.buyoutPrice) : undefined,
      createdAt: now,
      endsAt: now + hours * 3600_000,
      bids: [],
      origin: 'player',
      settled: false,
    });
    next.stats.auctionsCreated += 1;
    addActivity(next, 'auction', `Enchère créée : ${CARD_BY_ID.get(owned.cardId)?.name ?? 'carte'} à partir de ${Math.round(input.startPrice)} F1C.`);
    this.commit(next);
    return { ok: true };
  }

  placeBid(auctionId: string, amount: number): ActionResult {
    const state = this.snapshot.state;
    const auction = state.auctions.find((a) => a.id === auctionId);
    if (!auction) return { ok: false, error: 'Enchère introuvable.' };
    if (auction.settled || auction.endsAt <= Date.now()) return { ok: false, error: 'Cette enchère est terminée.' };
    if (auction.sellerId === state.playerId) return { ok: false, error: 'Vous ne pouvez pas enchérir sur votre propre lot.' };
    const sorted = [...auction.bids].sort((a, b) => b.amount - a.amount);
    const top = sorted[0];
    const minimum = top ? top.amount + 5 : auction.startPrice;
    if (!Number.isFinite(amount) || amount < minimum) {
      return { ok: false, error: `Votre offre doit être d'au moins ${minimum} F1C.` };
    }
    if (auction.buyoutPrice && amount >= auction.buyoutPrice) {
      return { ok: false, error: 'Utilisez l\'achat immédiat pour ce montant.' };
    }
    const previous = auction.bids.find((b) => b.bidderId === state.playerId);
    const required = Math.max(0, amount - (previous?.amount ?? 0));
    if (state.credits < required) {
      return { ok: false, error: `Solde insuffisant : ${required} F1C nécessaires.` };
    }
    const next = clone(state);
    next.credits -= required;
    next.stats.creditsSpent += required;
    next.stats.bidsPlaced += 1;
    const target = next.auctions.find((a) => a.id === auctionId)!;
    target.bids.push({
      id: uid('bid'),
      bidderId: next.playerId,
      bidderName: next.playerName,
      amount: Math.round(amount),
      at: Date.now(),
    });
    addActivity(next, 'auction', `Offre de ${Math.round(amount)} F1C placée sur ${CARD_BY_ID.get(auction.cardId)?.name ?? 'un lot'}.`, {
      amount: -required,
      cardId: auction.cardId,
    });
    this.commit(next);
    return { ok: true };
  }

  buyoutAuction(auctionId: string): ActionResult {
    const state = this.snapshot.state;
    const auction = state.auctions.find((a) => a.id === auctionId);
    if (!auction) return { ok: false, error: 'Enchère introuvable.' };
    if (auction.settled || auction.endsAt <= Date.now()) return { ok: false, error: 'Cette enchère est terminée.' };
    if (!auction.buyoutPrice) return { ok: false, error: 'Aucun achat immédiat sur ce lot.' };
    if (auction.sellerId === state.playerId) return { ok: false, error: 'Vous ne pouvez pas acheter votre propre lot.' };
    const previous = auction.bids.find((b) => b.bidderId === state.playerId);
    const required = Math.max(0, auction.buyoutPrice - (previous?.amount ?? 0));
    if (state.credits < required) return { ok: false, error: 'Solde F1C insuffisant pour l\'achat immédiat.' };

    const next = clone(state);
    const now = Date.now();
    next.credits -= required;
    next.stats.creditsSpent += required;
    const target = next.auctions.find((a) => a.id === auctionId)!;
    target.bids.push({
      id: uid('bid'),
      bidderId: next.playerId,
      bidderName: next.playerName,
      amount: auction.buyoutPrice,
      at: now,
    });
    target.settled = true;
    target.winnerId = next.playerId;
    target.winnerName = next.playerName;
    target.finalPrice = auction.buyoutPrice;
    addOwnedCard(next, target.cardId, 'auction', now);
    next.stats.auctionsWon += 1;
    recordTrade(next, target.cardId, auction.buyoutPrice, next.playerId, target.sellerId, 'auction', now);
    addActivity(next, 'auction', `Achat immédiat : ${CARD_BY_ID.get(target.cardId)?.name ?? 'un lot'} pour ${auction.buyoutPrice} F1C.`, {
      amount: -required,
      cardId: target.cardId,
    });
    this.commit(next);
    return { ok: true };
  }

  cancelAuction(auctionId: string): ActionResult {
    const state = this.snapshot.state;
    const auction = state.auctions.find((a) => a.id === auctionId);
    if (!auction) return { ok: false, error: 'Enchère introuvable.' };
    if (auction.origin !== 'player') return { ok: false, error: 'Ce lot ne vous appartient pas.' };
    if (auction.settled) return { ok: false, error: 'Cette enchère est déjà terminée.' };
    if (auction.bids.length > 0) return { ok: false, error: 'Des offres existent déjà : le lot ne peut plus être retiré.' };
    const next = clone(state);
    next.auctions = next.auctions.filter((a) => a.id !== auctionId);
    if (auction.cardUid) addOwnedCard(next, auction.cardId, 'auction', Date.now(), auction.cardUid);
    addActivity(next, 'auction', 'Enchère annulée, la carte vous est restituée.');
    this.commit(next);
    return { ok: true };
  }

  /* -------------------------------------------------------------- trading */

  createTrade(input: {
    partnerId: string;
    giveUids: string[];
    receiveCardIds: string[];
    giveCredits: number;
    receiveCredits: number;
    message?: string;
    respondInMs?: number;
  }): ActionResult<{ tradeId: string }> {
    const state = this.snapshot.state;
    const partner = state.collectors.find((c) => c.id === input.partnerId);
    if (!partner) return { ok: false, error: 'Collectionneur introuvable.' };
    if (input.giveUids.length === 0 && input.receiveCardIds.length === 0 && !input.giveCredits && !input.receiveCredits) {
      return { ok: false, error: 'Ajoutez au moins une carte ou des crédits à l\'échange.' };
    }
    if (input.giveUids.length === 0 && input.giveCredits === 0) {
      return { ok: false, error: 'Votre proposition doit contenir quelque chose.' };
    }
    const committed = committedCardUids(state);
    for (const uid of input.giveUids) {
      if (!state.collection.some((c) => c.uid === uid)) return { ok: false, error: 'Carte introuvable.' };
      if (committed.has(uid)) return { ok: false, error: 'Une carte est déjà engagée dans une autre opération.' };
    }
    for (const cardId of input.receiveCardIds) {
      if (!partner.inventory.includes(cardId)) return { ok: false, error: `${partner.name} ne possède pas cette carte.` };
    }
    if (input.giveCredits < 0 || input.receiveCredits < 0) return { ok: false, error: 'Montant invalide.' };
    if (input.giveCredits > state.credits) return { ok: false, error: 'Solde F1C insuffisant.' };
    if (input.giveCredits > 0 && input.receiveCredits > 0) {
      return { ok: false, error: 'Les crédits ne peuvent aller que dans un sens.' };
    }

    const next = clone(state);
    const now = Date.now();
    const trade: TradeOffer = {
      id: uid('trd'),
      partnerId: partner.id,
      partnerName: partner.name,
      partnerColor: partner.color,
      direction: 'outgoing',
      status: 'proposed',
      createdAt: now,
      expiresAt: now + 48 * 3600_000,
      give: input.giveUids.map((cardUid) => ({
        cardId: next.collection.find((c) => c.uid === cardUid)?.cardId ?? '',
        cardUid,
        from: 'player',
      })),
      receive: input.receiveCardIds.map((cardId) => ({ cardId, from: 'partner' })),
      giveCredits: Math.round(input.giveCredits),
      receiveCredits: Math.round(input.receiveCredits),
      message: input.message?.slice(0, 280),
      respondAt: now + Math.max(4_000, Math.min(120_000, input.respondInMs ?? (20 + Math.floor(Math.random() * 25)) * 1000)),
    };
    next.trades.unshift(trade);
    next.stats.tradesProposed += 1;
    addActivity(next, 'trade', `Proposition d'échange envoyée à ${partner.name}.`);
    this.commit(next);
    return { ok: true, data: { tradeId: trade.id } };
  }

  acceptTrade(id: string): ActionResult {
    const state = this.snapshot.state;
    const trade = state.trades.find((t) => t.id === id);
    if (!trade) return { ok: false, error: 'Proposition introuvable.' };
    if (trade.direction !== 'incoming') return { ok: false, error: 'Seules les propositions reçues peuvent être acceptées.' };
    if (trade.status !== 'proposed') return { ok: false, error: 'Cette proposition n\'est plus active.' };
    if (trade.expiresAt <= Date.now()) return { ok: false, error: 'Cette proposition a expiré.' };
    const next = clone(state);
    const target = next.trades.find((t) => t.id === id)!;
    const result = applyTrade(next, target);
    if (!result.ok) return { ok: false, error: result.error };
    this.commit(next);
    return { ok: true };
  }

  declineTrade(id: string): ActionResult {
    const state = this.snapshot.state;
    const trade = state.trades.find((t) => t.id === id);
    if (!trade) return { ok: false, error: 'Proposition introuvable.' };
    if (trade.status !== 'proposed') return { ok: false, error: 'Cette proposition n\'est plus active.' };
    const next = clone(state);
    const target = next.trades.find((t) => t.id === id)!;
    target.status = 'declined' satisfies TradeStatus;
    target.respondedAt = Date.now();
    this.commit(next);
    return { ok: true };
  }

  cancelTrade(id: string): ActionResult {
    const state = this.snapshot.state;
    const trade = state.trades.find((t) => t.id === id);
    if (!trade) return { ok: false, error: 'Proposition introuvable.' };
    if (trade.direction !== 'outgoing') return { ok: false, error: 'Vous ne pouvez annuler que vos propres propositions.' };
    if (trade.status !== 'proposed') return { ok: false, error: 'Cette proposition n\'est plus active.' };
    const next = clone(state);
    const target = next.trades.find((t) => t.id === id)!;
    target.status = 'cancelled';
    target.respondedAt = Date.now();
    addActivity(next, 'trade', `Proposition d'échange annulée.`);
    this.commit(next);
    return { ok: true };
  }

  /**
   * A real deal between two simulated collectors. Both bots swap one card of
   * close value, so the paddock can show exchanges that are not the player's.
   */
  tradeBetweenCollectors(aId: string, bId: string): ActionResult<{ aCard: CardDef; bCard: CardDef }> {
    const state = this.snapshot.state;
    const a = state.collectors.find((collector) => collector.id === aId);
    const b = state.collectors.find((collector) => collector.id === bId);
    if (!a || !b || a.id === b.id) return { ok: false, error: 'Collectionneurs introuvables.' };

    const aInventory = Array.from(new Set(a.inventory));
    const bInventory = Array.from(new Set(b.inventory));
    let best: { aCardId: string; bCardId: string; gap: number } | null = null;
    for (const aCardId of aInventory) {
      if (bInventory.includes(aCardId)) continue;
      const aValue = cardValue(state, aCardId);
      if (aValue <= 0) continue;
      for (const bCardId of bInventory) {
        if (aInventory.includes(bCardId)) continue;
        const bValue = cardValue(state, bCardId);
        if (bValue < aValue * 0.85 || bValue > aValue * 1.2) continue;
        const gap = Math.abs(aValue - bValue);
        if (!best || gap < best.gap) best = { aCardId, bCardId, gap };
      }
    }
    if (!best) return { ok: false, error: 'Aucune carte de valeur proche à échanger.' };

    const aCard = CARD_BY_ID.get(best.aCardId);
    const bCard = CARD_BY_ID.get(best.bCardId);
    if (!aCard || !bCard) return { ok: false, error: 'Carte introuvable.' };

    const next = clone(state);
    const nextA = next.collectors.find((collector) => collector.id === aId)!;
    const nextB = next.collectors.find((collector) => collector.id === bId)!;
    nextA.inventory = nextA.inventory.filter((id) => id !== aCard.id);
    nextA.inventory.push(bCard.id);
    nextB.inventory = nextB.inventory.filter((id) => id !== bCard.id);
    nextB.inventory.push(aCard.id);
    addActivity(next, 'trade', `${a.name} et ${b.name} ont échangé : ${aCard.name} contre ${bCard.name}.`, {
      cardId: aCard.id,
    });
    this.commit(next);
    return { ok: true, data: { aCard, bCard } };
  }

  /* ------------------------------------------------------------- profile */

  toggleFavorite(uid: string): void {
    const state = this.snapshot.state;
    if (!state.collection.some((c) => c.uid === uid)) return;
    const next = clone(state);
    const card = next.collection.find((c) => c.uid === uid)!;
    card.favorite = !card.favorite;
    this.commit(next);
  }

  setPlayerName(name: string): void {
    const clean = name.trim().slice(0, 24);
    if (!clean) return;
    const next = clone(this.snapshot.state);
    next.playerName = clean;
    this.commit(next);
  }

  addFriend(collectorId: string): ActionResult {
    const state = this.snapshot.state;
    const collector = state.collectors.find((candidate) => candidate.id === collectorId);
    if (!collector) return { ok: false, error: 'Collectionneur introuvable.' };
    if (state.friends.some((friend) => friend.collectorId === collectorId)) {
      return { ok: false, error: `${collector.name} fait déjà partie de vos amis.` };
    }
    const next = clone(state);
    next.friends.push({ collectorId, since: Date.now() });
    addActivity(next, 'friend', `${collector.name} a rejoint votre cercle d'amis.`);
    this.commit(next);
    return { ok: true };
  }

  addFriendByCode(rawCode: string, name?: string): ActionResult {
    const state = this.snapshot.state;
    const code = normalizeFriendCode(rawCode);
    if (!code) return { ok: false, error: 'Identifiant invalide : utilisez le format F1-XXXXXX.' };
    if (code === friendCode(state.playerId, state.createdAt)) {
      return { ok: false, error: 'C’est votre propre identifiant.' };
    }
    if (state.friends.some((friend) => friend.code === code)) {
      return { ok: false, error: 'Ce joueur fait déjà partie de vos amis.' };
    }
    const label = (name ?? '').trim().slice(0, 24) || code;
    const next = clone(state);
    next.friends.push({ collectorId: `real:${code}`, since: Date.now(), code, name: label });
    addActivity(next, 'friend', `${label} a rejoint votre cercle d'amis.`);
    this.commit(next);
    return { ok: true };
  }

  createFriendGift(input: { friendCode: string; cardUids: string[]; credits: number }): ActionResult<{ code: string }> {
    const state = this.snapshot.state;
    const targetCode = normalizeFriendCode(input.friendCode);
    if (!targetCode) return { ok: false, error: 'Identifiant d’ami invalide.' };
    const myCode = friendCode(state.playerId, state.createdAt);
    if (targetCode === myCode) return { ok: false, error: 'C’est votre propre identifiant.' };
    const uids = Array.from(new Set(input.cardUids));
    const credits = Math.max(0, Math.round(Number(input.credits) || 0));
    if (uids.length === 0 && credits === 0) {
      return { ok: false, error: 'Choisissez au moins une carte ou des crédits.' };
    }
    if (uids.length > FRIEND_GIFT_MAX_CARDS) {
      return { ok: false, error: `${FRIEND_GIFT_MAX_CARDS} cartes maximum par envoi.` };
    }
    const committed = committedCardUids(state);
    for (const cardUid of uids) {
      if (!state.collection.some((owned) => owned.uid === cardUid)) {
        return { ok: false, error: 'Une carte est introuvable.' };
      }
      if (committed.has(cardUid)) {
        return { ok: false, error: 'Une carte est déjà engagée dans une annonce, une enchère ou un échange.' };
      }
    }
    if (Number.isFinite(state.credits) && credits > state.credits) {
      return { ok: false, error: 'Solde F1C insuffisant.' };
    }

    const next = clone(state);
    const cardIds: string[] = [];
    for (const cardUid of uids) {
      const owned = removeOwnedCard(next, cardUid);
      if (owned) cardIds.push(owned.cardId);
    }
    if (Number.isFinite(next.credits)) next.credits -= credits;
    const friend = next.friends.find((entry) => entry.code === targetCode);
    const gift: FriendGift = {
      v: 1,
      id: uid('gift'),
      from: myCode,
      name: next.playerName,
      cards: cardIds,
      credits,
      at: Date.now(),
    };
    addActivity(
      next,
      'friend',
      `Code d’échange créé pour ${friend?.name ?? targetCode} : ${cardIds.length} carte(s) et ${formatCredits(credits)} à récupérer.`,
      { amount: credits },
    );
    this.commit(next);
    return { ok: true, data: { code: encodeFriendGift(gift) } };
  }

  claimFriendGift(rawCode: string): ActionResult<{ cards: number; credits: number; from: string }> {
    const gift = decodeFriendGift(rawCode);
    if (!gift) return { ok: false, error: 'Code d’échange illisible. Vérifiez qu’il est complet.' };
    const state = this.snapshot.state;
    if (gift.from === friendCode(state.playerId, state.createdAt)) {
      return { ok: false, error: 'Ce code vient de votre propre sauvegarde.' };
    }
    if (state.claimedGiftIds.includes(gift.id)) {
      return { ok: false, error: 'Ce code a déjà été reçu sur cette sauvegarde.' };
    }
    const next = clone(state);
    for (const cardId of gift.cards) addOwnedCard(next, cardId, 'trade');
    if (Number.isFinite(next.credits)) next.credits += gift.credits;
    next.stats.creditsEarned += gift.credits;
    next.claimedGiftIds.push(gift.id);
    if (next.claimedGiftIds.length > 500) next.claimedGiftIds = next.claimedGiftIds.slice(-500);
    addActivity(
      next,
      'friend',
      `Échange reçu de ${gift.name} : ${gift.cards.length} carte(s) et ${formatCredits(gift.credits)}.`,
      { amount: gift.credits },
    );
    this.commit(next);
    return { ok: true, data: { cards: gift.cards.length, credits: gift.credits, from: gift.name } };
  }

  removeFriendLink(collectorId: string): ActionResult {
    const state = this.snapshot.state;
    if (!state.friends.some((friend) => friend.collectorId === collectorId)) {
      return { ok: false, error: 'Ce contact ne fait pas partie de vos amis.' };
    }
    const next = clone(state);
    const removed = state.friends.find((friend) => friend.collectorId === collectorId);
    next.friends = next.friends.filter((friend) => friend.collectorId !== collectorId);
    addActivity(next, 'friend', `${removed?.name ?? 'Un contact'} a quitté votre cercle d'amis.`);
    this.commit(next);
    return { ok: true };
  }

  removeFriend(collectorId: string): ActionResult {
    const state = this.snapshot.state;
    const collector = state.collectors.find((candidate) => candidate.id === collectorId);
    if (!collector) return { ok: false, error: 'Collectionneur introuvable.' };
    if (!state.friends.some((friend) => friend.collectorId === collectorId)) {
      return { ok: false, error: `${collector.name} ne fait pas partie de vos amis.` };
    }
    const next = clone(state);
    next.friends = next.friends.filter((friend) => friend.collectorId !== collectorId);
    addActivity(next, 'friend', `${collector.name} a quitté votre cercle d'amis.`);
    this.commit(next);
    return { ok: true };
  }

  tick(): void {
    if (!this.snapshot.ready) return;
    const now = Date.now();
    const result = advanceWorld(this.snapshot.state, now);
    if (result.changed) {
      this.commit(result.state);
      return;
    }
    // Roll daily and weekly missions and the weekend GP even when nothing else
    // moves, so a new week starts its event without waiting for an action.
    if (withWeekend(withMissions(result.state, now), now) !== result.state) this.commit(result.state);
  }

  exportBackup(): string {
    const payload = {
      app: 'f1-legends',
      exportedAt: new Date().toISOString(),
      state: this.snapshot.state,
    };
    return JSON.stringify(payload, null, 2);
  }

  importBackup(json: string): ActionResult {
    const parsed = safeJsonParse<{ app?: string; state?: GameState }>(json);
    if (!parsed || !parsed.state) return { ok: false, error: 'Fichier JSON invalide.' };
    if (parsed.app && parsed.app !== 'f1-legends') return { ok: false, error: 'Ce fichier ne provient pas de F1 LEGENDS.' };
    if (!Array.isArray(parsed.state.collection)) return { ok: false, error: 'Sauvegarde incomplète.' };
    const now = Date.now();
    const sanitized = withNotifications(withAchievements(withMissions(sanitizeState(parsed.state, now), now), now), now);
    this.setSnapshot({ state: sanitized, ready: true, error: null });
    this.scheduleSave(0);
    return { ok: true };
  }

  async reset(): Promise<void> {
    await clearSave();
    const fresh = createInitialState(Date.now());
    this.setSnapshot({ state: fresh, ready: true, error: null });
    await this.persist();
  }

  /** Recompute values with the live market (used by the UI read-only helpers). */
  marketContext() {
    return buildMarketContext(this.snapshot.state);
  }

  priceOfCard(cardId: string): number {
    const card = CARD_BY_ID.get(cardId);
    if (!card) return 0;
    return cardValue(this.snapshot.state, cardId) || card.baseValue;
  }

  netProceeds(price: number): number {
    return netProceeds(price);
  }

  saleFeeRate(): number {
    return SALE_FEE_RATE;
  }

  activeTrades(): TradeOffer[] {
    return activeIncomingTrades(this.snapshot.state);
  }
}

export const gameStore = new GameStore();

/** Test/dev helper: list cards eligible for a pack. */
export function packPreview(packId: PackId): CardDef[] {
  const pack = PACKS[packId];
  return CATALOG.filter((c) => cardEligibleForPack(c, pack)).slice(0, 12);
}
