import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftRight,
  Bot,
  Clock3,
  Copy,
  Crown,
  Gavel,
  Link2,
  MessageCircle,
  Package,
  RefreshCw,
  Reply,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UserPlus,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { CARD_BY_ID } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { PaddockTradeCard, PaddockTradeDock } from '../components/PaddockTrade';
import { PaddockExchangeBoard, type PaddockTradeSeed } from '../components/PaddockExchangeBoard';
import type { TradeOffer } from '../services/gameTypes';
import { Badge, Button, EmptyState, Modal, Panel, cx, inputClass, useToast } from '../components/ui';
import { useGame, useNow } from '../hooks/useGame';
import { usePaddockContext } from '../hooks/paddockContext';
import { paddockStatusLabel } from '../hooks/usePaddock';
import { PADDOCK_MAX_TEXT, type PaddockEvent, type PaddockEventKind, type PaddockMessage, type PaddockProfile } from '../services/paddock';
import { gameStore } from '../services/game';
import { isPaddockAIEnabled, setPaddockAIEnabled } from '../services/paddockAI';
import { formatCredits, formatNumber, timeAgo } from '../utils/format';

function clock(at: number): string {
  return new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function ActivityIcon({ kind }: { kind: PaddockEventKind }) {
  const className = 'h-3.5 w-3.5';
  switch (kind) {
    case 'pack':
      return <Package className={className} />;
    case 'market':
      return <ShoppingBag className={className} />;
    case 'auction':
      return <Gavel className={className} />;
    case 'trade':
      return <ArrowLeftRight className={className} />;
    case 'join':
      return <Users className={className} />;
  }
}

function Avatar({ profile, size = 'md' }: { profile: PaddockProfile; size?: 'sm' | 'md' | 'lg' }) {
  const dimensions = size === 'lg' ? 'h-12 w-12 text-[17px]' : size === 'sm' ? 'h-7 w-7 text-[10px]' : 'h-9 w-9 text-[13px]';
  return (
    <span
      className={cx('relative flex shrink-0 items-center justify-center rounded-lg font-mono font-bold', dimensions)}
      style={{
        background: `${profile.color}24`,
        border: `1px solid ${profile.color}66`,
        color: profile.color,
      }}
      aria-hidden
    >
      {profile.name.slice(0, 1).toUpperCase()}
      <span
        className={cx(
          'absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090b10]',
          profile.status === 'online' ? 'bg-[#47d16c]' : 'bg-[#6f7887]',
        )}
      />
    </span>
  );
}

function ChatMessage({
  message,
  selfId,
  onReply,
}: {
  message: PaddockMessage;
  selfId: string;
  onReply?: (message: PaddockMessage) => void;
}) {
  const [swipeX, setSwipeX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const swipeRef = useRef(0);
  const dragRef = useRef<{ x: number; y: number; active: boolean } | null>(null);

  if (message.authorKind === 'system') {
    return (
      <div className="flex justify-center py-1">
        <p className="max-w-[90%] rounded-full border border-white/[0.06] bg-white/[0.025] px-3 py-1 text-center font-mono text-[9px] uppercase tracking-[0.08em] text-[#7f8795]">
          {message.text}
        </p>
      </div>
    );
  }

  const own = message.authorId === selfId;
  const canReply = Boolean(onReply);

  const startSwipe = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!canReply) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    if ((event.target as HTMLElement).closest('button, a, input, textarea')) return;
    if (event.pointerType === 'mouse') event.preventDefault();
    dragRef.current = { x: event.clientX, y: event.clientY, active: true };
    setDragging(true);
  };

  const moveSwipe = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag?.active) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 8) {
      drag.active = false;
      swipeRef.current = 0;
      setSwipeX(0);
      setDragging(false);
      return;
    }
    const next = Math.max(0, Math.min(64, dx));
    swipeRef.current = next;
    setSwipeX(next);
  };

  const endSwipe = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setDragging(false);
    if (swipeRef.current > 44) onReply?.(message);
    swipeRef.current = 0;
    setSwipeX(0);
  };

  return (
    <div
      className={cx('group relative flex touch-pan-y items-start gap-2.5', own && 'flex-row-reverse')}
      style={{
        transform: swipeX ? `translateX(${swipeX}px)` : undefined,
        transition: dragging ? 'none' : 'transform 160ms ease',
      }}
      onPointerDown={startSwipe}
      onPointerMove={moveSwipe}
      onPointerUp={endSwipe}
      onPointerCancel={endSwipe}
      title={canReply ? 'Glissez vers la droite pour répondre' : undefined}
    >
      {swipeX > 0 && (
        <span
          className="pointer-events-none absolute left-0 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[#8dbcff]/30 bg-[#8dbcff]/10 text-[#8dbcff]"
          style={{ opacity: Math.min(1, swipeX / 44) }}
          aria-hidden
        >
          <Reply className="h-3.5 w-3.5" />
        </span>
      )}
      <span
        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold"
        style={{ background: `${message.authorColor}24`, border: `1px solid ${message.authorColor}55`, color: message.authorColor }}
        aria-hidden
      >
        {message.authorName.slice(0, 1).toUpperCase()}
      </span>
      <div className={cx('min-w-0 max-w-[82%]', own && 'items-end text-right')}>
        <div className={cx('mb-1 flex flex-wrap items-center gap-1.5', own && 'justify-end')}>
          <span className="text-[11.5px] font-medium text-white">{message.authorName}</span>
          {message.authorKind === 'bot' && <Badge tone="violet">BOT</Badge>}
          <span className="font-mono text-[8.5px] text-[#565e6b]">{clock(message.at)}</span>
          {canReply && (
            <button
              type="button"
              onClick={() => onReply?.(message)}
              aria-label={`Répondre à ${message.authorName}`}
              className="focus-ring rounded p-0.5 text-[#6f7887] opacity-60 transition hover:text-white sm:opacity-0 sm:group-hover:opacity-100"
            >
              <Reply className="h-3 w-3" />
            </button>
          )}
        </div>
        <div
          className={cx(
            'inline-block max-w-full rounded-xl border px-3 py-2 text-left text-[12px] leading-relaxed',
            own
              ? 'border-racing/25 bg-racing/[0.08] text-[#ffd4d0]'
              : 'border-white/[0.07] bg-white/[0.035] text-[#c9d0db]',
          )}
        >
          {message.replyTo && (
            <div
              className={cx(
                'mb-1.5 rounded-md border-l-2 px-2 py-1',
                own ? 'border-white/30 bg-white/[0.06]' : 'border-[#8dbcff]/50 bg-[#8dbcff]/[0.06]',
              )}
            >
              <p className="font-mono text-[8px] uppercase tracking-[0.08em] text-[#8dbcff]">
                {message.replyTo.authorName}
              </p>
              <p className="line-clamp-2-safe text-[10.5px] leading-snug text-[#9aa3b2]">
                {message.replyTo.text}
              </p>
            </div>
          )}
          <p>{message.text}</p>
        </div>
      </div>
    </div>
  );
}

