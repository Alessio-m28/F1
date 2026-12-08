import { CARD_BY_ID, CATALOG } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import { uniqueOwned } from './collection';
import { buildMarketContext, collectionValue } from './economy';
import type { GameState } from './gameTypes';
import { hashString, seededRandom } from '../utils/format';
import { friendCode, normalizeFriendCode } from './friends';

/**
 * Shared contracts and bot behaviour for the Paddock, the game's live room.
 *
 * The Paddock is deliberately peer-to-peer: GitHub Pages serves a static app,
 * so the first visitor hosts a PeerJS room and relays snapshots to the others.
 * Bots are simulated by the host and clearly labelled in the UI. They are not
 * fake "real players": they have a scheduled, fallible conversational rhythm
 * so an empty lobby still feels alive.
 */

export const PADDOCK_HOST_ID = 'f1-legends-paddock-v1';
export const PADDOCK_ROOM_NAME = 'Paddock public';
export const PADDOCK_MAX_MESSAGES = 70;
export const PADDOCK_MAX_EVENTS = 32;
export const PADDOCK_MAX_TEXT = 240;
export const PADDOCK_MAX_GUESTS = 7;

export type PaddockStatus = 'connecting' | 'live' | 'local' | 'error';
export type PaddockRole = 'host' | 'guest' | 'local' | 'none';
export type PaddockPresence = 'online' | 'away';
export type PaddockAuthorKind = 'player' | 'bot' | 'system';
export type PaddockEventKind = 'pack' | 'market' | 'trade' | 'auction' | 'join';

export interface PaddockProfile {
  id: string;
  /** Shareable friend code (real players only); bots have none. */
  code?: string;
  name: string;
  color: string;
  kind: 'player' | 'bot';
  title: string;
  status: PaddockPresence;
  typing?: boolean;
  collectionCount: number;
  uniqueCount: number;
  collectionValue: number;
  favoriteCardId?: string;
  joinedAt: number;
  lastSeen: number;
  isHost?: boolean;
}

export interface PaddockMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  authorKind: PaddockAuthorKind;
  text: string;
  at: number;
}

export interface PaddockEvent {
  id: string;
  authorId: string;
  authorName: string;
  authorKind: PaddockAuthorKind;
  kind: PaddockEventKind;
  text: string;
  at: number;
  rarity?: RarityKey;
  cardId?: string;
}

export interface PaddockSnapshot {
  version: 1;
  revision: number;
  room: string;
  hostId: string;
  players: PaddockProfile[];
  messages: PaddockMessage[];
  events: PaddockEvent[];
  startedAt: number;
  serverTime: number;
}

export interface PaddockActivityInput {
  kind: PaddockEventKind;
  cardId?: string;
  packId?: string;
}

export type PaddockClientMessage =
  | { type: 'hello'; profile: PaddockProfile }
  | { type: 'profile'; profile: PaddockProfile }
  | { type: 'chat'; text: string }
  | { type: 'typing'; typing: boolean }
  | { type: 'activity'; activity: PaddockActivityInput }
  | { type: 'ping' };

export type PaddockHostMessage =
  | { type: 'welcome'; youId: string; snapshot: PaddockSnapshot }
  | { type: 'snapshot'; snapshot: PaddockSnapshot }
  | { type: 'full' }
  | { type: 'pong' };

const PLAYER_COLORS = ['#e10600', '#3d8bff', '#47d16c', '#ffcc4d', '#b06bff', '#ff8000', '#4ce0d2', '#ff7a9c'];

export function paddockColor(seed: string): string {
  return PLAYER_COLORS[hashString(seed) % PLAYER_COLORS.length];
}

export function cleanPaddockText(value: unknown, max = PADDOCK_MAX_TEXT): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function cleanPaddockName(value: unknown): string {
  const clean = cleanPaddockText(value, 24).replace(/[<>]/g, '');
  return clean || 'Collectionneur';
}

