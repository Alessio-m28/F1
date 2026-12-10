import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { ArrowLeftRight, Bot, Check, Plus, Search, Tag, Target, X } from 'lucide-react';
import { CARD_BY_ID, CATALOG, cardSearchText } from '../data/catalog';
import { RARITIES, byRarityDesc } from '../data/rarities';
import type { CardDef } from '../data/types';
import type { PaddockProfile } from '../services/paddock';
import { collectorForPaddockBot, paddockBotsWithCard } from '../services/paddockTrade';
import { STANDARD_TRADE_RATIO } from '../services/friends';
import { cardValue, committedCardUids } from '../services/world';
import { useGame } from '../hooks/useGame';
import { Badge, Button, Modal, Panel, inputClass, useToast, cx } from './ui';
import { CardVisual } from './CardVisual';

const WANTED_KEY = 'f1l-paddock-wanted-v1';
const OFFERED_KEY = 'f1l-paddock-offered-v1';
const MAX_BOARD_CARDS = 12;

export interface PaddockTradeSeed {
  partnerId?: string;
  /** Owned copies the player hands over. */
  giveUids?: string[];
  /** Cards the player asks for. */
  receiveCardIds?: string[];
}

interface BoardCard {
  uid: string;
  card: CardDef;
  value: number;
}

interface BotProposal {
  bot: PaddockProfile;
  /** Cards the bot hands over. */
  receive: CardDef[];
  /** Cards the bot asks for, chosen from the player's free copies. */
  give: BoardCard[];
}

/**
 * The bot wants at least `target` of value. It takes the smallest package it
 * can get, and it prefers cards it does not own yet. One, two or three cards.
 */
function pickWantedPackage(cards: BoardCard[], target: number, botOwns: Set<string>): BoardCard[] | null {
  const fresh = (entry: BoardCard) => (botOwns.has(entry.card.id) ? 1 : 0);
  const single = cards
    .filter((entry) => entry.value >= target)
    .sort((a, b) => fresh(a) - fresh(b) || a.value - b.value)[0];
  if (single) return [single];

  const pool = [...cards].sort((a, b) => b.value - a.value).slice(0, 9);
  let pair: { sum: number; cards: BoardCard[] } | null = null;
  for (let i = 0; i < pool.length; i += 1) {
    for (let j = i + 1; j < pool.length; j += 1) {
      const sum = pool[i].value + pool[j].value;
      if (sum < target) continue;
      if (!pair || sum < pair.sum) pair = { sum, cards: [pool[i], pool[j]] };
    }
  }
  if (pair) return pair.cards;

  for (let i = 0; i < pool.length; i += 1) {
    for (let j = i + 1; j < pool.length; j += 1) {
      for (let k = j + 1; k < pool.length; k += 1) {
        if (pool[i].value + pool[j].value + pool[k].value >= target) {
          return [pool[i], pool[j], pool[k]];
        }
      }
    }
  }
  return null;
}

function readStoredIds(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string' && CARD_BY_ID.has(id)).slice(0, MAX_BOARD_CARDS);
  } catch {
    return [];
  }
}

function useStoredCardIds(key: string) {
  const [ids, setIds] = useState<string[]>(() => readStoredIds(key));
  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(ids));
    } catch {
      /* the board still works for this session */
    }
  }, [ids, key]);
  return [ids, setIds] as const;
}

function BoardSection({
  title,
  subtitle,
  icon,
  count,
  onAdd,
  empty,
  children,
}: {
  title: string;
  subtitle: string;
  icon: ReactNode;
  count: number;
  onAdd: () => void;
  empty: string;
  children?: ReactNode;
}) {
  return (
    <section className="min-w-0 rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
            {icon}
            {title}
            <span className="num rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-[#8b93a1]">{count}</span>
          </p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#6f7887]">{subtitle}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={onAdd} className="shrink-0 px-2">
          <Plus className="h-3.5 w-3.5" /> Ajouter
        </Button>
      </div>
      <div className="mt-2 space-y-1.5">
        {children ?? (
          <p className="rounded-lg border border-dashed border-white/10 px-2.5 py-3 text-[10.5px] leading-relaxed text-[#6f7887]">
            {empty}
          </p>
        )}
      </div>
    </section>
  );
}

