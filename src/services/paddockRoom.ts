import { CARD_BY_ID, CATALOG } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import { hashString, seededRandom, uid } from '../utils/format';
import {
  PADDOCK_MAX_EVENTS,
  PADDOCK_MAX_GUESTS,
  PADDOCK_MAX_MESSAGES,
  PADDOCK_MAX_TEXT,
  PADDOCK_ROOM_NAME,
  buildBotAmbient,
  buildBotEventReaction,
  buildBotGreeting,
  buildBotReply,
  cleanPaddockText,
  createBotRuntimes,
  type PaddockActivityInput,
  type PaddockBot,
  type PaddockEvent,
  type PaddockEventKind,
  type PaddockMessage,
  type PaddockProfile,
  type PaddockReplyRef,
  type PaddockSnapshot,
} from './paddock';
import { askPaddockAI, hasPaddockAI } from './paddockAI';
import { gameStore } from './game';
import { collectorForPaddockBot } from './paddockTrade';

interface GuestRecord {
  profile: PaddockProfile;
  typingUntil: number;
  lastSeen: number;
  chatTimes: number[];
}

interface PendingBotLine {
  botId: string;
  text: string;
  dueAt: number;
  replyTo?: PaddockReplyRef;
}

interface RoomEventInput {
  author: PaddockProfile;
  kind: PaddockEventKind;
  text: string;
  card?: CardDef;
}

const CHAT_RATE_WINDOW = 8_000;
const CHAT_RATE_LIMIT = 5;
const BOT_GAP = 5_000;

const CARDS_BY_RARITY: Partial<Record<RarityKey, CardDef[]>> = {};
for (const card of CATALOG) {
  if (card.category === 'meme') continue;
  (CARDS_BY_RARITY[card.rarity] ??= []).push(card);
}

function weightedRarity(rng: () => number): RarityKey {
  const roll = rng();
  if (roll < 0.54) return 'common';
  if (roll < 0.8) return 'uncommon';
  if (roll < 0.92) return 'rare';
  if (roll < 0.975) return 'epic';
  if (roll < 0.994) return 'legendary';
  if (roll < 0.999) return 'mythic';
  return 'iconic';
}

function pickBotEventCard(rng: () => number): CardDef {
  const rarity = weightedRarity(rng);
  const pool = CARDS_BY_RARITY[rarity] ?? CARDS_BY_RARITY.common ?? CATALOG;
  return pool[Math.floor(rng() * pool.length)];
}

function eventText(author: PaddockProfile, event: RoomEventInput): string {
  const card = event.card;
  const rarity = card ? RARITIES[card.rarity].label.toLowerCase() : 'carte';
  switch (event.kind) {
    case 'pack':
      return card
        ? `${author.name} a ouvert un booster : ${card.name} (${rarity}).`
        : `${author.name} a ouvert un booster.`;
    case 'market':
      return card ? `${author.name} a acheté ${card.name} sur le marché.` : `${author.name} a acheté une carte sur le marché.`;
    case 'auction':
      return card ? `${author.name} a lancé une enchère sur ${card.name}.` : `${author.name} a lancé une enchère.`;
    case 'trade':
      return card ? `${author.name} a conclu un échange autour de ${card.name}.` : `${author.name} a conclu un échange.`;
    case 'join':
      return event.text;
  }
}

/**
 * Authoritative host-side room. Peer connections, snapshots and the bot clock
 * live here so the React layer only renders and forwards user intent.
 */
export class PaddockRoom {
  readonly hostId = 'host';
  private readonly onSnapshot: (snapshot: PaddockSnapshot) => void;
  private readonly startedAt: number;
  private readonly rng: () => number;
  private hostProfile: PaddockProfile;
  private readonly guests = new Map<string, GuestRecord>();
  private readonly bots: PaddockBot[];
  private messages: PaddockMessage[] = [];
  private events: PaddockEvent[] = [];
  private pending: PendingBotLine[] = [];
  private revision = 0;
  private lastBotSpokeAt = 0;
  private lastHumanMessageAt = 0;
  private lastBotThreadAt = 0;
  private lastBotTradeAt = 0;
  private sequence = 0;