function TypingLine({ names }: { names: string[] }) {
  if (names.length === 0) return null;
  return (
    <div className="flex items-center gap-2 px-1 py-1.5 text-[10.5px] text-[#7f8795]">
      <span className="flex gap-0.5" aria-hidden>
        <span className="h-1 w-1 animate-bounce rounded-full bg-[#8b93a1] [animation-delay:-0.2s]" />
        <span className="h-1 w-1 animate-bounce rounded-full bg-[#8b93a1] [animation-delay:-0.1s]" />
        <span className="h-1 w-1 animate-bounce rounded-full bg-[#8b93a1]" />
      </span>
      <span>
        {names.slice(0, 2).join(' et ')} {names.length > 1 ? 'écrivent' : 'écrit'}…
      </span>
    </div>
  );
}

function RosterRow({
  profile,
  selfId,
  selected,
  onClick,
}: {
  profile: PaddockProfile;
  selfId: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        'focus-ring flex w-full items-center gap-2.5 rounded-lg border px-2.5 py-2 text-left transition',
        selected
          ? 'border-racing/35 bg-racing/[0.07]'
          : 'border-transparent hover:border-white/[0.07] hover:bg-white/[0.03]',
        profile.status === 'away' && 'opacity-55',
      )}
      aria-label={`Voir le profil de ${profile.name}`}
    >
      <Avatar profile={profile} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-[12px] font-medium text-white">{profile.name}</span>
          {profile.kind === 'bot' && <Badge tone="violet">BOT</Badge>}
          {profile.isHost && <Crown className="h-3 w-3 shrink-0 text-[#ffcc4d]" aria-label="Hôte du salon" />}
          {profile.id === selfId && <span className="font-mono text-[8px] uppercase tracking-wider text-[#5f6774]">vous</span>}
        </span>
        <span className="mt-0.5 block truncate text-[10px] text-[#6f7887]">
          {profile.typing ? <span className="text-[#8dbcff]">écrit…</span> : profile.title}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="num block text-[11px] text-[#c3c9d6]">{formatNumber(profile.uniqueCount)}</span>
        <span className="block font-mono text-[7.5px] uppercase tracking-[0.1em] text-[#565e6b]">uniques</span>
      </span>
    </button>
  );
}