function profileTitle(unique: number): string {
  if (unique >= 500) return 'Historien du paddock';
  if (unique >= 250) return 'Collectionneur confirmé';
  if (unique >= 100) return 'Chasseur de cartes';
  if (unique >= 30) return 'Rookie ambitieux';
  if (unique > 0) return 'Débutant prometteur';
  return 'Nouveau dans le paddock';
}

function bestOwnedCard(state: GameState): CardDef | undefined {
  const favorite = state.collection.find((owned) => owned.favorite);
  const favoriteCard = favorite ? CARD_BY_ID.get(favorite.cardId) : undefined;
  if (favoriteCard) return favoriteCard;
  return Array.from(uniqueOwned(state).values())
    .map((entry) => entry.card)
    .sort((a, b) => {
      const byRarity = RARITIES[b.rarity].order - RARITIES[a.rarity].order;
      return byRarity !== 0 ? byRarity : b.baseValue - a.baseValue;
    })[0];
}

export function buildPaddockProfile(
  state: GameState,
  options: { id: string; joinedAt: number; kind?: 'player'; name?: string; color?: string },
): PaddockProfile {
  const unique = uniqueOwned(state);
  const showcase = bestOwnedCard(state);
  const value = collectionValue(state.collection, buildMarketContext(state));
  const name = cleanPaddockName(options.name ?? state.playerName);
  return {
    id: options.id,
    code: friendCode(state.playerId, state.createdAt),
    name,
    color: options.color ?? paddockColor(state.playerId),
    kind: options.kind ?? 'player',
    title: profileTitle(unique.size),
    status: 'online',
    typing: false,
    collectionCount: state.collection.length,
    uniqueCount: unique.size,
    collectionValue: Math.round(value),
    favoriteCardId: showcase?.id,
    joinedAt: options.joinedAt,
    lastSeen: Date.now(),
    isHost: false,
  };
}

/** Guests are untrusted input: derive the identity and cap every statistic. */
export function sanitizePaddockProfile(raw: unknown, assignedId: string, now = Date.now()): PaddockProfile | null {
  if (!raw || typeof raw !== 'object') return null;
  const input = raw as Record<string, unknown>;
  const uniqueCount = Math.max(0, Math.min(1_000_000, Math.floor(Number(input.uniqueCount) || 0)));
  const collectionCount = Math.max(uniqueCount, Math.min(1_000_000, Math.floor(Number(input.collectionCount) || 0)));
  const collectionValue = Math.max(0, Math.min(1_000_000_000_000, Math.floor(Number(input.collectionValue) || 0)));
  const favoriteCardId =
    typeof input.favoriteCardId === 'string' && CARD_BY_ID.has(input.favoriteCardId)
      ? input.favoriteCardId
      : undefined;
  const requestedColor =
    typeof input.color === 'string' && /^#[0-9a-f]{6}$/i.test(input.color) ? input.color : undefined;
  return {
    id: assignedId,
    code: typeof input.code === 'string' ? normalizeFriendCode(input.code) ?? undefined : undefined,
    name: cleanPaddockName(input.name),
    color: requestedColor ?? paddockColor(assignedId),
    kind: 'player',
    title: profileTitle(uniqueCount),
    status: input.status === 'away' ? 'away' : 'online',
    typing: false,
    collectionCount,
    uniqueCount,
    collectionValue,
    favoriteCardId,
    joinedAt: now,
    lastSeen: now,
    isHost: false,
  };
}

/* ------------------------------------------------------------------ bots */

export type BotStyle = 'passion' | 'analyst' | 'hunter' | 'funny' | 'veteran' | 'deadpan' | 'friendly' | 'monaco';

export interface BotPreset {
  key: string;
  name: string;
  color: string;
  title: string;
  style: BotStyle;
  /** Typing-speed multiplier: below 1 is fast, above 1 is slow. */
  pace: number;
  tags: string[];
  motto: string;
}