  constructor(hostProfile: PaddockProfile, onSnapshot: (snapshot: PaddockSnapshot) => void) {
    this.onSnapshot = onSnapshot;
    this.startedAt = Date.now();
    this.rng = seededRandom(hashString(`paddock-room:${hostProfile.id}:${this.startedAt}`));
    this.hostProfile = {
      ...hostProfile,
      id: this.hostId,
      kind: 'player',
      isHost: true,
      status: 'online',
      typing: false,
      joinedAt: this.startedAt,
      lastSeen: this.startedAt,
    };
    this.bots = createBotRuntimes(hashString(`${hostProfile.id}:${this.startedAt}`), this.startedAt);
    this.pushSystemMessage('Le paddock est ouvert. On parle cartes, course et stratégies douteuses.', this.startedAt);
    this.emit(this.startedAt);
  }

  get size(): number {
    return this.guests.size;
  }

  snapshot(now = Date.now()): PaddockSnapshot {
    return {
      version: 1,
      revision: this.revision,
      room: PADDOCK_ROOM_NAME,
      hostId: this.hostId,
      players: [
        this.hostProfile,
        ...Array.from(this.guests.values())
          .sort((a, b) => a.profile.joinedAt - b.profile.joinedAt)
          .map((guest) => guest.profile),
        ...this.bots.map((bot) => bot.profile),
      ],
      messages: this.messages.slice(),
      events: this.events.slice(),
      startedAt: this.startedAt,
      serverTime: now,
    };
  }

  updateHostProfile(profile: PaddockProfile, now = Date.now()): void {
    this.hostProfile = {
      ...profile,
      id: this.hostId,
      kind: 'player',
      isHost: true,
      status: 'online',
      typing: false,
      joinedAt: this.hostProfile.joinedAt,
      lastSeen: now,
    };
    this.emit(now);
  }

  addGuest(profile: PaddockProfile, now = Date.now()): boolean {
    if (this.guests.size >= PADDOCK_MAX_GUESTS) return false;
    if (this.guests.has(profile.id)) {
      this.updateGuest(profile, now);
      return true;
    }
    this.guests.set(profile.id, {
      profile: {
        ...profile,
        id: profile.id,
        kind: 'player',
        isHost: false,
        status: 'online',
        typing: false,
        joinedAt: now,
        lastSeen: now,
      },
      typingUntil: 0,
      lastSeen: now,
      chatTimes: [],
    });
    this.pushSystemMessage(`${profile.name} rejoint le paddock.`, now);
    this.queueGreeting(profile.name, now);
    this.emit(now);
    return true;
  }

  updateGuest(profile: PaddockProfile, now = Date.now()): void {
    const guest = this.guests.get(profile.id);
    if (!guest) return;
    const previous = guest.profile;
    guest.profile = {
      ...previous,
      code: profile.code,
      name: profile.name,
      color: profile.color,
      title: profile.title,
      status: profile.status,
      collectionCount: profile.collectionCount,
      uniqueCount: profile.uniqueCount,
      collectionValue: profile.collectionValue,
      favoriteCardId: profile.favoriteCardId,
      lastSeen: now,
    };
    guest.lastSeen = now;
    if (
      previous.name !== guest.profile.name ||
      previous.color !== guest.profile.color ||
      previous.title !== guest.profile.title ||
      previous.status !== guest.profile.status ||
      previous.collectionCount !== guest.profile.collectionCount ||
      previous.uniqueCount !== guest.profile.uniqueCount ||
      previous.collectionValue !== guest.profile.collectionValue ||
      previous.favoriteCardId !== guest.profile.favoriteCardId
    ) {
      this.emit(now);
    }
  }

  touchGuest(guestId: string, now = Date.now()): void {
    const guest = this.guests.get(guestId);
    if (!guest) return;
    guest.lastSeen = now;
    guest.profile.lastSeen = now;
    if (guest.profile.status === 'away') {
      guest.profile.status = 'online';
      this.emit(now);
    }
  }