function ProfileModal({
  profile,
  selfId,
  onClose,
}: {
  profile: PaddockProfile | null;
  selfId: string;
  onClose: () => void;
}) {
  const now = useNow(30_000);
  const { state } = useGame();
  const { push } = useToast();
  if (!profile) return null;
  const favorite = profile.favoriteCardId ? CARD_BY_ID.get(profile.favoriteCardId) : undefined;
  const isSelf = profile.id === selfId;
  const isFriend = Boolean(profile.code && state.friends.some((friend) => friend.code === profile.code));

  const addToFriends = () => {
    if (!profile.code) return;
    const result = gameStore.addFriendByCode(profile.code, profile.name);
    if (!result.ok) {
      push({ tone: 'error', title: 'Ajout impossible', description: result.error });
      return;
    }
    push({ tone: 'success', title: 'Ami ajouté', description: `${profile.name} rejoint votre cercle d’amis.` });
  };

  const copyCode = async () => {
    if (!profile.code) return;
    try {
      await navigator.clipboard.writeText(profile.code);
      push({ tone: 'success', title: 'Identifiant copié', description: profile.code });
    } catch {
      push({ tone: 'info', title: 'Identifiant', description: profile.code });
    }
  };
  return (
    <Modal
      open
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          Profil de {profile.name}
          {profile.kind === 'bot' && <Badge tone="violet">BOT</Badge>}
        </span>
      }
      size="md"
      footer={
        <div className="flex flex-wrap justify-end gap-2">
          {profile.kind === 'player' && profile.code && !isSelf && (
            <Button variant="primary" onClick={addToFriends} disabled={isFriend}>
              {isFriend ? <ShieldCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
              {isFriend ? 'Déjà dans mes amis' : 'Ajouter en ami'}
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Fermer</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
          <Avatar profile={profile} size="lg" />
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 text-[15px] font-semibold text-white">
              {profile.name}
              {profile.isHost && <Crown className="h-3.5 w-3.5 text-[#ffcc4d]" />}
              {profile.id === selfId && <span className="font-mono text-[8px] uppercase tracking-wider text-[#6f7887]">votre profil</span>}
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#8b93a1]">{profile.title}</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#5f6774]">
              <span className={cx('h-1.5 w-1.5 rounded-full', profile.status === 'online' ? 'bg-[#47d16c]' : 'bg-[#6f7887]')} />
              {profile.status === 'online' ? 'En ligne' : 'Absent'} · rejoint {timeAgo(profile.joinedAt, now)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <ProfileStat label="Cartes" value={formatNumber(profile.collectionCount)} />
          <ProfileStat label="Uniques" value={formatNumber(profile.uniqueCount)} />
          <ProfileStat label="Vitrine" value={formatCredits(profile.collectionValue, true)} />
        </div>

        {profile.kind === 'player' && profile.code && !isSelf && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
            <div>
              <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#5f6774]">Identifiant joueur</p>
              <p className="num mt-0.5 text-[13px] tracking-[0.06em] text-white">{profile.code}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={copyCode}>
              <Copy className="h-3.5 w-3.5" /> Copier
            </Button>
          </div>
        )}

        <div>
          <p className="mb-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">Carte fétiche</p>
          {favorite ? (
            <Link to={`/card/${favorite.id}`} onClick={onClose} className="focus-ring inline-block w-[148px]">
              <CardVisual card={favorite} size="sm" />
            </Link>
          ) : (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-5 text-center text-[11px] text-[#6f7887]">
              Aucune carte favorite pour l’instant.
            </p>
          )}
        </div>

        {profile.kind === 'bot' ? (
          <p className="flex items-start gap-2 rounded-lg border border-[#b06bff]/20 bg-[#b06bff]/[0.06] p-3 text-[11px] leading-relaxed text-[#c9b8e8]">
            <Bot className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Ce joueur est un bot du paddock. Ses messages, ses absences et son rythme de frappe sont simulés par l’hôte ;
            ses statistiques ne proviennent pas d’une vraie collection.
          </p>
        ) : (
          <p className="flex items-start gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Profil partagé pour la session. La collection complète reste sur son appareil : seuls le nom, la vitrine et les
            chiffres sont visibles ici.
          </p>
        )}
      </div>
    </Modal>
  );
}

function ProfileStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
      <p className="font-mono text-[7.5px] uppercase tracking-[0.12em] text-[#5f6774]">{label}</p>
      <p className="num mt-1 truncate text-[12px] text-white">{value}</p>
    </div>
  );
}

function EventRow({ event }: { event: PaddockEvent }) {
  const card = event.cardId ? CARD_BY_ID.get(event.cardId) : undefined;
  const color = event.rarity ? RARITIES[event.rarity].color : '#8b93a1';
  const inner = (
    <>
      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-white/[0.07] bg-white/[0.03]" style={{ color }}>
        <ActivityIcon kind={event.kind} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[11px] leading-relaxed text-[#c3c9d6]">{event.text}</span>
        <span className="mt-0.5 flex items-center gap-1.5 font-mono text-[8px] uppercase tracking-[0.1em] text-[#565e6b]">
          {event.authorKind === 'bot' && <span className="text-[#b99ae0]">bot</span>}
          {event.rarity && <span style={{ color }}>{RARITIES[event.rarity].label}</span>}
          <span>{clock(event.at)}</span>
        </span>
      </span>
      {card && <span className="mt-0.5 font-mono text-[8px] text-[#6f7887]">voir</span>}
    </>
  );
  return card ? (
    <Link to={`/card/${card.id}`} className="focus-ring flex items-start gap-2.5 rounded-lg px-1 py-2 transition hover:bg-white/[0.03]">
      {inner}
    </Link>
  ) : (
    <div className="flex items-start gap-2.5 px-1 py-2">{inner}</div>
  );
}

function MiniStat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="glass rounded-lg px-3 py-2.5">
      <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#6f7887]">{label}</p>
      <p className="num mt-1 text-[14px] text-white">{value}</p>
      {hint && <p className="mt-0.5 truncate text-[9.5px] text-[#565e6b]">{hint}</p>}
    </div>
  );
}

export default function PaddockPage() {
  const { snapshot, status, role, error, selfId, sendMessage, setTyping, retry, activate } = usePaddockContext();
  const { state } = useGame();
  const { push } = useToast();
  const now = useNow(15_000);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<PaddockMessage | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [aiActive, setAiActive] = useState(() => isPaddockAIEnabled());
  const [tradeOpen, setTradeOpen] = useState(false);
  const [tradeSeed, setTradeSeed] = useState<PaddockTradeSeed | null>(null);
  const [chatTradeIds, setChatTradeIds] = useState<string[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const toggleAI = () => {
    const next = !isPaddockAIEnabled();
    setPaddockAIEnabled(next);
    setAiActive(next);
    push({
      tone: 'info',
      title: next ? 'IA activée' : 'IA désactivée',
      description: next
        ? 'Une vraie IA répond environ toutes les 30 s (service public). Sinon, les bots répondent en local.'
        : 'Les bots reprennent leurs réponses locales.',
    });
  };

  useEffect(() => {
    activate();
  }, [activate]);

  const messages = snapshot?.messages ?? [];
  const events = snapshot?.events ?? [];
  const onlineHumans = snapshot?.players.filter((player) => player.kind === 'player' && player.status === 'online') ?? [];
  const onlineBots = snapshot?.players.filter((player) => player.kind === 'bot' && player.status === 'online') ?? [];
  const chatTrades = useMemo(
    () =>
      chatTradeIds
        .map((id) => state.trades.find((trade) => trade.id === id))
        .filter((trade): trade is TradeOffer => Boolean(trade)),
    [chatTradeIds, state.trades],
  );
  const chatTradeKey = chatTrades.map((trade) => `${trade.id}:${trade.status}`).join('|');
  const pendingTradeNames = new Set(
    chatTrades.filter((trade) => trade.status === 'proposed').map((trade) => trade.partnerName),
  );
  const typingNames =
    snapshot?.players
      .filter((player) => player.typing && !pendingTradeNames.has(player.name))
      .map((player) => player.name) ?? [];
  const selected = selectedId ? snapshot?.players.find((player) => player.id === selectedId) ?? null : null;

  const sortedPlayers = useMemo(() => {
    const players = [...(snapshot?.players ?? [])];
    return players.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'online' ? -1 : 1;
      if (a.isHost !== b.isHost) return a.isHost ? -1 : 1;
      if (a.kind !== b.kind) return a.kind === 'player' ? -1 : 1;
      return a.joinedAt - b.joinedAt;
    });
  }, [snapshot?.players]);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    log.scrollTop = log.scrollHeight;
  }, [messages.length, typingNames.length, chatTradeKey]);

  const hasPendingChatTrade = chatTrades.some((trade) => trade.status === 'proposed');
  useEffect(() => {
    if (!hasPendingChatTrade) return undefined;
    const timer = window.setInterval(() => gameStore.tick(), 1_500);
    return () => window.clearInterval(timer);
  }, [hasPendingChatTrade]);

  const startReply = (message: PaddockMessage) => {
    setReplyTo(message);
    window.setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 0);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    if (!sendMessage(text, replyTo?.id)) {
      push({ tone: 'error', title: 'Message non envoyé', description: 'La connexion au salon n’est pas encore prête.' });
      return;
    }
    setDraft('');
    setReplyTo(null);
    setTyping(false);
  };

  const copyInvite = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/paddock`;
    try {
      await navigator.clipboard.writeText(url);
      push({ tone: 'success', title: 'Lien copié', description: 'Partagez-le pour inviter un autre collectionneur.' });
    } catch {
      push({ tone: 'info', title: 'Lien du paddock', description: url });
    }
  };

  const openTrade = (seed: PaddockTradeSeed | null = null) => {
    if (onlineBots.length === 0) {
      push({ tone: 'info', title: 'Aucun bot disponible', description: 'Attendez qu’un bot revienne en ligne.' });
      return;
    }
    setTradeSeed(seed);
    setTradeOpen(true);
  };

  const closeTrade = () => {
    setTradeOpen(false);
    setTradeSeed(null);
  };

  const proposeFromBoard = (seed: PaddockTradeSeed) => {
    openTrade(seed);
  };

  const onTradeSent = (tradeId: string) => {
    setChatTradeIds((current) => (current.includes(tradeId) ? current : [...current, tradeId]));
    setTradeOpen(false);
    setTradeSeed(null);
    push({
      tone: 'success',
      title: 'Proposition envoyée',
      description: 'Le bot répond dans la discussion. Vous pouvez suivre l’offre ici.',
    });
  };

  const cancelChatTrade = (tradeId: string) => {
    const result = gameStore.cancelTrade(tradeId);
    if (!result.ok) {
      push({ tone: 'error', title: 'Annulation impossible', description: result.error });
    }
  };

  const statusBadge =
    status === 'live' ? (
      <Badge tone="green"><Wifi className="h-3 w-3" /> {paddockStatusLabel(status, role)}</Badge>
    ) : status === 'local' ? (
      <Badge tone="gold"><WifiOff className="h-3 w-3" /> {paddockStatusLabel(status, role)}</Badge>
    ) : status === 'error' ? (
      <Badge tone="red"><WifiOff className="h-3 w-3" /> Erreur réseau</Badge>
    ) : (
      <Badge tone="blue"><RefreshCw className="h-3 w-3 animate-spin" /> Connexion…</Badge>
    );

  return (
    <div>
      <PageHeader
        eyebrow="Paddock"
        title="Le paddock en direct"
        description="Un salon pair-à-pair pour parler cartes, tirages et stratégies douteuses. Les bots sont identifiés : ils remplissent le paddock quand il n’y a pas assez de monde. La place des échanges garde vos cartes cherchées et vos cartes à trader."
        actions={
          <>
            {statusBadge}
            <Button variant="ghost" onClick={toggleAI}>
              <Sparkles className={cx('h-4 w-4', aiActive && 'text-[#47d16c]')} /> {aiActive ? 'Désactiver l’IA' : 'Activer l’IA'}
            </Button>
            <Button variant="secondary" onClick={copyInvite}>
              <Copy className="h-4 w-4" /> Copier le lien
            </Button>
            {(status === 'local' || status === 'error') && (
              <Button variant="ghost" onClick={retry}>
                <RefreshCw className="h-4 w-4" /> Réessayer
              </Button>
            )}
          </>
        }
      />

      {status === 'local' && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#ffcc4d]/20 bg-[#ffcc4d]/[0.05] px-4 py-3">
          <WifiOff className="h-4 w-4 shrink-0 text-[#ffcc4d]" />
          <div className="min-w-0 flex-1">
            <p className="text-[12px] font-medium text-[#ffe5a3]">Salon local avec bots</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#b8a976]">
              {error ?? 'La connexion pair-à-pair est indisponible. Vous pouvez continuer à discuter avec les bots.'}
            </p>
          </div>
          <Button variant="gold" size="sm" onClick={retry}>
            <RefreshCw className="h-3.5 w-3.5" /> Retenter le direct
          </Button>
        </div>
      )}

      {status === 'live' && error && (
        <div className="mb-4 rounded-xl border border-[#ffcc4d]/20 bg-[#ffcc4d]/[0.05] px-4 py-2.5 text-[11px] text-[#d7c58c]">
          {error}
        </div>
      )}

      {/* Phone-first: the chat is the point of this screen, so the secondary
          metrics no longer push the composer below the fold. */}
      <div className="mb-4 hidden grid-cols-2 gap-2.5 sm:grid sm:grid-cols-4">
        <MiniStat label="Joueurs" value={String(onlineHumans.length)} hint={role === 'host' ? 'vous hébergez le salon' : 'dans le salon'} />
        <MiniStat label="Bots actifs" value={String(onlineBots.length)} hint="présence simulée" />
        <MiniStat label="Messages" value={String(messages.length)} hint="conservés pour la session" />
        <MiniStat
          label="Mode"
          value={status === 'live' ? 'Direct' : status === 'local' ? 'Local' : 'Connexion'}
          hint={snapshot ? `ouvert ${timeAgo(snapshot.startedAt, now)}` : 'pair-à-pair'}
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_350px]">
        <div className="min-w-0 space-y-4">
          <Panel padded={false} className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-[14px] font-semibold text-white">
                  <MessageCircle className="h-4 w-4 text-racing" /> Salon
                </h2>
                <p className="mt-0.5 text-[10.5px] text-[#6f7887]">
                  {snapshot ? `${onlineHumans.length} joueur${onlineHumans.length > 1 ? 's' : ''} · ${onlineBots.length} bot${onlineBots.length > 1 ? 's' : ''} en ligne` : 'Ouverture du paddock…'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {role === 'host' && <Badge tone="gold"><Crown className="h-3 w-3" /> Hôte</Badge>}
                {role === 'guest' && <Badge tone="neutral"><Link2 className="h-3 w-3" /> Invité</Badge>}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openTrade()}
                  disabled={onlineBots.length === 0}
                  aria-expanded={tradeOpen}
                  aria-controls="paddock-trade-dock"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Échanger
                </Button>
              </div>
            </div>

            <div
              ref={logRef}
              role="log"
              aria-live="polite"
              aria-label="Messages du paddock"
              className={cx(
                'min-h-[220px] space-y-3 overflow-y-auto overscroll-contain px-3 py-4 sm:min-h-[320px] sm:px-4',
                tradeOpen ? 'h-[min(26dvh,300px)] sm:h-[min(34vh,360px)]' : 'h-[min(40dvh,560px)] sm:h-[min(54vh,560px)]',
              )}
            >
              {!snapshot && status === 'connecting' && (
                <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                  <div className="h-7 w-7 animate-spin rounded-full border-2 border-white/10 border-t-racing" />
                  <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#6f7887]">Connexion au paddock…</p>
                </div>
              )}
              {!snapshot && status !== 'connecting' && (
                <EmptyState
                  icon={<WifiOff className="h-6 w-6" />}
                  title="Le salon n’est pas ouvert"
                  description="La connexion n’a pas abouti. Réessayez depuis le bandeau ci-dessus."
                  action={<Button variant="secondary" onClick={retry}><RefreshCw className="h-3.5 w-3.5" /> Réessayer</Button>}
                />
              )}
              {messages.map((message) => (
                <ChatMessage key={message.id} message={message} selfId={selfId} onReply={startReply} />
              ))}
              {chatTrades.map((trade) => (
                <PaddockTradeCard key={trade.id} trade={trade} onCancel={() => cancelChatTrade(trade.id)} />
              ))}
              <TypingLine names={typingNames} />
            </div>

            {tradeOpen && (
              <PaddockTradeDock
                key={
                  tradeSeed
                    ? `${tradeSeed.partnerId ?? 'auto'}:${(tradeSeed.giveUids ?? []).join(',')}:${(tradeSeed.receiveCardIds ?? []).join(',')}`
                    : 'manual'
                }
                bots={onlineBots}
                initialPartnerId={tradeSeed?.partnerId ?? (selected?.kind === 'bot' ? selected.id : null)}
                initialGiveUids={tradeSeed?.giveUids}
                initialReceiveCardIds={tradeSeed?.receiveCardIds}
                onClose={closeTrade}
                onSent={onTradeSent}
              />
            )}

            <form onSubmit={submit} className="border-t border-white/[0.06] bg-black/20 px-3 py-3 sm:px-4">
              <label htmlFor="paddock-message" className="sr-only">Message pour le paddock</label>
              {replyTo && (
                <div className="mb-2 flex items-start gap-2 rounded-lg border border-[#8dbcff]/20 bg-[#8dbcff]/[0.05] px-2.5 py-2">
                  <Reply className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8dbcff]" />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#8dbcff]">
                      Réponse à {replyTo.authorName}
                    </p>
                    <p className="line-clamp-2-safe text-[10.5px] leading-snug text-[#9aa3b2]">{replyTo.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTo(null);
                      inputRef.current?.focus();
                    }}
                    aria-label="Annuler la réponse"
                    className="focus-ring flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#6f7887] transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2">
                <input
                  id="paddock-message"
                  ref={inputRef}
                  value={draft}
                  onChange={(event) => {
                    const next = event.target.value;
                    setDraft(next);
                    setTyping(next.trim().length > 0);
                  }}
                  onBlur={() => setTyping(false)}
                  maxLength={PADDOCK_MAX_TEXT}
                  placeholder={
                    replyTo
                      ? `Répondre à ${replyTo.authorName}…`
                      : status === 'local'
                        ? 'Écrire dans le salon local…'
                        : 'Écrire au paddock…'
                  }
                  className={cx(inputClass, 'h-10 min-w-0 flex-1')}
                  disabled={status === 'connecting'}
                  autoComplete="off"
                />
                <Button type="submit" variant="primary" size="sm" className="h-10 w-10 shrink-0 px-0" disabled={!draft.trim() || status === 'connecting'} aria-label="Envoyer le message">
                  <Send className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[8px] uppercase tracking-[0.1em] text-[#565e6b]">
                <span>
                  {status === 'local'
                    ? 'Mode local : les bots seuls vous répondent'
                    : 'Chat public · glissez à droite pour répondre'}
                </span>
                <span>{draft.length}/{PADDOCK_MAX_TEXT}</span>
              </div>
            </form>
          </Panel>

          <PaddockExchangeBoard bots={onlineBots} onPropose={proposeFromBoard} />

          <Panel
            title="Activité du paddock"
            subtitle="Tirages, ventes, enchères et échanges des joueurs connectés"
            action={<Badge tone="neutral"><Sparkles className="h-3 w-3" /> Flux</Badge>}
          >
            {events.length === 0 ? (
              <EmptyState
                icon={<Clock3 className="h-6 w-6" />}
                title="Le paddock est calme"
                description="Ouvrez un booster ou passez une annonce : l’activité apparaîtra ici pour tout le salon."
              />
            ) : (
              <div className="-my-1 max-h-[320px] overflow-y-auto pr-1">
                {[...events].reverse().slice(0, 16).map((event) => (
                  <EventRow key={event.id} event={event} />
                ))}
              </div>
            )}
          </Panel>
        </div>

        <aside className="space-y-4">
          <Panel
            title="Dans le paddock"
            subtitle={`${onlineHumans.length} humain${onlineHumans.length > 1 ? 's' : ''} · ${onlineBots.length} bot${onlineBots.length > 1 ? 's' : ''} actifs`}
          >
            {sortedPlayers.length === 0 ? (
              <div className="space-y-2" aria-hidden>
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="h-12 animate-pulse rounded-lg bg-white/[0.035]" />
                ))}
              </div>
            ) : (
              <div className="max-h-[430px] space-y-1 overflow-y-auto pr-1">
                {sortedPlayers.map((profile) => (
                  <RosterRow
                    key={profile.id}
                    profile={profile}
                    selfId={selfId}
                    selected={profile.id === selectedId}
                    onClick={() => setSelectedId(profile.id)}
                  />
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Comment ça marche" subtitle="Un salon, pas un serveur de jeu">
            <div className="space-y-3 text-[11px] leading-relaxed text-muted">
              <div className="flex gap-2.5">
                <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8dbcff]" />
                <p><span className="font-medium text-white">Pair-à-pair.</span> Un joueur héberge le salon et relaie les messages aux autres. Aucun compte n’est nécessaire.</p>
              </div>
              <div className="flex gap-2.5">
                <Bot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#c9a4f5]" />
                <p><span className="font-medium text-white">Bots assumés.</span> Les bots sont marqués BOT. Ils ont des horaires, des absences et des réponses parfois décalées, comme une vraie conversation.</p>
              </div>
              <div className="flex gap-2.5">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#86e79e]" />
                <p><span className="font-medium text-white">Collections locales.</span> Le salon partage les profils et l’activité, pas les cartes. Vos boosters, ventes et échanges restent sur votre appareil.</p>
              </div>
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
                <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#565e6b]">Si le direct échoue</p>
                <p className="mt-1">Le paddock bascule automatiquement en local avec les bots, pour ne jamais laisser un écran vide.</p>
              </div>
            </div>
          </Panel>
        </aside>
      </div>

      <ProfileModal profile={selected} selfId={selfId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
