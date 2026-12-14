import type { CardDef, RarityKey } from '../data/types';
import type { VariantKey } from '../data/variants';

/** Bump when the persisted shape changes in a breaking way. */
export const SAVE_VERSION = 2;

export interface OwnedCard {
  /** Unique instance id — the same card definition can be owned many times. */
  uid: string;
  cardId: string;
  acquiredAt: number;
  source: 'pack' | 'market' | 'auction' | 'trade' | 'pack-open' | 'starter' | 'advent' | 'weekend';
  favorite: boolean;
  /** Rare finish rolled at the drop. Absent on normal cards. */
  variant?: VariantKey;
  /** Pack id that produced the card, when applicable. */
  origin?: string;
}

export interface Collectors {
  id: string;
  name: string;
  color: string;
  motto: string;
  /** Card definitions this collector owns and can trade away. */
  inventory: string[];
}

export interface FriendLink {
  collectorId: string;
  since: number;
  /** Set for a real player added by code; `collectorId` is then `real:<code>`. */
  code?: string;
  /** Display name of the real player (their paddock pseudo). */
  name?: string;
}

export interface Listing {
  id: string;
  cardId: string;
  /** Present when the listing belongs to the player. */
  cardUid?: string;
  price: number;
  sellerId: string;
  sellerName: string;
  createdAt: number;
  expiresAt: number;
  origin: 'player' | 'npc';
}

export interface Bid {
  id: string;
  bidderId: string;
  bidderName: string;
  amount: number;
  at: number;
}

export interface Auction {
  id: string;
  cardId: string;
  cardUid?: string;
  sellerId: string;
  sellerName: string;
  startPrice: number;
  buyoutPrice?: number;
  createdAt: number;
  endsAt: number;
  bids: Bid[];
  origin: 'player' | 'npc';
  settled: boolean;
  winnerId?: string;
  winnerName?: string;
  finalPrice?: number;
  /** Was the player already refunded / paid out? */
  resolved?: boolean;
}

export interface TradeCardRef {
  cardId: string;
  /** For the player's side, the exact owned instance leaving the collection. */
  cardUid?: string;
  from: 'player' | 'partner';
}

export type TradeStatus = 'proposed' | 'accepted' | 'declined' | 'cancelled' | 'expired' | 'settled';

export interface TradeOffer {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerColor: string;
  direction: 'incoming' | 'outgoing';
  status: TradeStatus;
  createdAt: number;
  expiresAt: number;
  /** Cards the player gives. */
  give: TradeCardRef[];
  /** Cards the player receives. */
  receive: TradeCardRef[];
  /** Credits the player gives. */
  giveCredits: number;
  /** Credits the player receives. */
  receiveCredits: number;
  message?: string;
  /** For outgoing offers: when the partner is due to answer. */
  respondAt?: number;
  respondedAt?: number;
  /** Human readable reason when a partner declines. */
  declineReason?: string;
}

export type TradeChannel = 'market' | 'auction' | 'trade' | 'npc-market';

export interface MarketTrade {
  id: string;
  cardId: string;
  price: number;
  at: number;
  buyerId: string;
  sellerId: string;
  channel: TradeChannel;
  rarity: RarityKey;
}

export type ActivityKind = 'pack' | 'market' | 'auction' | 'trade' | 'wallet' | 'friend' | 'system';

export interface ActivityEvent {
  id: string;
  at: number;
  kind: ActivityKind;
  text: string;
  amount?: number;
  cardId?: string;
}

export interface AchievementUnlock {
  id: string;
  at: number;
  /** Set once the player has collected the credit reward. */
  claimedAt?: number;
}

export type AppNotificationKind = 'update' | 'packs-full' | 'market-watch' | 'sale';

/** In-app message kept in the save, shown from the header bell. */
export interface AppNotification {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  at: number;
  read: boolean;
  /** App version for `update` notifications. */
  version?: string;
  /** Card id for `market-watch` and `sale` notifications. */
  cardId?: string;
}

export interface PlayerStats {
  packsOpened: number;
  /** All-time classic booster openings (openedPacks history is capped). */
  classicPacks: number;
  /** All-time ULTRA booster openings (openedPacks history is capped). */
  ultraPacks: number;
  cardsObtained: number;
  creditsEarned: number;
  creditsSpent: number;
  sales: number;
  purchases: number;
  auctionsWon: number;
  auctionsCreated: number;
  tradesCompleted: number;
  bidsPlaced: number;
  tradesProposed: number;
  bestPullId?: string;
  bestPullRarity?: RarityKey;
}

export type MissionScope = 'daily' | 'weekly';

/** Player counters a mission can watch. Values are compared to a baseline. */
export type MissionMetric =
  | 'packsOpened'
  | 'cardsObtained'
  | 'sales'
  | 'purchases'
  | 'tradesCompleted'
  | 'auctionsWon'
  | 'bidsPlaced'
  | 'creditsEarned'
  | 'creditsSpent';

/** One day or one week of missions, with the counters captured at its start. */
export interface MissionPeriodState {
  /** Local day (`2026-12-10`) or Monday of the week (`W-2026-12-07`). */
  key: string;
  startedAt: number;
  baseline: Record<MissionMetric, number>;
  ids: string[];
  claimed: string[];
}

export interface AdventState {
  /** Calendar year of the event; a new year resets the doors. */
  year: number;
  claimed: number[];
}