  removeGuest(guestId: string, now = Date.now()): void {
    const guest = this.guests.get(guestId);
    if (!guest) return;
    this.guests.delete(guestId);
    this.pushSystemMessage(`${guest.profile.name} quitte le paddock.`, now);
    this.emit(now);
  }

  setGuestTyping(guestId: string, typing: boolean, now = Date.now()): void {
    const guest = this.guests.get(guestId);
    if (!guest) return;
    guest.typingUntil = typing ? now + 4_500 : 0;
    if (Boolean(guest.profile.typing) !== typing) {
      guest.profile.typing = typing;
      this.emit(now);
    }
  }

  handleGuestChat(guestId: string, rawText: string, replyToId?: string, now = Date.now()): boolean {
    const guest = this.guests.get(guestId);
    if (!guest) return false;
    guest.chatTimes = guest.chatTimes.filter((time) => now - time < CHAT_RATE_WINDOW);
    if (guest.chatTimes.length >= CHAT_RATE_LIMIT) return false;
    const text = cleanPaddockText(rawText);
    if (!text) return false;
    guest.chatTimes.push(now);
    guest.lastSeen = now;
    guest.profile.lastSeen = now;
    guest.profile.typing = false;
    guest.typingUntil = 0;
    const message = this.addMessage(guest.profile, text, now, this.replyRef(replyToId));
    this.lastHumanMessageAt = now;
    this.queueReplies(text, guest.profile, message);
    this.emit(now);
    return true;
  }

  handleHostChat(rawText: string, replyToId?: string, now = Date.now()): boolean {
    const text = cleanPaddockText(rawText);
    if (!text) return false;
    const message = this.addMessage(this.hostProfile, text, now, this.replyRef(replyToId));
    this.lastHumanMessageAt = now;
    this.queueReplies(text, this.hostProfile, message);
    this.emit(now);
    return true;
  }

  /** Resolve a client-supplied id against the room's own history. */
  private replyRef(replyToId?: string): PaddockReplyRef | undefined {
    const id = typeof replyToId === 'string' ? replyToId.slice(0, 64) : '';
    if (!id) return undefined;
    const target = this.messages.find((message) => message.id === id);
    if (!target || target.authorKind === 'system') return undefined;
    return { id: target.id, authorName: target.authorName, text: target.text.slice(0, 140) };
  }

  handleActivity(actorId: string, input: PaddockActivityInput, now = Date.now()): boolean {
    if (!input || typeof input !== 'object') return false;
    if (!['pack', 'market', 'trade', 'auction'].includes(input.kind)) return false;
    const actor =
      actorId === this.hostId ? this.hostProfile : this.guests.get(actorId)?.profile;
    if (!actor) return false;
    const card =
      typeof input.cardId === 'string' && CARD_BY_ID.has(input.cardId) ? CARD_BY_ID.get(input.cardId) : undefined;
    this.addEvent({ author: actor, kind: input.kind, text: '', card }, now);
    // Rare pulls deserve a small reaction, even when they come from the host.
    if (input.kind === 'pack' && card && RARITIES[card.rarity].order >= 3) {
      const responders = this.onlineBots().filter((bot) => bot.preset.key !== 'monaco');
      if (responders.length > 0 && this.rng() < 0.5) {
        const bot = responders[Math.floor(this.rng() * responders.length)];
        const text = buildBotEventReaction(bot.preset, this.events[this.events.length - 1], this.rng);
        if (text) this.pending.push({ botId: bot.profile.id, text, dueAt: now + 1_200 + this.rng() * 2_500 });
      }
    }
    this.emit(now);
    return true;
  }

