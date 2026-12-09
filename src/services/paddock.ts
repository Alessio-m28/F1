import { CARD_BY_ID, CATALOG } from '../data/catalog';
import { RARITIES, byRarityDesc } from '../data/rarities';
import type { CardDef, RarityKey } from '../data/types';
import { uniqueOwned } from './collection';
import { SALE_FEE_PERCENT, buildMarketContext, collectionValue } from './economy';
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

export interface PaddockReplyRef {
  id: string;
  authorName: string;
  text: string;
}

export interface PaddockMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorColor: string;
  authorKind: PaddockAuthorKind;
  text: string;
  at: number;
  /** Snapshot of the message this one answers, so the quote survives trimming. */
  replyTo?: PaddockReplyRef;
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
  | { type: 'chat'; text: string; replyToId?: string }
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
    .sort((a, b) => byRarityDesc(a, b) || b.baseValue - a.baseValue)[0];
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
  /** Quote attached to the line currently being typed. */
  typingReplyTo?: PaddockReplyRef;
  /** Runs after the typed line is delivered, used to chain a bot-to-bot reply. */
  typingOnDelivered?: (message: PaddockMessage) => void;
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
  `la commission de ${SALE_FEE_PERCENT} %, c’est le vrai adversaire du collectionneur`,
];