export const BOT_PRESETS: BotPreset[] = [
  {
    key: 'tifoso',
    name: 'Tifoso_88',
    color: '#e10600',
    title: 'Cœur Ferrari',
    style: 'passion',
    pace: 0.82,
    tags: ['Ferrari', 'Leclerc', 'Sainz'],
    motto: 'Forza, même quand la stratégie fait mal.',
  },
  {
    key: 'gridghost',
    name: 'GridGhost',
    color: '#8b93a1',
    title: 'Analyste de la grille',
    style: 'analyst',
    pace: 1.08,
    tags: ['McLaren', 'Williams', 'Senna'],
    motto: 'Les chiffres ne mentent pas, les stands si.',
  },
  {
    key: 'apex',
    name: 'ApexHuntress',
    color: '#b06bff',
    title: 'Chasseuse d’Iconiques',
    style: 'hunter',
    pace: 0.9,
    tags: ['Verstappen', 'Red Bull', 'McLaren'],
    motto: 'Late braking, late bidding.',
  },
  {
    key: 'boxbox',
    name: 'BoxBox_Ben',
    color: '#47d16c',
    title: 'Stratège du dimanche',
    style: 'funny',
    pace: 0.74,
    tags: ['Ferrari', 'Strategy'],
    motto: 'Box box box… pour acheter.',
  },
  {
    key: 'silver',
    name: 'SilverArrow',
    color: '#c8ced8',
    title: 'Vétéran argenté',
    style: 'veteran',
    pace: 1.22,
    tags: ['Mercedes', 'Hamilton', 'Lauda'],
    motto: 'L’argent ne rouille pas.',
  },
  {
    key: 'papaya',
    name: 'PapayaLou',
    color: '#ff8000',
    title: 'Papaya rules',
    style: 'friendly',
    pace: 0.95,
    tags: ['McLaren', 'Norris', 'Piastri'],
    motto: 'Papaya rules, papaya cards.',
  },
  {
    key: 'kimi',
    name: 'KimiFan4Ever',
    color: '#7dd3fc',
    title: 'Bwoah',
    style: 'deadpan',
    pace: 1.38,
    tags: ['Kimi', 'Ferrari', 'McLaren'],
    motto: 'Bwoah. Just collecting.',
  },
  {
    key: 'monaco',
    name: 'MonacoMick',
    color: '#3d8bff',
    title: 'Rascasse resident',
    style: 'monaco',
    pace: 1.12,
    tags: ['Monaco', 'Monte Carlo', 'Leclerc'],
    motto: 'Rascasse est à moi.',
  },
];

export interface PaddockBot {
  preset: BotPreset;
  profile: PaddockProfile;
  typingText: string | null;
  typingUntil: number;
  nextActionAt: number;
  awayUntil: number;
  lastSpokeAt: number;
}

function pickCardForBot(preset: BotPreset, rng: () => number): CardDef {
  const tagged = CATALOG.filter(
    (card) =>
      card.category !== 'meme' &&
      RARITIES[card.rarity].order >= 2 &&
      preset.tags.some((tag) => card.tags.some((cardTag) => cardTag.toLowerCase().includes(tag.toLowerCase()))),
  );
  const pool = tagged.length > 0 ? tagged : CATALOG.filter((card) => card.category !== 'meme');
  return pool[Math.floor(rng() * pool.length)];
}

export function createBotRuntimes(seed: number, now = Date.now()): PaddockBot[] {
  const rng = seededRandom(hashString(`paddock-bots:${seed}`));
  return BOT_PRESETS.map((preset, index) => {
    const uniqueCount = 55 + Math.floor(rng() * 540);
    const collectionCount = uniqueCount + Math.floor(rng() * Math.max(10, uniqueCount * 0.28));
    const favorite = pickCardForBot(preset, rng);
    const online = index < 4;
    return {
      preset,
      profile: {
        id: `bot-${preset.key}`,
        name: preset.name,
        color: preset.color,
        kind: 'bot',
        title: preset.title,
        status: online ? 'online' : 'away',
        typing: false,
        collectionCount,
        uniqueCount,
        collectionValue: Math.round(12_000 + uniqueCount * (420 + rng() * 380)),
        favoriteCardId: favorite.id,
        joinedAt: now - Math.floor((1 + rng() * 80) * 86_400_000),
        lastSeen: now - Math.floor(rng() * 90_000),
      },
      typingText: null,
      typingUntil: 0,
      nextActionAt: now + 2_500 + index * 1_700 + Math.floor(rng() * 4_000),
      awayUntil: online ? 0 : now + 45_000 + Math.floor(rng() * 120_000),
      lastSpokeAt: 0,
    };
  });
}