  tick(now = Date.now()): void {
    let dirty = false;

    for (const guest of this.guests.values()) {
      if (guest.profile.typing && guest.typingUntil > 0 && now >= guest.typingUntil) {
        guest.profile.typing = false;
        guest.typingUntil = 0;
        dirty = true;
      }
    }

    for (const bot of this.bots) {
      if (bot.profile.status === 'away') {
        if (now >= bot.awayUntil) {
          bot.profile.status = 'online';
          bot.profile.lastSeen = now;
          bot.nextActionAt = now + 2_000 + Math.floor(this.rng() * 7_000);
          this.addEvent(
            {
              author: bot.profile,
              kind: 'join',
              text: `${bot.profile.name} est de retour dans le paddock.`,
            },
            now,
          );
          dirty = true;
        }
        continue;
      }

      if (bot.typingText) {
        if (now >= bot.typingUntil) {
          const text = bot.typingText;
          const replyTo = bot.typingReplyTo;
          const onDelivered = bot.typingOnDelivered;
          bot.typingText = null;
          bot.typingUntil = 0;
          bot.typingReplyTo = undefined;
          bot.typingOnDelivered = undefined;
          bot.profile.typing = false;
          bot.lastSpokeAt = now;
          this.lastBotSpokeAt = now;
          bot.nextActionAt = now + 16_000 + Math.floor(this.rng() * 34_000);
          const message = this.addMessage(bot.profile, text, now, replyTo);
          onDelivered?.(message);
          dirty = true;
        }
        continue;
      }

      if (now >= bot.nextActionAt) {
        this.chooseBotAction(bot, now);
        dirty = true;
      }
    }

    if (this.pending.length > 0 && !this.bots.some((bot) => Boolean(bot.typingText))) {
      const canSpeak = this.lastBotSpokeAt === 0 || now - this.lastBotSpokeAt >= BOT_GAP;
      if (canSpeak) {
        const index = this.pending.findIndex(
          (line) => line.dueAt <= now && this.bots.some((bot) => bot.profile.id === line.botId && bot.profile.status === 'online'),
        );
        if (index >= 0) {
          const [next] = this.pending.splice(index, 1);
          const bot = this.bots.find((candidate) => candidate.profile.id === next.botId);
          if (bot) {
            this.startBotTyping(bot, next.text, now, next.replyTo);
            dirty = true;
          }
        }
      }
    }

    if (this.maybeStartBotThread(now)) dirty = true;
    else if (this.maybeTradeBetweenBots(now)) dirty = true;
    if (dirty) this.emit(now);
  }

  /**
   * When the room has been quiet for a while, two bots start a short thread.
   * The second line quotes the first one, so the conversation keeps a visible
   * reply chain instead of looking like unrelated ambient lines.
   */
  private maybeStartBotThread(now: number): boolean {
    const quietSince = Math.max(this.startedAt, this.lastHumanMessageAt);
    if (now - quietSince < 18_000) return false;
    if (now - this.lastBotThreadAt < 45_000) return false;
    if (this.pending.length > 0 || this.bots.some((bot) => Boolean(bot.typingText))) return false;
    if (this.rng() > 0.35) return false;
    const online = this.onlineBots();
    if (online.length < 2) return false;
    const first = online[Math.floor(this.rng() * online.length)];
    const others = online.filter((bot) => bot.profile.id !== first.profile.id);
    const second = others[Math.floor(this.rng() * others.length)];
    if (!second) return false;
    const firstFavorite = first.profile.favoriteCardId ? CARD_BY_ID.get(first.profile.favoriteCardId) : undefined;
    const secondFavorite = second.profile.favoriteCardId ? CARD_BY_ID.get(second.profile.favoriteCardId) : undefined;
    const recent = [...this.messages.slice(-10).map((message) => message.text), ...this.pending.map((line) => line.text)];
    const firstText = buildBotAmbient(first, { favoriteCard: firstFavorite, rng: this.rng, recent });
    const secondText = buildBotReply(second.preset, firstText, {
      playerName: first.profile.name,
      favoriteCard: secondFavorite,
      playerCard: firstFavorite,
      collection: {
        count: first.profile.collectionCount,
        unique: first.profile.uniqueCount,
        value: first.profile.collectionValue,
      },
      history: this.messages.slice(-10).map((message) => ({
        author: message.authorName,
        text: message.text,
        bot: message.authorKind === 'bot',
      })),
      rng: this.rng,
    });
    this.lastBotThreadAt = now;
    this.startBotTyping(first, firstText, now, undefined, (message) => {
      this.pending.push({
        botId: second.profile.id,
        text: secondText,
        dueAt: Date.now() + 1_200 + this.rng() * 2_500,
        replyTo: { id: message.id, authorName: first.profile.name, text: firstText },
      });
    });
    return true;
  }