const TRADE_LINES = [
  'ça dépend, tu as des Ferrari ?',
  'montre ta collection, on peut voir',
  'je trade jamais mes favoris, mais le reste est ouvert',
  'un échange équitable, c’est un mythe. mais on peut essayer',
  'tu cherches quelle carte ? j’ai peut-être un doublon',
  'j’ai des doublons, mais je ne lâche pas mes favoris. tu cherches quoi ?',
  'propose une offre, je regarde la cote avant de dire oui',
  'ça se tente. tu as quoi en double ?',
  'montre-moi deux cartes et on voit si ça colle',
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

type BotIntent =
  | 'greeting'
  | 'pack'
  | 'rare'
  | 'market'
  | 'trade'
  | 'bot'
  | 'thanks'
  | 'f1'
  | 'driver'
  | 'team'
  | 'circuit'
  | 'season'
  | 'collection'
  | 'advice'
  | 'yes'
  | 'no'
  | 'why'
  | 'laugh'
  | 'generic';

const DRIVER_NAMES = [
  'senna', 'prost', 'lauda', 'schumacher', 'hamilton', 'verstappen', 'leclerc', 'alonso', 'vettel', 'raikkonen',
  'kimi', 'norris', 'piastri', 'sainz', 'russell', 'gasly', 'ocon', 'ricciardo', 'button', 'hakkinen', 'mansell',
  'villeneuve', 'montoya', 'fangio', 'clark', 'stewart', 'hunt', 'rosberg', 'barrichello', 'massa', 'webber', 'hill',
  'bottas', 'perez', 'hulkenberg', 'grosjean', 'kubica', 'trulli', 'andretti', 'fittipaldi',
];
const TEAM_NAMES = [
  'ferrari', 'mclaren', 'mercedes', 'red bull', 'williams', 'alpine', 'aston', 'sauber', 'haas', 'renault', 'benetton',
  'lotus', 'brawn', 'jordan', 'toro rosso', 'alphatauri',
];
const CIRCUIT_NAMES = [
  'monaco', 'spa', 'monza', 'suzuka', 'silverstone', 'interlagos', 'imola', 'nurburgring', 'zandvoort', 'las vegas',
  'jeddah', 'qatar', 'singapour', 'baku', 'mexique', 'austin', 'canada', 'australie', 'bahrain', 'portimao', 'mugello',
];

function hasWord(haystack: string, needle: string): boolean {
  return new RegExp(`(^|[^a-z0-9])${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(haystack);
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function detectIntent(text: string): BotIntent {
  const normalized = normalizeText(text);
  if (/\b(bot|robot|ia|simul|intelligence artificielle)\b/.test(normalized)) return 'bot';
  if (/^(oui|ouais|ouaip|carrement|grave|exact|voila|yes|yep|ok)\b/.test(normalized)) return 'yes';
  if (/^(non|nan|nope|bof|jamais|pas vraiment)\b/.test(normalized)) return 'no';
  if (/^(et )?(pourquoi|pk|comment ca|serieux)\b/.test(normalized)) return 'why';
  if (/(mdr|ptdr|lol|haha|😂|🤣)/.test(normalized)) return 'laugh';
  if (/(epique|legendaire|mythique|iconique|gg\b)/.test(normalized)) return 'rare';
  if (/(booster|pack|ouvrir|ouverture|pull|tirage)/.test(normalized)) return 'pack';
  if (/(echange|trade|troquer|propose)/.test(normalized)) return 'trade';
  if (/(prix|marche|vendre|vente|acheter|achat|credit|f1c|cote)/.test(normalized)) return 'market';
  if (/(merci|thanks)/.test(normalized)) return 'thanks';
  if (/(collection|cartes|unique|doublon|complete|vitrine)/.test(normalized)) return 'collection';
  if (/(conseil|astuce|comment faire|aide|debuter|strategi|rentable)/.test(normalized)) return 'advice';
  if (DRIVER_NAMES.some((name) => hasWord(normalized, name))) return 'driver';
  if (TEAM_NAMES.some((name) => hasWord(normalized, name))) return 'team';
  if (CIRCUIT_NAMES.some((name) => hasWord(normalized, name))) return 'circuit';
  if (/(saison|championnat|titre|annee|\b(19|20)\d\d\b)/.test(normalized)) return 'season';
  if (/(salut|bonjour|bonsoir|coucou|hello|welcome|hey|yo\b|wesh)/.test(normalized)) return 'greeting';
  if (F1_WORDS.some((word) => hasWord(normalized, word))) return 'f1';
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

export interface BotChatTurn {
  author: string;
  text: string;
  bot: boolean;
}

export interface BotReplyContext {
  playerName: string;
  /** The bot's own favourite card. */
  favoriteCard?: CardDef;
  /** The card the player keeps on their showcase. */
  playerCard?: CardDef;
  collection?: { count: number; unique: number; value: number };
  /** Last messages of the room, oldest first, current message included. */
  history?: BotChatTurn[];
  /** The message the player explicitly answered, when there is one. */
  replyTo?: PaddockReplyRef;
  rng: () => number;
}

const DRIVER_LINES: Record<string, string[]> = {
  senna: [
    'Senna sous la pluie, c’est encore le sommet. tu le mets premier ?',
    'Senna rendait la pluie injuste. ton top 3, c’est qui ?',
  ],
  prost: ['Prost ne faisait pas de bruit, il prenait les points. tu préfères le style ou le palmarès ?'],
  schumacher: ['Schumacher, c’était le travail avant tout. tu l’as connu en course ?'],
  hamilton: ['Hamilton a changé la préparation des courses. tu le vois encore gagner ?'],
  verstappen: ['Verstappen attaque tout, même sans place. tu aimes ce style ?'],
  leclerc: ['Leclerc mérite mieux que certaines stratégies. tu le crois champion un jour ?'],
  alonso: ['Alonso est encore là, et franchement, respect. tu le mets où ?'],
  raikkonen: ['Kimi disait trois mots et tout le monde comprenait. tu as une autre icône ?'],
  kimi: ['Kimi disait trois mots et tout le monde comprenait. tu as une autre icône ?'],
  norris: ['Norris a le rythme et les blagues. tu le vois champion ?'],
  piastri: ['Piastri ne fait pas de bruit, il prend les points. tu le suis ?'],
  sainz: ['Sainz est un vrai battant. tu le vois où la saison prochaine ?'],
  vettel: ['Vettel, quatre titres et des idées. tu as une course préférée de lui ?'],
  lauda: ['Lauda, c’est le courage et la tête froide. tu connais son retour ?'],
  massa: ['Massa, c’est le cœur et la vitesse. tu le mets où dans ton top ?'],
  bottas: ['Bottas a le rythme et la classe. tu le vois revenir devant ?'],
  perez: ['Perez est un vrai survivant du paddock. tu aimes son style ?'],
  hulkenberg: ['Hulkenberg mérite mieux que son palmarès. tu le suis ?'],
  grosjean: ['Grosjean, c’est le speed et les émotions. tu t’en souviens ?'],
  kubica: ['Kubica, quel retour. tu as suivi son histoire ?'],
  trulli: ['Trulli, c’est la pole et le train de pneus. tu l’as vu courir ?'],
  andretti: ['Andretti, c’est l’Amérique et la F1. tu aimes cette époque ?'],
  fittipaldi: ['Fittipaldi, deux titres et beaucoup de classe. tu le connais ?'],
  hakkinen: ['Hakkinen et Spa 2000. tu t’en souviens ?'],
  button: ['Button champion avec Brawn, l’histoire est folle, non ?'],
  villeneuve: ['Villeneuve a fait mieux que son père. tu aimes cette époque ?'],
};

const TEAM_LINES: Record<string, string[]> = {
  ferrari: ['Ferrari, c’est un sentiment, pas une équipe. tu y crois encore ?'],
  mclaren: ['McLaren est revenu de loin. tu aimes leur livrée ?'],
  mercedes: ['Mercedes a dominé une époque entière. tu as suivi laquelle ?'],
  'red bull': ['Red Bull ne laisse rien au hasard. tu regardes leurs stratégies ?'],
  williams: ['Williams, c’est l’histoire de la F1. tu as une carte de l’époque ?'],
  alpine: ['Alpine cherche encore son cap. tu les vois remonter ?'],
  aston: ['Aston a les moyens. il leur manque quoi, selon toi ?'],
};

const CIRCUIT_LINES: Record<string, string[]> = {
  monaco: ['Monaco ne pardonne rien. tu regardes encore ?'],
  spa: ['Spa sous la pluie, c’est le meilleur film de l’année. tu as vu 98 ?'],
  monza: ['Monza, c’est le temple de la vitesse. Monza ou Spa ?'],
  suzuka: ['Suzuka, les esses, tout est dit. tu la mets où ?'],
  silverstone: ['Silverstone a vu tellement d’histoires. ta course préférée là-bas ?'],
  interlagos: ['Interlagos est imprévisible. tu as une édition en tête ?'],
  imola: ['Imola, c’est le vieux temple. tu aimes le tracé ?'],
};

const SEASON_LINES = [
  '2021 m’a coûté dix ans de vie. tu as vécu la fin ?',
  'les années 2000 avaient un goût de chaos. tu préfères quelle époque ?',
  'chaque saison a son histoire. tu retiens laquelle ?',
  'je regarde les vieilles courses sur YouTube. tu fais pareil ?',
];

const COLLECTION_LINES = [
  'ta collection grandit. tu vises une série en particulier ?',
  'les doublons, c’est le vrai test du collectionneur. tu en as beaucoup ?',
  'une collection, ça se raconte. ta carte la plus rare, c’est quoi ?',
];

const ADVICE_LINES = [
  'mon conseil : le classique gratuit d’abord, l’ULTRA quand tu peux. tu ouvres quoi en ce moment ?',
  'garde tes légendaires, vends les doublons. tu as des doublons ?',
  'vérifie les prix avant de vendre. tu as une carte à estimer ?',
  'les amis ont un meilleur seuil d’échange. tu as déjà testé ?',
];

const FOLLOW_UPS = [
  'tu en penses quoi ?',
  'et toi ?',
  'tu es d’accord ?',
  'raconte.',
  'tu regardes ça de près ?',
];

const ACKS = ['ouais,', 'attends,', 'ah,', 'hmm,'];

function cap(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function buildBotReply(bot: BotPreset, message: string, context: BotReplyContext): string {
  const rng = context.rng;
  const normalized = normalizeText(message);
  const intent = detectIntent(message);
  const quotedIntent = context.replyTo ? detectIntent(context.replyTo.text) : null;
  const history = context.history ?? [];
  const previousUser = [...history]
    .reverse()
    .find((turn) => !turn.bot && normalizeText(turn.text) !== normalized);
  const previousIntent = previousUser ? detectIntent(previousUser.text) : null;
  const shortFollowUp =
    normalized.length < 28 && /^(et toi|toi\b|tu penses|pour toi|vraiment|serieux|ah bon|et alors|voila|d’accord|daccord)/.test(normalized);
  // A short "et toi ?" continues the last topic. A real question about Senna must not.
  const followUpEligible = shortFollowUp && (intent === 'generic' || intent === 'f1');
  const continued =
    (['yes', 'no', 'why', 'laugh'].includes(intent) || followUpEligible) &&
    previousIntent &&
    !['generic', 'greeting', 'thanks'].includes(previousIntent)
      ? previousIntent
      : null;
  // A short answer such as "oui" or "et toi ?" takes its topic from the
  // message the player swiped to answer, not from the last line in the room.
  const replyTopic =
    quotedIntent &&
    ['yes', 'no', 'why', 'laugh', 'generic'].includes(intent) &&
    !['generic', 'greeting', 'thanks'].includes(quotedIntent)
      ? quotedIntent
      : null;
  const recent = new Set(
    history
      .filter((turn) => turn.bot)
      .slice(-8)
      .map((turn) => normalizeText(turn.text)),
  );
  const pick = (lines: string[]): string => {
    const fresh = lines.filter((line) => !recent.has(normalizeText(line)));
    return choose(fresh.length > 0 ? fresh : lines, rng);
  };
  const subjectIn = (text: string) =>
    [...DRIVER_NAMES, ...TEAM_NAMES, ...CIRCUIT_NAMES].find((name) => hasWord(normalizeText(text), name));
  const subject =
    subjectIn(message) ??
    (context.replyTo ? subjectIn(context.replyTo.text) : undefined) ??
    (previousUser ? subjectIn(previousUser.text) : undefined);
  const subjectTopic = subject
    ? DRIVER_NAMES.includes(subject)
      ? 'driver'
      : TEAM_NAMES.includes(subject)
        ? 'team'
        : 'circuit'
    : null;
  const topic: BotIntent =
    subjectTopic && ['generic', 'yes', 'no', 'why', 'laugh'].includes(intent)
      ? subjectTopic
      : replyTopic ?? continued ?? intent;
  const known = subject
    ? DRIVER_LINES[subject] ?? TEAM_LINES[subject] ?? CIRCUIT_LINES[subject]
    : undefined;
  const likesSubject = Boolean(subject && bot.tags.some((tag) => normalizeText(tag) === subject));

  let line: string;
  switch (topic) {
    case 'greeting':
      line = withName(pick(GREETING_LINES), context.playerName);
      break;
    case 'pack':
      line = pick(PACK_LINES);
      break;
    case 'rare':
      line = pick(RARE_LINES);
      break;
    case 'market':
      line = pick(MARKET_LINES);
      break;
    case 'trade':
      line = pick(TRADE_LINES);
      break;
    case 'bot':
      line = pick(BOT_LINES);
      break;
    case 'thanks':
      line = pick(THANKS_LINES);
      break;
    case 'driver':
      line = pick(
        known ?? [`${cap(subject ?? 'ce pilote')} ? bon choix. tu le mets où dans ton top ?`],
      );
      break;
    case 'team':
      line = pick(
        known ?? [`${cap(subject ?? 'cette équipe')} ? j’aime leur histoire. tu as une carte de chez eux ?`],
      );
      break;
    case 'circuit':
      line = pick(
        known ?? [`${cap(subject ?? 'ce circuit')} ? bon circuit. tu regardes la course ?`],
      );
      break;
    case 'season':
      line = pick(SEASON_LINES);
      break;
    case 'collection': {
      const unique = context.collection?.unique ?? 0;
      if (unique === 0) {
        line = pick([
          'tu démarres, c’est le meilleur moment. tu vises quelle carte ?',
          'tout est à prendre. tu commences par quel booster ?',
        ]);
      } else if (unique < 40) {
        line = `déjà ${unique} cartes uniques, ça se construit. tu complètes une série ?`;
      } else {
        line = pick([
          ...COLLECTION_LINES,
          `${unique} cartes uniques, ça parle. tu vises le millier ?`,
          `avec ${unique} uniques, tu peux négocier. tu cherches quoi ?`,
        ]);
      }
      break;
    }
    case 'advice':
      line = pick(ADVICE_LINES);
      break;
    case 'f1':
      line = pick(F1_LINES);
      break;
    default:
      line = pick(GENERIC_LINES);
  }

  if (context.replyTo && rng() < 0.3) line = `${pick(['justement,', 'à propos,', 'sur ce point,'])} ${line}`;
  if (intent === 'yes' && continued) line = `je te suis. ${line}`;
  else if (intent === 'no' && continued) line = `pas d’accord, mais je respecte. ${line}`;
  else if (intent === 'why' && continued) line = `pourquoi ? parce que c’est mon avis, et je le garde. ${line}`;
  else if (intent === 'laugh') line = `${rng() < 0.5 ? 'haha.' : 'mdr.'} ${line}`;

  if (likesSubject && rng() < 0.6) line = `forcément, tu touches à un de mes favoris. ${line}`;
  if (topic === 'trade' && context.favoriteCard && rng() < 0.45) {
    line = `${line} ${context.favoriteCard.name} reste chez moi, par contre.`;
  } else if (context.favoriteCard && rng() < 0.12) {
    line = `${line} (ma carte préférée reste ${context.favoriteCard.name})`;
  }
  if (context.playerCard && ['collection', 'rare', 'generic'].includes(topic) && rng() < 0.2) {
    line = `${line} tu gardes ${context.playerCard.name}, non ?`;
  }
  if (rng() < 0.16 && !/^(haha|mdr)/.test(line) && !line.startsWith(context.playerName)) {
    line = `${pick(ACKS)} ${line}`;
  }
  if (rng() < 0.2 && !line.startsWith(context.playerName)) line = `${context.playerName}, ${line}`;
  if (message.includes('?') && !line.includes('?')) {
    const follow = pick(FOLLOW_UPS);
    line = /[.!?…]$/.test(line) ? `${line} ${follow}` : `${line}. ${follow}`;
  }

  return humanizeBotText(line, bot.style, rng);
}

export function buildBotGreeting(bot: BotPreset, playerName: string, rng: () => number): string {
  const greeting = withName(choose(GREETING_LINES, rng), playerName);
  const line = rng() < 0.65 && !greeting.includes('?') ? `${greeting} tu ouvres un booster ?` : greeting;
  return humanizeBotText(line, bot.style, rng);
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

function normalizeAmbientLine(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildBotAmbient(
  bot: PaddockBot,
  context: { favoriteCard?: CardDef; rng: () => number; recent?: string[] },
): string {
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
  const recent = new Set((context.recent ?? []).map(normalizeAmbientLine));
  const fresh = lines.filter((line) => !recent.has(normalizeAmbientLine(line)));
  return humanizeBotText(choose(fresh.length > 0 ? fresh : lines, context.rng), bot.preset.style, context.rng);
}

export function botFieldForPreset(preset: BotPreset): string {
  return preset.motto;
}