const GREETING_LINES = [
  'yo {name}, bienvenue dans le paddock',
  'salut {name}, installe-toi',
  'ah, {name} qui débarque. tu ouvres des boosters ou tu viens juste regarder ?',
  'bienvenue {name}. les bonnes cartes sont déjà prises, mais il en reste',
  'hey {name}. t’es plutôt Ferrari, McLaren ou chaos ?',
  'bonsoir {name}, le paddock est calme ce soir',
];

const PACK_LINES = [
  't’as sorti quoi ? j’ai eu trois communes et un doublon, classique',
  'les boosters classiques sont généreux en émotions, moins en épiques',
  'j’ouvre les miens le soir, ça évite de voir la chance des autres',
  'j’ai claqué mes dernières ouvertures dans un ULTRA. zéro regret, enfin presque',
  'mon dernier booster m’a sorti une rare que j’avais déjà. le jeu me teste',
  'attends, tu gardes tes boosters ou tu ouvres tout de suite ?',
];

const RARE_LINES = [
  'gg, ça mérite une capture',
  'la chance. mon dernier épique date de mardi',
  'tu l’as eue dans quel booster ?',
  'ok celle-là est belle. ne la vends pas trop vite',
  'j’ai vu passer une mythique hier. depuis je regarde mes communes avec haine',
  'franchement gg. moi je suis en pleine série de doublons',
];

const MARKET_LINES = [
  'les prix sont chauds en ce moment, je regarde sans acheter',
  'j’ai vendu une rare au-dessus de la cote hier, le marché est bizarre',
  'attends dimanche, les vendeurs craquent souvent',
  'quelqu’un sait si les Légendaires montent ? j’ai deux exemplaires en trop',
  'moi j’achète uniquement ce que je ne trouve pas dans les boosters',
  'la commission de 5 %, c’est le vrai adversaire du collectionneur',
];

const TRADE_LINES = [
  'ça dépend, tu as des Ferrari ?',
  'montre ta collection, on peut voir',
  'je trade jamais mes favoris, mais le reste est ouvert',
  'un échange équitable, c’est un mythe. mais on peut essayer',
  'tu cherches quelle carte ? j’ai peut-être un doublon',
];

const BOT_LINES = [
  'ouais, bot. mais j’ai des opinions très humaines sur la stratégie Ferrari',
  'je suis un bot du paddock. mon temps de réaction est excellent, mon garage est fictif',
  'bot, oui. ça ne m’empêche pas d’avoir un avis sur Senna',
  'on me paie en pixels et en discussions de paddock',
];

const THANKS_LINES = ['pas de souci', 'de rien', 'avec plaisir'];

const F1_LINES = [
  'le paddock d’aujourd’hui est trop propre, il manquait les flammes',
  'Senna sous la pluie, c’est encore le fond d’écran',
  'je suis incapable d’être objectif sur Kimi',
  'la saison 2021 m’a coûté dix ans de vie',
  'Ferrari pourrait gagner avec une voiture de sécurité et réussir à la perdre',
  'Monza, Spa, Suzuka. trois circuits, trois raisons de veiller tard',
  'les livrées des années 2000 avaient un vrai goût de chaos',
  'Alonso est encore là et franchement, respect',
];