  /**
   * Two bots can close a real deal on their own: one card leaves each
   * collection, then the pair plays the exchange out in the chat. The swap
   * also lands in the game activity feed, so the paddock never fakes a trade.
   */
  private maybeTradeBetweenBots(now: number): boolean {
    const quietSince = Math.max(this.startedAt, this.lastHumanMessageAt);
    if (now - quietSince < 15_000) return false;
    if (now - this.lastBotTradeAt < 60_000) return false;
    if (this.rng() > 0.6) return false;
    const online = this.onlineBots().filter((bot) => !bot.typingText);
    if (online.length < 2) return false;
    const first = online[Math.floor(this.rng() * online.length)];
    const others = online.filter((bot) => bot.profile.id !== first.profile.id);
    const second = others[Math.floor(this.rng() * others.length)];
    if (!second) return false;
    const state = gameStore.getSnapshot().state;
    // One of your outgoing offers already locks the bot inventories.
    if (state.trades.some((trade) => trade.direction === 'outgoing' && trade.status === 'proposed')) {
      return false;
    }
    const firstCollector = collectorForPaddockBot(first.profile, state);
    const secondCollector = collectorForPaddockBot(second.profile, state);
    if (!firstCollector || !secondCollector) return false;
    const result = gameStore.tradeBetweenCollectors(firstCollector.id, secondCollector.id);
    if (!result.ok || !result.data) return false;

    const { aCard, bCard } = result.data;
    this.lastBotTradeAt = now;
    this.addEvent({ author: second.profile, kind: 'trade', text: '', card: aCard }, now);
    const firstText = `${second.profile.name}, je te prends ${bCard.name} et je te laisse ${aCard.name}. Bon deal ?`;
    const secondText = `Bon deal. ${aCard.name} est à moi, ${bCard.name} est à toi.`;
    this.startBotTyping(first, firstText, now, undefined, (message) => {
      this.pending.push({
        botId: second.profile.id,
        text: secondText,
        dueAt: Date.now() + 1_400 + this.rng() * 2_600,
        replyTo: { id: message.id, authorName: first.profile.name, text: firstText },
      });
    });
    return true;
  }

  private onlineBots(): PaddockBot[] {
    return this.bots.filter((bot) => bot.profile.status === 'online');
  }

  private chooseBotAction(bot: PaddockBot, now: number): void {
    // A player is waiting for an answer: silence the ambient chatter first.
    if (now - this.lastHumanMessageAt < 12_000) {
      bot.nextActionAt = now + 5_000;
      return;
    }
    const roll = this.rng();
    if (roll < 0.54) {
      const favorite = bot.profile.favoriteCardId ? CARD_BY_ID.get(bot.profile.favoriteCardId) : undefined;
      const text = buildBotAmbient(bot, {
        favoriteCard: favorite,
        rng: this.rng,
        recent: [...this.messages.slice(-10).map((message) => message.text), ...this.pending.map((line) => line.text)],
      });
      this.startBotTyping(bot, text, now);
      return;
    }
    if (roll < 0.84) {
      const card = pickBotEventCard(this.rng);
      bot.profile.collectionCount += 1;
      bot.profile.collectionValue += Math.round(card.baseValue * (0.7 + this.rng() * 0.8));
      bot.profile.lastSeen = now;
      const kind: PaddockEventKind = this.rng() < 0.72 ? 'pack' : this.rng() < 0.55 ? 'market' : 'auction';
      const eventCount = this.events.length;
      this.addEvent({ author: bot.profile, kind, text: '', card }, now);
      if (RARITIES[card.rarity].order >= 3 && this.events.length > eventCount && this.rng() < 0.35) {
        const responders = this.onlineBots().filter((candidate) => candidate.profile.id !== bot.profile.id);
        if (responders.length > 0) {
          const responder = responders[Math.floor(this.rng() * responders.length)];
          const reaction = buildBotEventReaction(responder.preset, this.events[this.events.length - 1], this.rng);
          if (reaction) {
            this.pending.push({
              botId: responder.profile.id,
              text: reaction,
              dueAt: now + 1_500 + this.rng() * 3_500,
            });
          }
        }
      }
      bot.nextActionAt = now + 24_000 + Math.floor(this.rng() * 45_000);
      return;
    }

    bot.profile.status = 'away';
    bot.profile.lastSeen = now;
    bot.typingText = null;
    bot.profile.typing = false;
    bot.awayUntil = now + 40_000 + Math.floor(this.rng() * 110_000);
    this.addEvent(
      {
        author: bot.profile,
        kind: 'join',
        text: `${bot.profile.name} s'éloigne du clavier.`,
      },
      now,
    );
  }