function BoardRow({
  card,
  subtitle,
  actionLabel,
  disabled,
  onAction,
  onRemove,
}: {
  card: CardDef;
  subtitle: string;
  actionLabel: string;
  disabled?: boolean;
  onAction: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg border border-white/[0.06] bg-black/20 p-1.5">
      <button
        type="button"
        onClick={onAction}
        disabled={disabled}
        className="focus-ring flex min-w-0 flex-1 items-center gap-2 rounded-md text-left transition hover:bg-white/[0.035] disabled:cursor-not-allowed disabled:opacity-50"
        aria-label={`${actionLabel} ${card.name}`}
      >
        <span className="w-9 shrink-0">
          <CardVisual card={card} size="xs" interactive={false} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[11px] font-medium text-white">{card.name}</span>
          <span className="mt-0.5 block truncate text-[9px] text-[#6f7887]">{subtitle}</span>
        </span>
        <span
          className="flex shrink-0 items-center gap-1 font-mono text-[8px] uppercase tracking-[0.08em] text-[#b99ae0]"
          title={actionLabel}
        >
          <ArrowLeftRight className="h-3 w-3" />
          <span className="hidden sm:inline">{actionLabel}</span>
        </span>
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={`Retirer ${card.name}`}
        className="focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[#565e6b] transition hover:bg-white/[0.05] hover:text-white"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function CardPickerModal({
  mode,
  existing,
  onPick,
  onClose,
}: {
  mode: 'wanted' | 'offered';
  existing: string[];
  onPick: (cardId: string) => void;
  onClose: () => void;
}) {
  const { state } = useGame();
  const [query, setQuery] = useState('');
  const committed = useMemo(() => committedCardUids(state), [state]);

  const cards = useMemo(() => {
    const term = query.trim().toLowerCase();
    let source: CardDef[];
    if (mode === 'wanted') {
      source = CATALOG;
    } else {
      const unique = new Map<string, CardDef>();
      for (const owned of state.collection) {
        if (committed.has(owned.uid)) continue;
        const card = CARD_BY_ID.get(owned.cardId);
        if (card && !unique.has(card.id)) unique.set(card.id, card);
      }
      source = [...unique.values()];
    }
    return source
      .filter((card) => !term || cardSearchText(card).includes(term))
      .sort((a, b) => byRarityDesc(a, b) || b.baseValue - a.baseValue)
      .slice(0, 60);
  }, [committed, mode, query, state.collection]);

  return (
    <Modal
      open
      onClose={onClose}
      title={mode === 'wanted' ? 'Je cherche cette carte' : 'Je trade cette carte'}
      size="xl"
      footer={
        <div className="flex justify-end">
          <Button variant="secondary" onClick={onClose}>
            Fermer
          </Button>
        </div>
      }
    >
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={mode === 'wanted' ? 'Chercher dans tout le catalogue…' : 'Chercher dans votre collection…'}
          className={cx(inputClass, 'pl-9')}
          aria-label="Chercher une carte"
          autoFocus
        />
      </div>
      <p className="mt-2 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#565e6b]">
        {mode === 'wanted' ? 'Tout le catalogue' : 'Vos cartes disponibles'} · {cards.length} résultat{cards.length > 1 ? 's' : ''}
      </p>
      {cards.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-white/10 px-3 py-8 text-center text-[11px] text-[#6f7887]">
          Aucune carte ne correspond à cette recherche.
        </p>
      ) : (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
          {cards.map((card) => {
            const already = existing.includes(card.id);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onPick(card.id)}
                disabled={already}
                data-card-id={card.id}
                aria-label={`${already ? 'Déjà ajoutée' : 'Ajouter'} ${card.name}`}
                className={cx(
                  'focus-ring relative rounded-lg border p-0.5 text-left transition',
                  already ? 'border-[#47d16c]/35 opacity-60' : 'border-white/10 hover:border-racing/50',
                )}
              >
                <CardVisual card={card} size="xs" interactive={false} />
                {already && (
                  <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#47d16c] text-[#071008] shadow">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}

function BotProposals({
  bots,
  onPropose,
}: {
  bots: PaddockProfile[];
  onPropose: (seed: PaddockTradeSeed) => void;
}) {
  const { state } = useGame();
  const committed = useMemo(() => committedCardUids(state), [state]);
  const proposals = useMemo(() => {
    const ownedIds = new Set(state.collection.map((owned) => owned.cardId));
    // One free copy per card definition: the dock groups copies by card id.
    const seen = new Set<string>();
    const available: BoardCard[] = [];
    for (const owned of state.collection) {
      if (committed.has(owned.uid) || seen.has(owned.cardId)) continue;
      const card = CARD_BY_ID.get(owned.cardId);
      if (!card) continue;
      seen.add(owned.cardId);
      available.push({ uid: owned.uid, card, value: cardValue(state, card.id) });
    }
    const result: BotProposal[] = [];
    for (const bot of bots) {
      const collector = collectorForPaddockBot(bot, state);
      if (!collector) continue;
      const botOwns = new Set(collector.inventory);
      // The bot puts on the table cards the player still needs.
      const botCards = [...botOwns]
        .map((id) => CARD_BY_ID.get(id))
        .filter((card): card is CardDef => Boolean(card))
        .filter((card) => !ownedIds.has(card.id))
        .sort((a, b) => cardValue(state, b.id) - cardValue(state, a.id));
      for (const receive of botCards.slice(0, 8)) {
        const target = cardValue(state, receive.id) * STANDARD_TRADE_RATIO;
        const give = pickWantedPackage(available, target, botOwns);
        if (!give) continue;
        result.push({ bot, receive: [receive], give });
        break;
      }
      if (result.length >= 3) break;
    }
    return result;
  }, [bots, committed, state]);

  return (
    <section className="rounded-xl border border-[#b06bff]/20 bg-[#b06bff]/[0.04] p-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[12px] font-semibold text-white">
            <Bot className="h-3.5 w-3.5 text-[#b99ae0]" />
            Les bots proposent
            <span className="num rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] text-[#8b93a1]">{proposals.length}</span>
          </p>
          <p className="mt-0.5 text-[10px] leading-relaxed text-[#6f7887]">
            Ils choisissent la carte qu’ils donnent et les cartes qu’ils veulent. Ouvrez l’échange pour voir le détail.
          </p>
        </div>
        <Badge tone="violet">Offres</Badge>
      </div>
      <div className="mt-2 space-y-1.5">
        {proposals.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/10 px-2.5 py-3 text-[10.5px] leading-relaxed text-[#6f7887]">
            {bots.length === 0
              ? 'Aucun bot en ligne pour proposer un échange.'
              : state.collection.length === 0
                ? 'Ajoutez des cartes à votre collection pour recevoir des offres.'
                : 'Les bots n’ont pas encore trouvé d’échange équilibré. Revenez après un tirage.'}
          </p>
        ) : (
          proposals.map(({ bot, receive, give }) => (
            <div
              key={`${bot.id}:${receive.map((card) => card.id).join('-')}:${give.map((entry) => entry.uid).join('-')}`}
              className="rounded-lg border border-white/[0.06] bg-black/20 p-2"
            >
              <div className="flex items-center gap-2">
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold"
                  style={{ background: `${bot.color}24`, border: `1px solid ${bot.color}55`, color: bot.color }}
                  aria-hidden
                >
                  {bot.name.slice(0, 1).toUpperCase()}
                </span>
                <p className="min-w-0 flex-1 truncate text-[11px] text-white">
                  <span className="font-medium">{bot.name}</span> propose
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() =>
                    onPropose({
                      partnerId: bot.id,
                      receiveCardIds: receive.map((card) => card.id),
                      giveUids: give.map((entry) => entry.uid),
                    })
                  }
                  aria-label={`Ouvrir l’échange proposé par ${bot.name}`}
                  className="shrink-0"
                >
                  Échanger
                </Button>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="flex shrink-0 items-center gap-1">
                  {receive.slice(0, 3).map((card) => (
                    <span key={card.id} className="w-7">
                      <CardVisual card={card} size="xs" interactive={false} />
                    </span>
                  ))}
                </span>
                <span
                  className="min-w-0 flex-1 truncate text-[10px] text-[#8dbcff]"
                  title={receive.map((card) => card.name).join(' + ')}
                >
                  {receive.map((card) => card.name).join(' + ')}
                </span>
                <ArrowLeftRight className="h-3 w-3 shrink-0 text-[#6f7887]" aria-hidden />
                <span className="flex shrink-0 items-center gap-1">
                  {give.slice(0, 3).map((entry) => (
                    <span key={entry.uid} className="w-7">
                      <CardVisual card={entry.card} size="xs" interactive={false} />
                    </span>
                  ))}
                </span>
                <span
                  className="min-w-0 flex-1 truncate text-[10px] text-[#c3c9d6]"
                  title={give.map((entry) => entry.card.name).join(' + ')}
                >
                  {give.map((entry) => entry.card.name).join(' + ')}
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export function PaddockExchangeBoard({
  bots,
  onPropose,
}: {
  bots: PaddockProfile[];
  onPropose: (seed: PaddockTradeSeed) => void;
}) {
  const { state } = useGame();
  const { push } = useToast();
  const [wanted, setWanted] = useStoredCardIds(WANTED_KEY);
  const [offered, setOffered] = useStoredCardIds(OFFERED_KEY);
  const [picker, setPicker] = useState<'wanted' | 'offered' | null>(null);
  const committed = useMemo(() => committedCardUids(state), [state]);

  const wantedRows = wanted
    .map((id) => CARD_BY_ID.get(id))
    .filter((card): card is CardDef => Boolean(card));

  const offeredRows = offered
    .map((id) => {
      const card = CARD_BY_ID.get(id);
      if (!card) return null;
      const copies = state.collection.filter((owned) => owned.cardId === id);
      const available = copies.find((owned) => !committed.has(owned.uid));
      return { card, copies: copies.length, availableUid: available?.uid };
    })
    .filter((row): row is { card: CardDef; copies: number; availableUid: string | undefined } => Boolean(row));

  const addCard = (cardId: string) => {
    if (!picker) return;
    const current = picker === 'wanted' ? wanted : offered;
    if (current.includes(cardId)) {
      setPicker(null);
      return;
    }
    if (current.length >= MAX_BOARD_CARDS) {
      push({
        tone: 'info',
        title: 'Liste complète',
        description: `Vous pouvez garder ${MAX_BOARD_CARDS} cartes par liste.`,
      });
      return;
    }
    if (picker === 'wanted') setWanted([...wanted, cardId]);
    else setOffered([...offered, cardId]);
    setPicker(null);
  };

  const proposeWanted = (cardId: string) => {
    const matches = paddockBotsWithCard(bots, state, cardId);
    if (matches.length === 0) {
      push({
        tone: 'info',
        title: 'Aucun bot en ligne',
        description: 'Aucun bot présent ne possède cette carte pour le moment.',
      });
      return;
    }
    onPropose({ partnerId: matches[0].bot.id, receiveCardIds: [cardId] });
  };

  const proposeOffered = (cardId: string) => {
    const available = state.collection.find((owned) => owned.cardId === cardId && !committed.has(owned.uid));
    if (!available) {
      push({
        tone: 'info',
        title: 'Carte indisponible',
        description: 'Cette carte est déjà engagée dans une autre opération.',
      });
      return;
    }
    onPropose({ giveUids: [available.uid] });
  };

  return (
    <>
      <Panel
        title={
          <span className="flex items-center gap-2">
            <ArrowLeftRight className="h-4 w-4 text-racing" /> Place des échanges
          </span>
        }
        subtitle="Je cherche · Je trade"
        action={<Badge tone="violet">{wanted.length + offered.length} annonces</Badge>}
      >
        <BotProposals bots={bots} onPropose={onPropose} />
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <BoardSection
            title="Je cherche cette carte"
            subtitle="Cliquez sur une carte pour proposer un échange au bot qui l’a."
            icon={<Target className="h-3.5 w-3.5 text-[#8dbcff]" />}
            count={wanted.length}
            onAdd={() => setPicker('wanted')}
            empty="Ajoutez les cartes qui vous manquent. Le paddock vous dira quel bot peut les échanger."
          >
            {wantedRows.length > 0
              ? wantedRows.map((card) => {
                  const matches = paddockBotsWithCard(bots, state, card.id);
                  return (
                    <BoardRow
                      key={card.id}
                      card={card}
                      subtitle={`${RARITIES[card.rarity].label} · ${
                        matches.length > 0
                          ? `${matches[0].bot.name}${matches.length > 1 ? ` +${matches.length - 1}` : ''}`
                          : 'aucun bot'
                      }`}
                      actionLabel={matches.length > 0 ? 'Proposer' : 'Aucun bot'}
                      disabled={matches.length === 0}
                      onAction={() => proposeWanted(card.id)}
                      onRemove={() => setWanted(wanted.filter((id) => id !== card.id))}
                    />
                  );
                })
              : undefined}
          </BoardSection>

          <BoardSection
            title="Je trade cette carte"
            subtitle="Cliquez sur une de vos cartes pour l’offrir dans le salon."
            icon={<Tag className="h-3.5 w-3.5 text-[#86e79e]" />}
            count={offered.length}
            onAdd={() => setPicker('offered')}
            empty="Ajoutez les cartes que vous acceptez de lâcher. Elles restent dans votre collection."
          >
            {offeredRows.length > 0
              ? offeredRows.map(({ card, copies, availableUid }) => (
                  <BoardRow
                    key={card.id}
                    card={card}
                    subtitle={`${RARITIES[card.rarity].label} · ${copies} exemplaire${copies > 1 ? 's' : ''}${
                      availableUid ? '' : ' · engagée'
                    }`}
                    actionLabel={availableUid ? 'Proposer' : 'Engagée'}
                    disabled={!availableUid}
                    onAction={() => proposeOffered(card.id)}
                    onRemove={() => setOffered(offered.filter((id) => id !== card.id))}
                  />
                ))
              : undefined}
          </BoardSection>
        </div>
      </Panel>

      {picker && (
        <CardPickerModal
          mode={picker}
          existing={picker === 'wanted' ? wanted : offered}
          onPick={addCard}
          onClose={() => setPicker(null)}
        />
      )}
    </>
  );
}