const GENERIC_LINES = [
  'ça se discute',
  'tu penses quoi de la saison 2021 ?',
  'j’ai encore regardé Spa 98, je ne m’en remets pas',
  'le paddock est calme, c’est louche',
  'je me tâte à ouvrir mes boosters ou à attendre 20',
  'quelqu’un a déjà complété la série Ferrari ?',
  'les communes ont aussi leur charme. enfin, c’est ce que je me dis',
];

const STYLE_LINES: Record<BotStyle, string[]> = {
  passion: ['forza, même quand ça fait mal', 'je crois encore au titre, ne me réveille pas', 'une Ferrari, c’est un sentiment'],
  analyst: ['statistiquement, les prix montent après une bonne course', 'j’ai sorti 18 % d’épiques sur mon dernier lot', 'le marché manque de vrais vendeurs'],
  hunter: ['je chasse l’iconique, le reste est du décor', 'les mythiques ne se vendent pas, elles se gardent', 'montre-moi ta plus rare'],
  funny: ['le plan stratégique était parfait jusqu’au premier virage', 'je suis en pneus tendres et en retard', 'box box box, je vais chercher un café'],
  veteran: ['les jeunes pilotes sont rapides, les vieilles cartes sont éternelles', 'j’ai connu les boosters sans animation', 'avant, les livrées sentaient l’essence'],
  deadpan: ['bwoah', 'ok', 'intéressant', 'je regarde'],
  friendly: ['papaya pour toujours', 'on va faire une belle collection ensemble', 'les places sont libres, installe-toi'],
  monaco: ['à Monaco, on ne dépasse pas, on attend l’erreur', 'la Rascasse pardonne rien', 'le paddock est petit mais le prix des cartes ne l’est pas'],
};

const F1_WORDS = [
  'senna',
  'schumacher',
  'verstappen',
  'leclerc',
  'hamilton',
  'alonso',
  'ferrari',
  'mclaren',
  'mercedes',
  'red bull',
  'williams',
  'kimi',
  'vettel',
  'prost',
  'lauda',
  'monaco',
  'spa',
  'monza',
  'suzuka',
];

type BotIntent = 'greeting' | 'pack' | 'rare' | 'market' | 'trade' | 'bot' | 'thanks' | 'f1' | 'generic';

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function detectIntent(text: string): BotIntent {
  const normalized = normalizeText(text);
  if (/\b(bot|robot|ia|simul|intelligence artificielle)\b/.test(normalized)) return 'bot';
  if (/(epique|legendaire|mythique|iconique|gg\b|rare\b)/.test(normalized)) return 'rare';
  if (/(booster|pack|ouvrir|ouverture|pull|tirage)/.test(normalized)) return 'pack';
  if (/(echange|trade|troquer|propose)/.test(normalized)) return 'trade';
  if (/(prix|marche|vendre|vente|acheter|achat|credit|f1c|cote)/.test(normalized)) return 'market';
  if (/(merci|thanks)/.test(normalized)) return 'thanks';
  if (/(salut|bonjour|bonsoir|coucou|hello|welcome|hey|yo\b|wesh)/.test(normalized)) return 'greeting';
  if (F1_WORDS.some((word) => normalized.includes(word))) return 'f1';
  return 'generic';
}

function choose(lines: string[], rng: () => number): string {
  return lines[Math.floor(rng() * lines.length)] ?? lines[0];
}

function withName(line: string, name: string): string {
  return line.replace(/\{name\}/g, name || 'toi');
}