  private startBotTyping(
    bot: PaddockBot,
    text: string,
    now: number,
    replyTo?: PaddockReplyRef,
    onDelivered?: (message: PaddockMessage) => void,
  ): void {
    if (bot.profile.status !== 'online' || bot.typingText) return;
    const clean = cleanPaddockText(text);
    if (!clean) return;
    bot.typingText = clean;
    bot.typingReplyTo = replyTo;
    bot.typingOnDelivered = onDelivered;
    bot.profile.typing = true;
    const base = 650 + clean.length * 34;
    const duration = Math.min(7_000, Math.max(1_100, base * bot.preset.pace));
    bot.typingUntil = now + duration;
  }

  private queueGreeting(playerName: string, now: number): void {
    const online = this.onlineBots();
    if (online.length === 0) return;
    const bot = online[Math.floor(this.rng() * online.length)];
    this.pending.push({
      botId: bot.profile.id,
      text: buildBotGreeting(bot.preset, playerName, this.rng),
      dueAt: now + 1_800 + this.rng() * 4_000,
    });
  }

  private queueReplies(text: string, author: PaddockProfile, source?: PaddockMessage): void {
    const normalized = text.toLowerCase();
    if (normalized.length < 2) return;
    const online = this.onlineBots();
    if (online.length === 0) return;

    const mentioned = online.filter((bot) => normalized.includes(bot.profile.name.toLowerCase()) || /\bbot\b/.test(normalized));
    const wantsAnswer = mentioned.length > 0 || text.includes('?');
    // Someone typed in the room: at least one bot always answers. A question
    // can wake a second voice, but never silence.
    const count = mentioned.length > 0 ? 1 : wantsAnswer && this.rng() < 0.3 ? 2 : 1;

    // When you call a bot by name, that bot answers. Otherwise any online bot can join.
    const available = (mentioned.length > 0 ? mentioned : online).slice();
    const history = this.messages.slice(-10).map((message) => ({
      author: message.authorName,
      text: message.text,
      bot: message.authorKind === 'bot',
    }));
    const playerCard = author.favoriteCardId ? CARD_BY_ID.get(author.favoriteCardId) : undefined;
    const replyTo = source
      ? { id: source.id, authorName: source.authorName, text: source.text }
      : undefined;
    const quoted = source?.replyTo;
    for (let i = 0; i < count; i++) {
      if (available.length === 0) break;
      if (this.pending.length >= 6) break;
      const index = Math.floor(this.rng() * available.length);
      const [bot] = available.splice(index, 1);
      const favorite = bot.profile.favoriteCardId ? CARD_BY_ID.get(bot.profile.favoriteCardId) : undefined;
      const reply = buildBotReply(bot.preset, text, {
        playerName: author.name,
        favoriteCard: favorite,
        playerCard,
        collection: {
          count: author.collectionCount,
          unique: author.uniqueCount,
          value: author.collectionValue,
        },
        history,
        replyTo: quoted,
        rng: this.rng,
      });
      const aiRequest = hasPaddockAI()
        ? askPaddockAI({
            botName: bot.profile.name,
            motto: bot.preset.motto,
            style: bot.preset.style,
            tags: bot.preset.tags,
            favoriteCard: favorite?.name,
            playerName: author.name,
            playerUnique: author.uniqueCount,
            playerCard: playerCard?.name,
            history,
            message: text,
            replyTo: quoted?.text,
            replyToAuthor: quoted?.authorName,
          })
        : Promise.resolve(null);
      void this.deliverReply(bot.profile.id, reply, aiRequest, i, replyTo);
    }
  }

