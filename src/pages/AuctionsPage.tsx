import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Clock, Gavel, Hammer, Timer, Trophy, X } from 'lucide-react';
import { CARD_BY_ID, cardSearchText } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { MomentOverlay, type Moment } from '../components/Cinematic';
import { AnimatedNumber, DUR, EASE, SPRING, useStill } from '../components/motion';
import { Badge, Button, EmptyState, Field, Modal, Panel, Segmented, inputClass, useToast, cx } from '../components/ui';
import { useGame, useNow } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { SALE_FEE_PERCENT, buildMarketContext, priceOf } from '../services/economy';
import { gameStore } from '../services/game';
import { committedCardUids } from '../services/world';
import { formatCredits, formatRelativeDeadline } from '../utils/format';

type Tab = 'active' | 'ended' | 'mine';

export default function AuctionsPage() {
  const { state } = useGame();
  const { push } = useToast();
  const now = useNow(1000);
  const { prefs } = usePrefs();
  const still = useStill(prefs.reduceMotion);
  const [tab, setTab] = useState<Tab>('active');
  const [bidId, setBidId] = useState<string | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [moment, setMoment] = useState<Moment | null>(null);
  const closeMoment = useCallback(() => setMoment(null), []);

  useEffect(() => {
    gameStore.tick();
  }, []);

  const ctx = useMemo(() => buildMarketContext(state), [state]);

  const active = useMemo(
    () => state.auctions.filter((a) => !a.settled && a.endsAt > now).sort((a, b) => a.endsAt - b.endsAt),
    [state.auctions, now],
  );
  const ended = useMemo(
    () => state.auctions.filter((a) => a.settled).sort((a, b) => b.endsAt - a.endsAt).slice(0, 40),
    [state.auctions],
  );
  const mine = useMemo(
    () => state.auctions.filter((a) => a.origin === 'player').sort((a, b) => b.createdAt - a.createdAt),
    [state.auctions],
  );

  const shown = tab === 'active' ? active : tab === 'ended' ? ended : mine;

  const selected = bidId ? state.auctions.find((a) => a.id === bidId) : undefined;
  const selectedCard = selected ? CARD_BY_ID.get(selected.cardId) : undefined;
  const topBid = selected ? [...selected.bids].sort((a, b) => b.amount - a.amount)[0] : undefined;
  const minBid = selected ? (topBid ? topBid.amount + 5 : selected.startPrice) : 0;

  const openBid = (id: string) => {
    const auction = state.auctions.find((a) => a.id === id);
    if (!auction) return;
    const top = [...auction.bids].sort((a, b) => b.amount - a.amount)[0];
    setBidAmount(String(top ? top.amount + 5 : auction.startPrice));
    setBidId(id);
  };

  const placeBid = () => {
    if (!selected) return;
    const result = gameStore.placeBid(selected.id, Number(bidAmount));
    if (!result.ok) {
      push({ tone: 'error', title: 'Offre refusée', description: result.error });
      return;
    }
    push({ tone: 'success', title: 'Offre placée', description: `${formatCredits(Number(bidAmount))} engagés sur ce lot.` });
    setBidId(null);
  };

  const buyout = (id: string) => {
    const result = gameStore.buyoutAuction(id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Achat immédiat impossible', description: result.error });
      return;
    }
    const auction = state.auctions.find((a) => a.id === id);
    const card = auction ? CARD_BY_ID.get(auction.cardId) : undefined;
    if (auction && card) {
      setMoment({
        tone: 'auction',
        kicker: 'Enchère remportée',
        title: card.name,
        description: 'Le marteau est tombé. La carte rejoint votre collection, le règlement est enregistré.',
        cards: [card],
        value: formatCredits(auction.buyoutPrice ?? auction.startPrice),
      });
    }
    push({ tone: 'success', title: 'Lot remporté', description: 'La carte a été ajoutée à votre collection.' });
    setBidId(null);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Salle des ventes"
        title="Enchères"
        description="Des lots rares, des offres en temps réel et un règlement automatique à la clôture."
        actions={
          <>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'active', label: `En cours (${active.length})` },
                { value: 'ended', label: 'Terminées' },
                { value: 'mine', label: `Mes lots (${mine.length})` },
              ]}
            />
            <Button variant="primary" onClick={() => setCreateOpen(true)}>
              <Gavel className="h-4 w-4" /> Créer une enchère
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Mini label="Lots actifs" value={String(active.length)} />
        <Mini label="Vos offres en cours" value={String(state.auctions.filter((a) => !a.settled && a.bids.some((b) => b.bidderId === state.playerId)).length)} />
        <Mini label="Enchères remportées" value={String(state.stats.auctionsWon)} />
        <Mini label="Vos lots" value={String(mine.length)} />
      </div>

      {shown.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Gavel className="h-6 w-6" />}
            title={tab === 'mine' ? 'Aucun lot créé' : 'Aucune enchère pour le moment'}
            description={
              tab === 'mine'
                ? 'Mettez une carte aux enchères : fixez un prix de départ, une durée et éventuellement un achat immédiat.'
                : 'Le board se remplit automatiquement avec les lots des collectionneurs. Revenez dans quelques minutes.'
            }
            action={<Button variant="primary" onClick={() => setCreateOpen(true)}>Créer une enchère</Button>}
          />
        </Panel>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
          {shown.map((auction, index) => {
            const card = CARD_BY_ID.get(auction.cardId);
            if (!card) return null;
            const top = [...auction.bids].sort((a, b) => b.amount - a.amount)[0];
            const isMine = auction.origin === 'player';
            const myBid = auction.bids.filter((b) => b.bidderId === state.playerId).sort((a, b) => b.amount - a.amount)[0];
            const leading = top?.bidderId === state.playerId;
            const live = !auction.settled && auction.endsAt > now;
            const ending = live && auction.endsAt - now <= 60_000;
            return (
              <motion.article
                key={auction.id}
                layout
                initial={still ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.975 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: DUR.fast, ease: EASE.in } }}
                transition={{ ...SPRING.soft, delay: Math.min(index * 0.025, 0.18) }}
                className={cx('glass overflow-hidden rounded-xl', ending && 'auction-ending')}
              >
                <div className="flex gap-3 p-3">
                  <Link to={`/card/${card.id}`} className="w-[86px] shrink-0 focus-ring">
                    <CardVisual card={card} size="xs" interactive={false} />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="truncate text-[13px] font-semibold text-white">{card.name}</h2>
                        <p className="truncate font-mono text-[8.5px] uppercase tracking-wider text-[#6f7887]">
                          {RARITIES[card.rarity].label} · {card.subtitle}
                        </p>
                      </div>
                      {live ? (
                        <Badge tone={leading ? 'green' : ending ? 'red' : 'neutral'} className={ending ? 'auction-clock' : undefined}>
                          <Clock className={cx('h-2.5 w-2.5', ending && !leading && 'animate-pulse')} /> {formatRelativeDeadline(auction.endsAt, now)}
                        </Badge>
                      ) : (
                        <Badge tone="neutral">Terminée</Badge>
                      )}
                    </div>

                    <div className="mt-2 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#6f7887]">
                          {top ? 'Meilleure offre' : 'Prix de départ'}
                        </p>
                        <BidAmount value={top?.amount ?? auction.startPrice} still={still} />
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-[8px] uppercase tracking-wider text-[#565e6b]">
                          {auction.bids.length} offre{auction.bids.length !== 1 ? 's' : ''}
                        </p>
                        <p className="truncate text-[9.5px] text-[#8b93a1]">{auction.sellerName}</p>
                      </div>
                    </div>

                    <div className="mt-1.5 flex flex-wrap items-center gap-1">
                      {auction.buyoutPrice && live && (
                        <span className="font-mono text-[8px] uppercase tracking-wider text-[#ffcc4d]">
                          Achat immédiat {formatCredits(auction.buyoutPrice)}
                        </span>
                      )}
                      {myBid && live && (
                        <span className={cx('inline-flex items-center gap-1 font-mono text-[8px] uppercase tracking-wider', leading ? 'text-[#86e79e]' : 'text-[#ff8b82]')}>
                          {!leading && (
                            <motion.span
                              className="inline-block h-1 w-1 rounded-full bg-[#ff8b82]"
                              animate={still ? undefined : { opacity: [1, 0.3, 1], scale: [1, 0.8, 1] }}
                              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                              aria-hidden
                            />
                          )}
                          · Votre offre {formatCredits(myBid.amount)} {leading ? '(en tête)' : ''}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {ending && (
                  <div className="h-[2px] w-full overflow-hidden bg-white/[0.05]" aria-hidden>
                    <motion.div
                      className="h-full origin-left bg-gradient-to-r from-[#ff3d2e] to-[#ffb4ad]"
                      initial={false}
                      animate={{ scaleX: Math.max(0, Math.min(1, (auction.endsAt - now) / 60_000)) }}
                      transition={{ duration: 0.9, ease: 'linear' }}
                    />
                  </div>
                )}

                <div className="flex gap-2 border-t border-white/[0.06] bg-black/20 p-2.5">
                  {live ? (
                    isMine ? (
                      <>
                        <span className="flex-1 self-center font-mono text-[9px] uppercase tracking-wider text-[#6f7887]">
                          Votre lot · {auction.bids.length} offre(s)
                        </span>
                        {auction.bids.length === 0 && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={() => {
                              const result = gameStore.cancelAuction(auction.id);
                              if (!result.ok) push({ tone: 'error', title: 'Retrait impossible', description: result.error });
                              else push({ tone: 'info', title: 'Enchère retirée', description: 'La carte vous a été restituée.' });
                            }}
                          >
                            <X className="h-3 w-3" /> Retirer
                          </Button>
                        )}
                      </>
                    ) : (
                      <>
                        <Button variant="secondary" size="sm" className="flex-1" onClick={() => openBid(auction.id)} disabled={Boolean(myBid && leading)}>
                          <Hammer className="h-3.5 w-3.5" /> {myBid && leading ? 'Vous êtes en tête' : 'Enchérir'}
                        </Button>
                        {auction.buyoutPrice && (
                          <Button variant="gold" size="sm" onClick={() => buyout(auction.id)}>
                            Acheter
                          </Button>
                        )}
                      </>
                    )
                  ) : (
                    <>
                      <motion.span
                        className="flex-1 self-center font-mono text-[9px] uppercase tracking-wider text-[#6f7887]"
                        initial={still ? false : { opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: DUR.base, ease: EASE.out, delay: 0.05 }}
                      >
                        {auction.winnerId
                          ? `Remportée par ${auction.winnerId === state.playerId ? 'vous' : auction.winnerName} · ${formatCredits(auction.finalPrice ?? 0)}`
                          : 'Aucune offre'}
                      </motion.span>
                      {auction.winnerId === state.playerId && (
                        <motion.span
                          className="inline-flex items-center gap-1 rounded-full border border-[#47d16c]/30 bg-[#47d16c]/10 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.16em] text-[#86e79e]"
                          initial={still ? false : { opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ ...SPRING.snap, delay: 0.12 }}
                        >
                          <Trophy className="h-2.5 w-2.5" /> Remportée
                        </motion.span>
                      )}
                      <Link to={`/card/${card.id}`} className="focus-ring inline-flex h-8 items-center gap-1 rounded-lg border border-white/10 px-2.5 text-[10.5px] text-[#c3c9d6] hover:text-white">
                        Détail <ArrowUpRight className="h-3 w-3" />
                      </Link>
                    </>
                  )}
                </div>
              </motion.article>
            );
          })}
          </AnimatePresence>
        </div>
      )}

      {/* bid modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setBidId(null)}
        title="Placer une offre"
        size="sm"
        footer={
          <div className="flex flex-col gap-2">
            <div className="flex justify-between text-[11px] text-muted">
              <span>Solde après offre</span>
              <span className={cx('num', state.credits < Number(bidAmount) ? 'text-[#ff8b82]' : 'text-white')}>
                {formatCredits(state.credits - Number(bidAmount))}
              </span>
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" className="flex-1" onClick={() => setBidId(null)}>Annuler</Button>
              <Button variant="primary" className="flex-1" onClick={placeBid} disabled={!Number.isFinite(Number(bidAmount)) || Number(bidAmount) < minBid}>
                Enchérir
              </Button>
            </div>
          </div>
        }
      >
        {selected && selectedCard && (
          <div className="space-y-4">
            <div className="grid grid-cols-[96px_1fr] gap-3">
              <CardVisual card={selectedCard} size="xs" interactive={false} />
              <div>
                <p className="text-[13px] text-white">{selectedCard.name}</p>
                <p className="mt-1 text-[11px] text-muted">{selectedCard.subtitle}</p>
                <p className="mt-2 font-mono text-[9px] uppercase tracking-wider text-[#6f7887]">
                  Fin dans {formatRelativeDeadline(selected.endsAt, now)}
                </p>
                <p className="mt-1 text-[11px] text-muted">
                  {selected.bids.length} offre(s) · vendeur {selected.sellerName}
                </p>
              </div>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-black/25 p-3">
              <div className="flex justify-between text-[11.5px]">
                <span className="text-muted">Offre minimale</span>
                <span className="num text-white">{formatCredits(minBid)}</span>
              </div>
              <div className="mt-1 flex justify-between text-[11.5px]">
                <span className="text-muted">Valeur estimée</span>
                <span className="num text-[#8b93a1]">{formatCredits(priceOf(selectedCard, ctx))}</span>
              </div>
            </div>
            <Field label="Votre offre (F1C)" hint="Les crédits sont bloqués jusqu'à la fin de l'enchère.">
              <input
                type="number"
                min={minBid}
                value={bidAmount}
                onChange={(e) => setBidAmount(e.target.value)}
                className={inputClass}
              />
            </Field>
            <div className="flex flex-wrap gap-1.5">
              {[minBid, Math.round(minBid * 1.05 / 5) * 5, Math.round(minBid * 1.15 / 5) * 5].map((amount, i) => (
                <button
                  key={i}
                  onClick={() => setBidAmount(String(amount))}
                  className="focus-ring rounded border border-white/10 px-2 py-1 font-mono text-[10px] text-muted hover:text-white"
                >
                  {formatCredits(amount)}
                </button>
              ))}
            </div>
            {selected.buyoutPrice && (
              <Button variant="gold" full onClick={() => buyout(selected.id)}>
                <Trophy className="h-4 w-4" /> Achat immédiat · {formatCredits(selected.buyoutPrice)}
              </Button>
            )}
          </div>
        )}
      </Modal>

      <CreateAuctionModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <MomentOverlay moment={moment} onClose={closeMoment} />
    </div>
  );
}

/**
 * The winning amount is the heartbeat of an auction: a new bid lands with a
 * short downward settle and a single light sweep, then stays perfectly still.
 * Only the real value from the store is ever displayed.
 */
function BidAmount({ value, still }: { value: number; still: boolean }) {
  const previous = useRef(value);
  const rising = value > previous.current;
  useEffect(() => {
    previous.current = value;
  }, [value]);
  return (
    <motion.p
      key={value}
      className={cx('num text-[16px] font-semibold text-white', !still && 'bid-flash')}
      initial={still ? false : { opacity: 0.6, y: rising ? -7 : 5 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ ...SPRING.snap }}
    >
      <AnimatedNumber value={value} format={(next) => formatCredits(next)} duration={420} />
    </motion.p>
  );
}

function CreateAuctionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useGame();
  const { push } = useToast();
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const committed = useMemo(() => committedCardUids(state), [state]);
  const [uid, setUid] = useState('');
  const [search, setSearch] = useState('');
  const [startPrice, setStartPrice] = useState('');
  const [duration, setDuration] = useState(24);
  const [buyout, setBuyout] = useState('');

  useEffect(() => {
    if (!open) return;
    setUid('');
    setSearch('');
    setStartPrice('');
    setBuyout('');
    setDuration(24);
  }, [open]);

  const candidates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return state.collection
      .filter((c) => !committed.has(c.uid))
      .map((c) => ({ owned: c, card: CARD_BY_ID.get(c.cardId) }))
      .filter((row): row is { owned: typeof state.collection[number]; card: NonNullable<ReturnType<typeof CARD_BY_ID.get>> } => Boolean(row.card))
      .filter((row) => !term || cardSearchText(row.card).includes(term))
      .slice(0, 24);
  }, [state.collection, committed, search]);

  const selected = state.collection.find((c) => c.uid === uid);
  const card = selected ? CARD_BY_ID.get(selected.cardId) : undefined;
  const suggested = card ? priceOf(card, ctx) : 0;

  const submit = () => {
    if (!card || !selected) return;
    const result = gameStore.createAuction({
      uid: selected.uid,
      startPrice: Number(startPrice),
      durationHours: duration,
      buyoutPrice: buyout ? Number(buyout) : undefined,
    });
    if (!result.ok) {
      push({ tone: 'error', title: 'Création impossible', description: result.error });
      return;
    }
    push({ tone: 'success', title: 'Enchère créée', description: `${card.name} est en vente aux enchères pendant ${duration} h.` });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Créer une enchère"
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Annuler</Button>
          <Button variant="primary" onClick={submit} disabled={!card || !startPrice || Number(startPrice) < 10}>
            <Gavel className="h-4 w-4" /> Mettre aux enchères
          </Button>
        </div>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Field label="Rechercher une carte">
            <input value={search} onChange={(e) => setSearch(e.target.value)} className={inputClass} placeholder="Nom, pilote, écurie…" />
          </Field>
          {candidates.length === 0 ? (
            <p className="mt-3 rounded-lg border border-white/[0.06] p-3 text-[11.5px] text-muted">
              Aucune carte disponible : les cartes déjà en vente ou engagées sont exclues.
            </p>
          ) : (
            <div className="mt-2 grid max-h-[260px] grid-cols-3 gap-2 overflow-y-auto pr-1">
              {candidates.map(({ owned, card: item }) => (
                <button
                  key={owned.uid}
                  onClick={() => {
                    setUid(owned.uid);
                    setStartPrice(String(Math.max(10, Math.round(priceOf(item, ctx) * 0.65))));
                  }}
                  className={cx('focus-ring rounded-md text-left', uid === owned.uid && 'ring-2 ring-racing')}
                >
                  <CardVisual card={item} size="xs" interactive={false} />
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-3">
          {card ? (
            <>
              <CardVisual card={card} size="sm" price={suggested} interactive={false} />
              <Field label="Prix de départ (F1C)" hint={`Valeur estimée : ${formatCredits(suggested)}`}>
                <input type="number" min={10} value={startPrice} onChange={(e) => setStartPrice(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Durée">
                <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={inputClass}>
                  {[1, 6, 12, 24, 48, 72, 168].map((h) => (
                    <option key={h} value={h}>{h} heures{h === 168 ? ' (7 jours)' : ''}</option>
                  ))}
                </select>
              </Field>
              <Field label="Achat immédiat (optionnel)" hint="Doit dépasser le prix de départ.">
                <input type="number" min={10} value={buyout} onChange={(e) => setBuyout(e.target.value)} className={inputClass} placeholder="Aucun" />
              </Field>
              <p className="flex items-start gap-2 text-[10px] leading-relaxed text-[#5f6774]">
                <Timer className="mt-0.5 h-3 w-3 shrink-0" /> La carte quitte votre collection jusqu'à la clôture. Commission
                de {SALE_FEE_PERCENT} % sur le prix final. Les offres inférieures à la meilleure sont refusées automatiquement.
              </p>
            </>
          ) : (
            <div className="rounded-lg border border-dashed border-white/[0.08] p-4 text-center text-[11px] text-[#6f7887]">
              Sélectionnez une carte pour configurer votre lot.
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-lg px-3 py-2.5">
      <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#6f7887]">{label}</p>
      <p className="num mt-1 text-[13px] text-white">{value}</p>
    </div>
  );
}