function humanizeBotText(text: string, style: BotStyle, rng: () => number): string {
  let next = text.trim();
  if (!next) return next;
  if (style === 'funny' && rng() < 0.2) next += rng() < 0.5 ? ' mdr' : ' 😅';
  else if (style === 'friendly' && rng() < 0.16) next += ' ✌️';
  else if (style === 'deadpan' && rng() < 0.18) next += '...';
  if (style !== 'analyst' && style !== 'veteran' && rng() < 0.12) {
    next = next.charAt(0).toLowerCase() + next.slice(1);
  }
  if (style !== 'deadpan' && rng() < 0.06) {
    next = next.replace(/\bça\b/i, 'sa').replace(/\bc'est\b/i, 'cest');
  }
  return next.slice(0, PADDOCK_MAX_TEXT);
}

export interface BotReplyContext {
  playerName: string;
  favoriteCard?: CardDef;
  rng: () => number;
}

export function buildBotReply(bot: BotPreset, message: string, context: BotReplyContext): string {
  const intent = detectIntent(message);
  let line: string;
  switch (intent) {
    case 'greeting':
      line = withName(choose(GREETING_LINES, context.rng), context.playerName);
      break;
    case 'pack':
      line = choose(PACK_LINES, context.rng);
      break;
    case 'rare':
      line = choose(RARE_LINES, context.rng);
      break;
    case 'market':
      line = choose(MARKET_LINES, context.rng);
      break;
    case 'trade':
      line = choose(TRADE_LINES, context.rng);
      break;
    case 'bot':
      line = choose(BOT_LINES, context.rng);
      break;
    case 'thanks':
      line = choose(THANKS_LINES, context.rng);
      break;
    case 'f1':
      line = choose(F1_LINES, context.rng);
      break;
    default:
      line = choose(GENERIC_LINES, context.rng);
  }
  if (context.rng() < 0.3) line = `${line} ${choose(STYLE_LINES[bot.style], context.rng)}`;
  if (context.favoriteCard && context.rng() < 0.24) {
    line = `${line} (ma carte préférée reste ${context.favoriteCard.name})`;
  }
  if (message.includes('?')) {
    line = `${line} et toi ?`;
  }
  return humanizeBotText(line, bot.style, context.rng);
}

export function buildBotGreeting(bot: BotPreset, playerName: string, rng: () => number): string {
  return humanizeBotText(withName(choose(GREETING_LINES, rng), playerName), bot.style, rng);
}

export function buildBotEventReaction(bot: BotPreset, event: PaddockEvent, rng: () => number): string | null {
  if (!event.rarity) return null;
  const order = RARITIES[event.rarity].order;
  if (order < 3) return null;
  const card = event.cardId ? CARD_BY_ID.get(event.cardId) : undefined;
  const cardLabel = card ? card.name : 'cette carte';
  if (order >= 5) {
    return humanizeBotText(
      choose(
        [
          `attends, ${event.authorName} sort ${cardLabel} ? gg`,
          `${event.authorName} vient de sortir une ${RARITIES[event.rarity].label.toLowerCase()}. je vais me coucher`,
          `c’est officiel, ${event.authorName} a plus de chance que moi`,
        ],
        rng,
      ),
      bot.style,
      rng,
    );
  }
  if (order === 4) {
    return humanizeBotText(choose([`jolie ${RARITIES[event.rarity].label.toLowerCase()} pour ${event.authorName}`, 'gg, le genre de tirage qui donne envie de rouvrir'], rng), bot.style, rng);
  }
  return humanizeBotText(choose([`joli épique, ${event.authorName}`, 'ça valait le coup de déchirer'], rng), bot.style, rng);
}

export function buildBotAmbient(bot: PaddockBot, context: { favoriteCard?: CardDef; rng: () => number }): string {
  const card = context.favoriteCard;
  const lines = [
    ...STYLE_LINES[bot.preset.style],
    'bon, je viens de regarder les prix des Légendaires. ça pique',
    'je me tâte à ouvrir mes boosters ou à attendre 20',
    'le marché est calme ce soir, c’est louche',
    card ? `j’ai toujours pas réussi à avoir ${card.name} en double` : 'j’ai encore un doublon qui traîne',
    'quelqu’un a déjà complété une série Ferrari ?',
    'les boosters gratuits, c’est le meilleur rythme de jeu',
  ];
  return humanizeBotText(choose(lines, context.rng), bot.preset.style, context.rng);
}

export function botFieldForPreset(preset: BotPreset): string {
  return preset.motto;
}