  /** Waits briefly for the real model, then lets the local line speak instead. */
  private async deliverReply(
    botId: string,
    fallback: string,
    aiRequest: Promise<string | null>,
    slot: number,
    replyTo?: PaddockReplyRef,
  ): Promise<void> {
    // Show the bot thinking while the model works, so the room never looks
    // empty right after the player sends a line.
    const early = this.bots.find((candidate) => candidate.profile.id === botId);
    if (early && early.profile.status === 'online') {
      early.profile.typing = true;
      early.typingUntil = Date.now() + 11_000;
      this.emit(Date.now());
    }
    let text = fallback;
    if (hasPaddockAI()) {
      const ai = await Promise.race([
        aiRequest,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 9_000)),
      ]);
      if (ai) text = ai;
    }
    // The chosen bot may have stepped away during the model call. Any online
    // bot can carry the answer rather than let the room fall silent.
    let bot = this.bots.find((candidate) => candidate.profile.id === botId);
    if (!bot || bot.profile.status !== 'online') {
      const online = this.onlineBots();
      if (online.length === 0) {
        if (early) {
          early.profile.typing = false;
          early.typingUntil = 0;
        }
        return;
      }
      bot = online[Math.floor(this.rng() * online.length)];
    }
    // A replacement bot must carry the line, not the bot that left.
    if (early && early.profile.id !== bot.profile.id) {
      early.profile.typing = false;
      early.typingUntil = 0;
    }
    if (this.pending.length >= 8) {
      if (early) {
        early.profile.typing = false;
        early.typingUntil = 0;
      }
      return;
    }
    this.pending.push({
      botId: bot.profile.id,
      text,
      dueAt: Date.now() + 350 + this.rng() * 900 + slot * 500,
      replyTo,
    });
    this.emit(Date.now());
  }

  private pushSystemMessage(text: string, now: number): void {
    this.messages.push({
      id: `msg_system_${now}_${this.sequence++}`,
      authorId: 'system',
      authorName: 'Paddock',
      authorColor: '#8b93a1',
      authorKind: 'system',
      text: cleanPaddockText(text, 180),
      at: now,
    });
    this.trimMessages();
  }

  private addMessage(
    author: PaddockProfile,
    text: string,
    now: number,
    replyTo?: PaddockReplyRef,
  ): PaddockMessage {
    const message: PaddockMessage = {
      id: uid('msg'),
      authorId: author.id,
      authorName: author.name,
      authorColor: author.color,
      authorKind: author.kind,
      text,
      at: now,
      ...(replyTo ? { replyTo } : {}),
    };
    this.messages.push(message);
    this.trimMessages();
    return message;
  }

  private trimMessages(): void {
    if (this.messages.length > PADDOCK_MAX_MESSAGES) this.messages = this.messages.slice(-PADDOCK_MAX_MESSAGES);
  }

  private addEvent(input: RoomEventInput, now: number): void {
    this.events.push({
      id: uid('evt'),
      authorId: input.author.id,
      authorName: input.author.name,
      authorKind: input.author.kind,
      kind: input.kind,
      text: eventText(input.author, input),
      at: now,
      cardId: input.card?.id,
      rarity: input.card?.rarity,
    });
    if (this.events.length > PADDOCK_MAX_EVENTS) this.events = this.events.slice(-PADDOCK_MAX_EVENTS);
  }

  private emit(now: number): void {
    this.revision += 1;
    this.onSnapshot(this.snapshot(now));
  }
}

export function sanitizeActivityInput(raw: unknown): PaddockActivityInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const kind = input.kind;
  if (kind !== 'pack' && kind !== 'market' && kind !== 'trade' && kind !== 'auction') return null;
  return {
    kind,
    cardId: typeof input.cardId === 'string' && CARD_BY_ID.has(input.cardId) ? input.cardId : undefined,
    packId: typeof input.packId === 'string' ? input.packId.slice(0, 32) : undefined,
  };
}

export function sanitizeMessageText(raw: unknown): string {
  return cleanPaddockText(raw, PADDOCK_MAX_TEXT);
}