export interface MissionState {
  daily: MissionPeriodState;
  weekly: MissionPeriodState;
  /** Bonus boosters won but not opened yet. */
  bonusPacks: number;
}

export interface WeekendState {
  /** `GP-W-2026-12-07`: the Monday that started the week. */
  key: string;
  startedAt: number;
  /** Counters captured when the week started; progress is the difference. */
  baseline: Record<MissionMetric, number>;
  /** Stage ids whose reward is already in the wallet. */
  claimed: string[];
}

export interface PackTimerState {
  available: number;
  /** Epoch ms of the last accrual anchor. */
  lastTick: number;
}

export interface GameState {
  version: number;
  playerId: string;
  playerName: string;
  createdAt: number;
  lastSeenAt: number;
  credits: number;
  /** Unlocked by the local secret code; credits are then truly unlimited. */
  infiniteCredits: boolean;
  packs: PackTimerState;
  collection: OwnedCard[];
  collectors: Collectors[];
  friends: FriendLink[];
  listings: Listing[];
  auctions: Auction[];
  trades: TradeOffer[];
  marketTrades: MarketTrade[];
  activity: ActivityEvent[];
  stats: PlayerStats;
  achievements: AchievementUnlock[];
  notifications: AppNotification[];
  /** Gift code ids already received on this save, so one code works once. */
  claimedGiftIds: string[];
  /** Cards the player follows: each new market offer sends an alert. */
  watchedCards: string[];
  /** Listing ids already announced, so a watch never repeats the same offer. */
  watchedListings: string[];
  /** Last app version this save has seen, used for the update notification. */
  lastVersion?: string;
  /** True once the 20/20 reserve notification has been sent for this fill. */
  packsFullNotified?: boolean;
  lastMarketTick: number;
  missions: MissionState;
  weekend: WeekendState;
  advent: AdventState;
  openedPacks: Array<{ id: string; packId: string; at: number; cardIds: string[] }>;
}

export interface GameStoreApi {
  state: GameState;
  ready: boolean;
  error: string | null;
  openPack(packId: string): CardDef[];
  /** Opens boosters won from missions. */
  openBonusPacks(count: number): {
    ok: boolean;
    error?: string;
    data?: { cards: CardDef[]; packsOpened: number; variants: Array<VariantKey | null> };
  };
  claimMission(scope: MissionScope, id: string): { ok: boolean; error?: string; data?: { bonusPacks: number } };
  /** Claims one finished stage of the weekend Grand Prix. */
  claimWeekendStage(id: string): {
    ok: boolean;
    error?: string;
    data?: { credits: number; bonusPacks: number; card?: CardDef };
  };
  /** Opens one door of the advent calendar (1..24). */
  claimAdventGift(day: number): {
    ok: boolean;
    error?: string;
    data?: { credits: number; bonusPacks: number; card?: CardDef };
  };
  listCard(uid: string, price: number): { ok: boolean; error?: string };
  sellDuplicateCards(cardIds?: string[]): { ok: boolean; error?: string; data?: { sold: number; credits: number } };
  cancelListing(id: string): { ok: boolean; error?: string };
  buyListing(id: string): { ok: boolean; error?: string };
  createAuction(input: {
    uid: string;
    startPrice: number;
    durationHours: number;
    buyoutPrice?: number;
  }): { ok: boolean; error?: string };
  placeBid(auctionId: string, amount: number): { ok: boolean; error?: string };
  buyoutAuction(auctionId: string): { ok: boolean; error?: string };
  cancelAuction(auctionId: string): { ok: boolean; error?: string };
  createTrade(input: {
    partnerId: string;
    giveUids: string[];
    receiveCardIds: string[];
    giveCredits: number;
    receiveCredits: number;
    message?: string;
    /** Chat offers get a faster simulated answer; the market page keeps its default. */
    respondInMs?: number;
  }): { ok: boolean; error?: string; data?: { tradeId: string } };
  acceptTrade(id: string): { ok: boolean; error?: string };
  declineTrade(id: string): { ok: boolean; error?: string };
  cancelTrade(id: string): { ok: boolean; error?: string };
  /** Bot-to-bot deal: two simulated collectors swap one card each. */
  tradeBetweenCollectors(
    aId: string,
    bId: string,
  ): { ok: boolean; error?: string; data?: { aCard: CardDef; bCard: CardDef } };
  addFriend(collectorId: string): { ok: boolean; error?: string };
  addFriendByCode(code: string, name?: string): { ok: boolean; error?: string };
  createFriendGift(input: {
    friendCode: string;
    cardUids: string[];
    credits: number;
  }): { ok: boolean; error?: string; data?: { code: string } };
  claimFriendGift(rawCode: string): {
    ok: boolean;
    error?: string;
    data?: { cards: number; credits: number; from: string };
  };
  removeFriend(collectorId: string): { ok: boolean; error?: string };
  removeFriendLink(collectorId: string): { ok: boolean; error?: string };
  toggleFavorite(uid: string): void;
  setPlayerName(name: string): void;
  claimAchievement(id: string): { ok: boolean; error?: string; data?: { credits: number } };
  claimAllAchievements(): { ok: boolean; error?: string; data?: { count: number; credits: number } };
  markNotificationRead(id: string): void;
  markAllNotificationsRead(): void;
  watchCard(cardId: string): void;
  unwatchCard(cardId: string): void;
  tick(): void;
  exportBackup(): string;
  importBackup(json: string): { ok: boolean; error?: string };
  reset(): Promise<void>;
  dismissActivity(): void;
}
