import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowLeftRight, Bot, Check, X } from 'lucide-react';
import { CARD_BY_ID } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { CardDef } from '../data/types';
import type { TradeOffer } from '../services/gameTypes';
import type { PaddockProfile } from '../services/paddock';
import { collectorForPaddockBot, normalizePaddockName } from '../services/paddockTrade';
import { FRIEND_TRADE_RATIO, STANDARD_TRADE_RATIO, isFriend } from '../services/friends';
import { cardValue, committedCardUids } from '../services/world';
import { gameStore } from '../services/game';
import { formatCredits } from '../utils/format';
import { useGame } from '../hooks/useGame';
import { Badge, Button, useToast, cx } from './ui';
import { CardVisual } from './CardVisual';

function TradeAvatar({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold"
      style={{ background: `${color}24`, border: `1px solid ${color}55`, color }}
      aria-hidden
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

function PickCard({
  card,
  count,
  selected,
  onClick,
}: {
  card: CardDef;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      data-card-id={card.id}
      aria-pressed={selected}
      aria-label={`${selected ? 'Retirer' : 'Choisir'} ${card.name}`}
      className={cx(
        'focus-ring relative w-[58px] shrink-0 rounded-lg border p-0.5 transition',
        selected ? 'border-racing bg-racing/10' : 'border-white/10 hover:border-white/30',
      )}
    >
      <CardVisual card={card} size="xs" interactive={false} />
      {selected && (
        <span className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-racing text-white shadow">
          <Check className="h-2.5 w-2.5" />
        </span>
      )}
      {count > 1 && (
        <span className="absolute bottom-0.5 left-0.5 rounded bg-black/80 px-1 font-mono text-[7px] text-white/80">
          ×{count}
        </span>
      )}
    </button>
  );
}

function PickRail({
  title,
  count,
  total,
  empty,
  children,
}: {
  title: string;
  count: number;
  total: number;
  empty: string;
  children: ReactNode;
}) {
  return (
    <section className="min-w-0" aria-label={title}>
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#7f8795]">{title}</p>
        <span className="num text-[8px] text-[#565e6b]">{count}/3</span>
      </div>
      <div className="mt-1.5 min-h-[70px]">
        {total === 0 ? (
          <p className="flex h-[70px] items-center rounded-lg border border-dashed border-white/10 px-2 text-[10px] leading-relaxed text-[#6f7887]">
            {empty}
          </p>
        ) : (
          <div className="flex w-full min-w-0 gap-1.5 overflow-x-auto pb-1">{children}</div>
        )}
      </div>
    </section>
  );
}

export function PaddockTradeDock({
  bots,
  initialPartnerId,
  initialGiveUids,
  initialReceiveCardIds,
  onClose,
  onSent,
}: {
  bots: PaddockProfile[];
  initialPartnerId?: string | null;
  initialGiveUids?: string[] | null;
  initialReceiveCardIds?: string[] | null;
  onClose: () => void;
  onSent: (tradeId: string) => void;
}) {
  const { state } = useGame();
  const { push } = useToast();
  const [partnerId, setPartnerId] = useState<string | null>(() =>
    initialPartnerId && bots.some((bot) => bot.id === initialPartnerId) ? initialPartnerId : bots[0]?.id ?? null,
  );
  const [give, setGive] = useState<string[]>(() => Array.from(new Set(initialGiveUids ?? [])).slice(0, 3));
  const [receive, setReceive] = useState<string[]>(() =>
    Array.from(new Set(initialReceiveCardIds ?? [])).slice(0, 3),
  );
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const previousPartnerRef = useRef(partnerId);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const timer = window.setTimeout(() => root.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const partner = bots.find((bot) => bot.id === partnerId) ?? null;
  const collector = collectorForPaddockBot(partner ?? undefined, state);
  const normalizedQuery = normalizePaddockName(query);

  useEffect(() => {
    if (previousPartnerRef.current === partnerId) return;
    previousPartnerRef.current = partnerId;
    setGive([]);
    setReceive([]);
  }, [partnerId]);

  useEffect(() => {
    if (!partnerId) {
      if (bots.length > 0) setPartnerId(bots[0].id);
      return;
    }
    if (bots.some((bot) => bot.id === partnerId)) return;
    const replacement = bots[0];
    if (!replacement) return;
    setPartnerId(replacement.id);
    setNotice(`Le bot précédent a quitté le salon. Passage à ${replacement.name}.`);
  }, [bots, partnerId]);

  const committed = useMemo(() => committedCardUids(state), [state]);
  const giveOptions = useMemo(() => {
    const byCard = new Map<string, { uid: string; card: CardDef; count: number }>();
    for (const owned of state.collection) {
      if (committed.has(owned.uid)) continue;
      const card = CARD_BY_ID.get(owned.cardId);
      if (!card) continue;
      if (normalizedQuery && !normalizePaddockName(card.name).includes(normalizedQuery)) continue;
      const existing = byCard.get(card.id);
      if (existing) existing.count += 1;
      else byCard.set(card.id, { uid: owned.uid, card, count: 1 });
    }
    const sorted = [...byCard.values()].sort(
      (a, b) =>
        RARITIES[b.card.rarity].order - RARITIES[a.card.rarity].order ||
        cardValue(state, b.card.id) - cardValue(state, a.card.id),
    );
    const selected = sorted.filter((option) => give.includes(option.uid));
    const rest = sorted.filter((option) => !give.includes(option.uid));
    return [...selected, ...rest].slice(0, 24);
  }, [committed, give, normalizedQuery, state]);

  const receiveOptions = useMemo(() => {
    const ids = Array.from(new Set(collector?.inventory ?? []));
    const sorted = ids
      .map((id) => CARD_BY_ID.get(id))
      .filter((card): card is CardDef => Boolean(card))
      .filter((card) => !normalizedQuery || normalizePaddockName(card.name).includes(normalizedQuery))
      .sort(
        (a, b) =>
          RARITIES[b.rarity].order - RARITIES[a.rarity].order || cardValue(state, b.id) - cardValue(state, a.id),
      );
    const selected = sorted.filter((card) => receive.includes(card.id));
    const rest = sorted.filter((card) => !receive.includes(card.id));
    return [...selected, ...rest].slice(0, 24);
  }, [collector?.inventory, normalizedQuery, receive, state]);

  const giveValue = give.reduce((sum, uid) => {
    const owned = state.collection.find((card) => card.uid === uid);
    return sum + (owned ? cardValue(state, owned.cardId) : 0);
  }, 0);
  const receiveValue = receive.reduce((sum, cardId) => sum + cardValue(state, cardId), 0);
  const friend = Boolean(collector && isFriend(state, collector.id));
  const ratio = friend ? FRIEND_TRADE_RATIO : STANDARD_TRADE_RATIO;
  const enough = receiveValue === 0 || giveValue >= receiveValue * ratio;
  const canSend = Boolean(partner && collector && give.length > 0 && receive.length > 0);

  const toggleGive = (uid: string) => {
    setGive((current) =>
      current.includes(uid) ? current.filter((value) => value !== uid) : current.length >= 3 ? current : [...current, uid],
    );
  };
  const toggleReceive = (cardId: string) => {
    setReceive((current) =>
      current.includes(cardId)
        ? current.filter((value) => value !== cardId)
        : current.length >= 3
          ? current
          : [...current, cardId],
    );
  };

  const send = () => {
    if (!partner || !collector || !canSend) return;
    const result = gameStore.createTrade({
      partnerId: collector.id,
      giveUids: give,
      receiveCardIds: receive,
      giveCredits: 0,
      receiveCredits: 0,
      message: 'Proposition envoyée depuis le paddock.',
      respondInMs: 5_000 + Math.floor(Math.random() * 3_500),
    });
    if (!result.ok || !result.data) {
      push({ tone: 'error', title: 'Échange impossible', description: result.error });
      return;
    }
    onSent(result.data.tradeId);
  };

  return (
    <div
      ref={rootRef}
      id="paddock-trade-dock"
      role="region"
      aria-label="Échange direct"
      className="scroll-mt-2 scroll-mb-20 border-t border-white/[0.08] bg-[#080b11] px-3 py-3"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
            <ArrowLeftRight className="h-3.5 w-3.5 text-racing" /> Échange direct
          </p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#6f7887]">
            Choisissez jusqu’à 3 cartes de chaque côté. Le bot répond dans la discussion.
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Fermer l’échange"
          className="focus-ring flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#6f7887] transition hover:bg-white/[0.05] hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {bots.length === 0 ? (
        <p className="mt-3 rounded-lg border border-dashed border-white/10 px-3 py-5 text-center text-[11px] text-[#6f7887]">
          Aucun bot en ligne pour l’instant. Réessayez dans un moment.
        </p>
      ) : (
        <>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {bots.map((bot) => (
              <button
                key={bot.id}
                type="button"
                onClick={() => {
                  setPartnerId(bot.id);
                  setNotice(null);
                }}
                aria-pressed={bot.id === partner?.id}
                className={cx(
                  'focus-ring flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] transition',
                  bot.id === partner?.id
                    ? 'border-racing/45 bg-racing/[0.09] text-white'
                    : 'border-white/10 text-[#8b93a1] hover:border-white/25 hover:text-white',
                )}
              >
                <span
                  className="flex h-4 w-4 items-center justify-center rounded-full font-mono text-[7px]"
                  style={{ background: `${bot.color}30`, color: bot.color }}
                  aria-hidden
                >
                  {bot.name.slice(0, 1).toUpperCase()}
                </span>
                {bot.name}
              </button>
            ))}
          </div>

          {notice && (
            <p role="status" className="mt-2 rounded-lg border border-[#ffcc4d]/20 bg-[#ffcc4d]/[0.05] px-2.5 py-1.5 text-[10px] leading-relaxed text-[#d7c58c]">
              {notice}
            </p>
          )}

          {!partner ? (
            <p className="mt-3 rounded-lg border border-[#ffcc4d]/20 bg-[#ffcc4d]/[0.05] px-3 py-2 text-[10.5px] text-[#d7c58c]">
              Ce bot n’est plus en ligne. Choisissez un autre bot ci-dessus.
            </p>
          ) : !collector ? (
            <p className="mt-3 rounded-lg border border-[#ffcc4d]/20 bg-[#ffcc4d]/[0.05] px-3 py-2 text-[10.5px] text-[#d7c58c]">
              Ce bot n’a pas de collection simulée à échanger.
            </p>
          ) : (
            <>
              <div className="mt-2">
                <label htmlFor="paddock-trade-filter" className="sr-only">Filtrer les cartes</label>
                <div className="relative">
                  <input
                    id="paddock-trade-filter"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Filtrer par nom de carte…"
                    className="focus-ring h-9 w-full rounded-lg border border-white/[0.08] bg-[#080a0e] px-2.5 pr-8 text-[11px] text-white outline-none transition placeholder:text-[#5f6774] hover:border-white/15 focus:border-racing/50 focus:ring-2 focus:ring-racing/15"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="Effacer le filtre"
                      className="focus-ring absolute right-1 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#6f7887] transition hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <PickRail
                  title="Vous donnez"
                  count={give.length}
                  total={giveOptions.length}
                  empty={
                    normalizedQuery
                      ? 'Aucune carte ne correspond au filtre.'
                      : 'Aucune carte libre. Vos cartes en vente ou déjà proposées sont exclues.'
                  }
                >
                  {giveOptions.map((option) => (
                    <PickCard
                      key={option.uid}
                      card={option.card}
                      count={option.count}
                      selected={give.includes(option.uid)}
                      onClick={() => toggleGive(option.uid)}
                    />
                  ))}
                </PickRail>

                <PickRail
                  title="Vous recevez"
                  count={receive.length}
                  total={receiveOptions.length}
                  empty={
                    normalizedQuery
                      ? 'Aucune carte ne correspond au filtre.'
                      : `${partner?.name ?? 'Ce bot'} n’a aucune carte disponible.`
                  }
                >
                  {receiveOptions.map((card) => (
                    <PickCard
                      key={card.id}
                      card={card}
                      count={1}
                      selected={receive.includes(card.id)}
                      onClick={() => toggleReceive(card.id)}
                    />
                  ))}
                </PickRail>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2.5">
                <div className="min-w-0">
                  <p className="num text-[10px] text-[#8b93a1]">
                    Vous cédez {formatCredits(giveValue)} · vous recevez {formatCredits(receiveValue)}
                  </p>
                  <p className={cx('mt-0.5 text-[9.5px]', enough ? 'text-[#86e79e]' : 'text-[#ffcf8a]')}>
                    {give.length === 0 || receive.length === 0
                      ? 'Choisissez vos cartes.'
                      : enough
                        ? friend
                          ? 'Offre dans la cote : votre ami devrait accepter.'
                          : 'Offre dans la cote : le bot devrait accepter.'
                        : 'Offre un peu basse : ajoutez de la valeur ou changez de carte.'}
                  </p>
                </div>
                <Button variant="primary" size="sm" onClick={send} disabled={!canSend}>
                  <ArrowLeftRight className="h-3.5 w-3.5" /> Envoyer l’offre
                </Button>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

const TRADE_STATUS = {
  proposed: { label: 'En attente', tone: 'blue' as const },
  accepted: { label: 'Accepté', tone: 'green' as const },
  settled: { label: 'Accepté', tone: 'green' as const },
  declined: { label: 'Refusé', tone: 'red' as const },
  cancelled: { label: 'Annulé', tone: 'neutral' as const },
  expired: { label: 'Expiré', tone: 'neutral' as const },
};

function tradeBotLine(trade: TradeOffer): string {
  const received = trade.receive
    .map((ref) => CARD_BY_ID.get(ref.cardId))
    .find((card): card is CardDef => Boolean(card));
  switch (trade.status) {
    case 'proposed':
      return 'Je regarde la cote. Deux secondes, je te dis.';
    case 'settled':
      return received ? `Marché conclu. ${received.name} est à toi.` : 'Marché conclu, bonne route.';
    case 'declined':
      return received
        ? `Je garde ${received.name}. Il me faut une offre plus proche de sa valeur.`
        : 'Je garde mes cartes cette fois. Il faut une offre plus proche de la valeur.';
    case 'cancelled':
      return 'Proposition annulée. Pas de souci, on en refait une quand tu veux.';
    case 'expired':
      return 'La proposition a expiré. On en refait une ?';
    default:
      return 'Je regarde ça.';
  }
}

function TradeCards({ refs, empty }: { refs: TradeOffer['give']; empty: string }) {
  const allCards = refs
    .map((ref) => CARD_BY_ID.get(ref.cardId))
    .filter((card): card is CardDef => Boolean(card));
  const cards = allCards.slice(0, 3);
  if (cards.length === 0) return <p className="text-[10px] text-[#565e6b]">{empty}</p>;
  return (
    <div
      role="group"
      aria-label={`Cartes échangées : ${allCards.map((card) => card.name).join(', ')}`}
      className="flex items-center gap-1"
      title={allCards.map((card) => card.name).join(', ')}
    >
      {cards.map((card) => (
        <div key={card.id} className="w-[34px]">
          <CardVisual card={card} size="xs" interactive={false} />
        </div>
      ))}
      {allCards.length > 3 && (
        <span className="font-mono text-[8px] text-[#6f7887]">+{allCards.length - 3}</span>
      )}
    </div>
  );
}

export function PaddockTradeCard({ trade, onCancel }: { trade: TradeOffer; onCancel: () => void }) {
  const status = TRADE_STATUS[trade.status] ?? TRADE_STATUS.proposed;
  const pending = trade.status === 'proposed';

  return (
    <article
      className="rounded-xl border border-white/[0.09] bg-[#0a0e15] p-2.5 shadow-[0_14px_30px_-24px_rgba(0,0,0,0.9)]"
      aria-label={`Échange avec ${trade.partnerName}`}
    >
      <div className="flex items-center gap-2">
        <TradeAvatar name={trade.partnerName} color={trade.partnerColor} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-white">
            {trade.partnerName} <Badge tone="violet">BOT</Badge>
          </p>
          <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#565e6b]">Échange direct</p>
        </div>
        <Badge tone={status.tone}>{status.label}</Badge>
      </div>

      <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <div>
          <p className="mb-1 font-mono text-[7.5px] uppercase tracking-[0.12em] text-[#ff8b82]">Vous donnez</p>
          <TradeCards refs={trade.give} empty="Rien" />
        </div>
        <ArrowLeftRight className="h-3.5 w-3.5 text-[#565e6b]" aria-hidden />
        <div className="text-right">
          <p className="mb-1 font-mono text-[7.5px] uppercase tracking-[0.12em] text-[#86e79e]">Vous recevez</p>
          <div className="flex justify-end">
            <TradeCards refs={trade.receive} empty="Rien" />
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-start gap-2 rounded-lg bg-white/[0.035] p-2">
        <Bot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#b99ae0]" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[10.5px] leading-relaxed text-[#c9d0db]" aria-live="polite">
            {tradeBotLine(trade)}
          </p>
          {pending && (
            <span className="mt-1 flex items-center gap-1" aria-label={`${trade.partnerName} vérifie l’offre`}>
              <span className="h-1 w-1 animate-bounce rounded-full bg-[#8b93a1] [animation-delay:-0.2s]" />
              <span className="h-1 w-1 animate-bounce rounded-full bg-[#8b93a1] [animation-delay:-0.1s]" />
              <span className="h-1 w-1 animate-bounce rounded-full bg-[#8b93a1]" />
            </span>
          )}
        </div>
        {pending && (
          <button
            type="button"
            onClick={onCancel}
            className="focus-ring shrink-0 rounded border border-white/10 px-1.5 py-1 font-mono text-[8px] uppercase tracking-wider text-[#8b93a1] transition hover:border-racing/40 hover:text-white"
          >
            Annuler
          </button>
        )}
      </div>
    </article>
  );
}
