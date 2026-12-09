import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, Check, Handshake, Inbox, Search, Send, ShieldCheck, X } from 'lucide-react';
import { CARD_BY_ID } from '../data/catalog';
import type { TradeOffer, TradeStatus } from '../services/gameTypes';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { CreditIcon } from '../components/CreditIcon';
import { MomentOverlay, type Moment } from '../components/Cinematic';
import { Badge, Button, EmptyState, Field, Modal, Panel, Segmented, inputClass, useToast, cx } from '../components/ui';
import { DUR, EASE, SPRING, useStill } from '../components/motion';
import { useGame, useNow } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { gameStore } from '../services/game';
import { FRIEND_TRADE_RATIO, isFriend } from '../services/friends';
import { committedCardUids } from '../services/world';
import { cardValue } from '../services/world';
import { formatCredits, formatRelativeDeadline, formatPct, timeAgo } from '../utils/format';

type Tab = 'incoming' | 'outgoing' | 'history';

const STATUS_LABELS: Record<TradeStatus, string> = {
  proposed: 'Proposé',
  accepted: 'Accepté',
  declined: 'Refusé',
  cancelled: 'Annulé',
  expired: 'Expiré',
  settled: 'Conclu',
};

export default function TradingPage() {
  const { state } = useGame();
  const { push } = useToast();
  const now = useNow(10_000);
  const [tab, setTab] = useState<Tab>('incoming');
  const [reviewId, setReviewId] = useState<string | null>(null);
  const [moment, setMoment] = useState<Moment | null>(null);
  const closeMoment = useCallback(() => setMoment(null), []);
  const [step, setStep] = useState<1 | 2>(1);
  const [searchParams] = useSearchParams();
  const requestedPartner = searchParams.get('partner');
  const initialPartnerId =
    requestedPartner && state.collectors.some((collector) => collector.id === requestedPartner)
      ? requestedPartner
      : undefined;
  const [builderPartnerId, setBuilderPartnerId] = useState<string | undefined>(initialPartnerId);
  const [builderOpen, setBuilderOpen] = useState(Boolean(initialPartnerId));

  const openBuilder = () => {
    setBuilderPartnerId(undefined);
    setBuilderOpen(true);
  };

  const closeBuilder = () => {
    setBuilderOpen(false);
    setBuilderPartnerId(undefined);
  };

  const incoming = state.trades.filter((t) => t.direction === 'incoming' && t.status === 'proposed');
  const outgoing = state.trades.filter((t) => t.direction === 'outgoing' && t.status === 'proposed');
  const history = state.trades.filter((t) => !['proposed'].includes(t.status));

  const review = reviewId ? state.trades.find((t) => t.id === reviewId) : undefined;

  const openReview = (id: string) => {
    setReviewId(id);
    setStep(1);
  };

  const accept = () => {
    if (!review) return;
    const result = gameStore.acceptTrade(review.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Échange impossible', description: result.error });
      setReviewId(null);
      return;
    }
    const received = review.receive
      .map((ref) => CARD_BY_ID.get(ref.cardId))
      .filter((card): card is NonNullable<typeof card> => Boolean(card))
      .slice(0, 2);
    if (received.length > 0) {
      setMoment({
        tone: 'trade',
        kicker: 'Transfert validé',
        title: 'Échange conclu',
        description: 'Les cartes ont changé de garage. La transaction est enregistrée dans les deux collections locales.',
        cards: received,
        partner: review.partnerName,
      });
    }
    push({ tone: 'success', title: 'Échange conclu', description: `${review.partnerName} et vous avez échangé vos cartes.` });
    setReviewId(null);
  };

  const decline = (id: string) => {
    const result = gameStore.declineTrade(id);
    if (result.ok) push({ tone: 'info', title: 'Proposition refusée' });
    else push({ tone: 'error', title: 'Action impossible', description: result.error });
  };

  const shown = tab === 'incoming' ? incoming : tab === 'outgoing' ? outgoing : history;

  return (
    <div>
      <PageHeader
        eyebrow="Échanges"
        title="Échanges entre collectionneurs"
        description="Proposez, négociez et concluez des échanges de cartes ou de crédits. Confirmation en deux étapes avant tout transfert."
        actions={
          <>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'incoming', label: `Reçues (${incoming.length})` },
                { value: 'outgoing', label: `Envoyées (${outgoing.length})` },
                { value: 'history', label: 'Historique' },
              ]}
            />
            <Button variant="primary" onClick={openBuilder}>
              <Send className="h-4 w-4" /> Proposer un échange
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Mini label="Échanges conclus" value={String(state.stats.tradesCompleted)} />
        <Mini label="Propositions reçues" value={String(incoming.length)} />
        <Mini label="En attente de réponse" value={String(outgoing.length)} />
        <Mini label="Collectionneurs actifs" value={String(state.collectors.length)} />
      </div>

      {shown.length === 0 ? (
        <Panel>
          <EmptyState
            icon={tab === 'incoming' ? <Inbox className="h-6 w-6" /> : <Handshake className="h-6 w-6" />}
            title={tab === 'history' ? 'Aucun échange passé' : tab === 'outgoing' ? 'Aucune proposition envoyée' : 'Aucune proposition reçue'}
            description={
              tab === 'incoming'
                ? 'Les collectionneurs simulés vous proposeront régulièrement des échanges contre vos cartes. Vous pouvez aussi en initier un.'
                : 'Construisez une offre avec vos cartes et vos crédits, choisissez les cartes convoitées, puis confirmez en deux étapes.'
            }
            action={<Button variant="primary" onClick={openBuilder}>Proposer un échange</Button>}
          />
        </Panel>
      ) : (
        <div className="space-y-3">
          <AnimatePresence initial={false} mode="popLayout">
            {shown.map((trade, index) => (
              <motion.div
                key={trade.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, transition: { duration: DUR.fast, ease: EASE.in } }}
                transition={{ ...SPRING.soft, delay: Math.min(index * 0.03, 0.2) }}
              >
                <TradeRow trade={trade} now={now} onReview={() => openReview(trade.id)} onDecline={() => decline(trade.id)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Panel className="mt-4" title="Comment fonctionnent les échanges ici" subtitle="Échanges locaux, sans compte">
        <div className="grid gap-3 text-[11.5px] leading-relaxed text-muted sm:grid-cols-3">
          <div>
            <p className="mb-1 flex items-center gap-1.5 font-medium text-white"><ShieldCheck className="h-3.5 w-3.5 text-[#86e79e]" /> Sécurité</p>
            Une carte déjà en vente, aux enchères ou engagée dans un autre échange ne peut pas être proposée deux fois. Le
            serveur n'existant pas, toutes les vérifications sont faites localement au moment de la confirmation.
          </div>
          <div>
            <p className="mb-1 flex items-center gap-1.5 font-medium text-white"><ArrowLeftRight className="h-3.5 w-3.5 text-[#8dbcff]" /> Deux étapes</p>
            La première étape affiche le détail complet de l'échange. La seconde demande une confirmation explicite et
            verrouille les cartes concernées.
          </div>
          <div>
            <p className="mb-1 flex items-center gap-1.5 font-medium text-white"><CreditIcon className="h-3.5 w-3.5" /> Collectionneurs</p>
            Les partenaires de cette page sont simulés localement par le jeu. Pour envoyer des cartes à un ami réel,
            utilisez Amis → Échange par code : le code contient les cartes et les crédits.
          </div>
        </div>
      </Panel>

      <ReviewTradeModal
        trade={review}
        step={step}
        onStep={setStep}
        onClose={() => setReviewId(null)}
        onAccept={accept}
      />

      <TradeBuilder open={builderOpen} initialPartnerId={builderPartnerId} onClose={closeBuilder} />
      <MomentOverlay moment={moment} onClose={closeMoment} />
    </div>
  );
}

function tradeTotals(state: ReturnType<typeof useGame>['state'], trade: TradeOffer) {
  const give = trade.give.reduce((sum, ref) => sum + cardValue(state, ref.cardId), 0) + trade.giveCredits;
  const receive = trade.receive.reduce((sum, ref) => sum + cardValue(state, ref.cardId), 0) + trade.receiveCredits;
  return { give, receive };
}

function TradeRow({
  trade,
  now,
  onReview,
  onDecline,
}: {
  trade: TradeOffer;
  now: number;
  onReview: () => void;
  onDecline: () => void;
}) {
  const { state } = useGame();
  const totals = tradeTotals(state, trade);
  const isIncoming = trade.direction === 'incoming';
  const diff = totals.receive - totals.give;
  const statusTone =
    trade.status === 'settled' ? 'green' : trade.status === 'declined' ? 'red' : trade.status === 'proposed' ? 'blue' : 'neutral';

  return (
    <article className="glass overflow-hidden rounded-xl">
      <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.06] px-3 py-2.5">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-lg font-mono text-[11px] font-bold text-white"
          style={{ background: `${trade.partnerColor}33`, border: `1px solid ${trade.partnerColor}66`, color: trade.partnerColor }}
        >
          {trade.partnerName.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12px] text-white">
            {trade.partnerName}
            <span className="ml-2 font-mono text-[9px] uppercase tracking-wider text-[#6f7887]">
              {isIncoming ? 'vous propose' : 'proposition envoyée'}
            </span>
          </p>
          <p className="font-mono text-[8.5px] text-[#565e6b]">
            {timeAgo(trade.createdAt, now)} ·{' '}
            {trade.status === 'proposed' ? `expire dans ${formatRelativeDeadline(trade.expiresAt, now)}` : STATUS_LABELS[trade.status]}
          </p>
        </div>
        <Badge tone={statusTone as 'green' | 'red' | 'blue' | 'neutral'}>{STATUS_LABELS[trade.status]}</Badge>
      </div>

      <div className="grid gap-3 p-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
        <div>
          <p className="mb-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">
            Vous cédez {trade.give.length > 0 && `(${trade.give.length})`}
          </p>
          {trade.give.length === 0 && trade.giveCredits === 0 ? (
            <p className="text-[11px] text-[#565e6b]">Rien</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {trade.give.map((ref, i) => {
                const card = CARD_BY_ID.get(ref.cardId);
                return card ? (
                  <div key={`${ref.cardId}-${i}`} className="w-[62px]">
                    <CardVisual card={card} size="xs" interactive={false} />
                  </div>
                ) : null;
              })}
              {trade.giveCredits > 0 && <Chip icon={<CreditIcon className="h-3 w-3" />} label={formatCredits(trade.giveCredits)} />}
            </div>
          )}
        </div>

        <ArrowLeftRight className="mx-auto hidden h-5 w-5 text-[#565e6b] sm:block" />

        <div>
          <p className="mb-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">
            Vous recevez {trade.receive.length > 0 && `(${trade.receive.length})`}
          </p>
          {trade.receive.length === 0 && trade.receiveCredits === 0 ? (
            <p className="text-[11px] text-[#565e6b]">Rien</p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {trade.receive.map((ref, i) => {
                const card = CARD_BY_ID.get(ref.cardId);
                return card ? (
                  <div key={`${ref.cardId}-${i}`} className="w-[62px]">
                    <CardVisual card={card} size="xs" interactive={false} />
                  </div>
                ) : null;
              })}
              {trade.receiveCredits > 0 && <Chip icon={<CreditIcon className="h-3 w-3" />} label={formatCredits(trade.receiveCredits)} />}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] bg-black/20 px-3 py-2.5">
        <p className="text-[10.5px] text-[#6f7887]">
          Valeur cédée <span className="num text-white/80">{formatCredits(totals.give)}</span> · reçue{' '}
          <span className="num text-white/80">{formatCredits(totals.receive)}</span>
          {Math.abs(diff) > 1 && (
            <span className={cx('ml-2 num', diff >= 0 ? 'text-[#86e79e]' : 'text-[#ff8b82]')}>
              ({diff >= 0 ? '+' : ''}{formatPct((diff / Math.max(1, totals.give)) * 100)})
            </span>
          )}
        </p>
        <div className="flex gap-2">
          {trade.status === 'proposed' && isIncoming && (
            <>
              <Button variant="ghost" size="sm" onClick={onDecline}>
                <X className="h-3.5 w-3.5" /> Refuser
              </Button>
              <Button variant="primary" size="sm" onClick={onReview}>
                <Check className="h-3.5 w-3.5" /> Examiner
              </Button>
            </>
          )}
          {trade.status === 'proposed' && !isIncoming && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                const result = gameStore.cancelTrade(trade.id);
                if (!result.ok) alert(result.error);
              }}
            >
              Annuler la proposition
            </Button>
          )}
          {trade.status !== 'proposed' && trade.declineReason && (
            <p className="text-[10px] text-[#8b93a1]">{trade.declineReason}</p>
          )}
        </div>
      </div>
    </article>
  );
}

function Chip({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 self-center rounded-md border border-[#ffcc4d]/30 bg-[#ffcc4d]/10 px-2 py-1 font-mono text-[10px] text-[#ffdc8a]">
      {icon} {label}
    </span>
  );
}

function ReviewTradeModal({
  trade,
  step,
  onStep,
  onClose,
  onAccept,
}: {
  trade?: TradeOffer;
  step: 1 | 2;
  onStep: (s: 1 | 2) => void;
  onClose: () => void;
  onAccept: () => void;
}) {
  const { state } = useGame();
  const { prefs } = usePrefs();
  const still = useStill(prefs.reduceMotion);
  const [flying, setFlying] = useState(false);
  const acceptRef = useRef(onAccept);
  acceptRef.current = onAccept;

  // The cards physically cross before the exchange is committed. One beat,
  // skippable by clicking, and reduced motion collapses it to a flash.
  useEffect(() => {
    if (!flying) return;
    const timer = window.setTimeout(() => {
      setFlying(false);
      acceptRef.current();
    }, still ? 120 : 820);
    return () => window.clearTimeout(timer);
  }, [flying, still]);

  if (!trade) return null;
  const totals = tradeTotals(state, trade);
  const given = trade.give.map((ref) => CARD_BY_ID.get(ref.cardId)).filter((card): card is NonNullable<typeof card> => Boolean(card)).slice(0, 3);
  const received = trade.receive.map((ref) => CARD_BY_ID.get(ref.cardId)).filter((card): card is NonNullable<typeof card> => Boolean(card)).slice(0, 3);

  return (
    <Modal
      open
      onClose={onClose}
      dismissable={!flying}
      title={step === 1 ? 'Étape 1 — Examiner la proposition' : 'Étape 2 — Confirmation définitive'}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[10.5px] text-[#6f7887]">
            {step === 1 ? 'Aucun transfert à cette étape.' : 'Une fois confirmé, l\'échange est immédiat et irrévocable.'}
          </p>
          <div className="flex gap-2">
            {step === 1 ? (
              <>
                <Button variant="ghost" onClick={onClose}>Fermer</Button>
                <Button variant="primary" onClick={() => onStep(2)}>Continuer</Button>
              </>
            ) : (
              <>
                <Button variant="ghost" onClick={() => onStep(1)} disabled={flying}>Retour</Button>
                <Button variant="primary" onClick={() => setFlying(true)} loading={flying}>
                  <ShieldCheck className="h-4 w-4" /> Confirmer l'échange
                </Button>
              </>
            )}
          </div>
        </div>
      }
    >
      {flying && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#03050a]/88 px-6 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => {
            setFlying(false);
            acceptRef.current();
          }}
          role="status"
          aria-live="polite"
        >
          <div className="w-full max-w-md text-center">
            <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-[#8b93a1]">Transfert des cartes</p>
            <div className="relative mt-6 h-32">
              <div className="absolute inset-y-0 left-0 flex w-1/2 flex-col items-start justify-center gap-2">
                {given.map((card, i) => (
                  <motion.div
                    key={`give-${card.id}-${i}`}
                    className="w-[62px]"
                    initial={{ x: 0, opacity: 0, rotate: 0 }}
                    animate={still ? { opacity: [0, 1, 0] } : { x: [0, 46, 150], opacity: [0, 1, 0], rotate: [0, -4, -10] }}
                    transition={{ duration: still ? 0.12 : 0.72, delay: i * 0.06, ease: EASE.inOut }}
                  >
                    <CardVisual card={card} size="xs" interactive={false} />
                  </motion.div>
                ))}
                {given.length === 0 && trade.giveCredits > 0 && (
                  <Chip icon={<CreditIcon className="h-3 w-3" />} label={formatCredits(trade.giveCredits)} />
                )}
              </div>
              <span className="absolute left-1/2 top-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-[#080b11]">
                <motion.span
                  animate={still ? undefined : { rotate: [0, 180] }}
                  transition={{ duration: 0.72, ease: EASE.inOut }}
                >
                  <ArrowLeftRight className="h-4 w-4 text-white/70" />
                </motion.span>
              </span>
              <div className="absolute inset-y-0 right-0 flex w-1/2 flex-col items-end justify-center gap-2">
                {received.map((card, i) => (
                  <motion.div
                    key={`receive-${card.id}-${i}`}
                    className="w-[62px]"
                    initial={{ x: 0, opacity: 0, rotate: 0 }}
                    animate={still ? { opacity: [0, 1, 0] } : { x: [0, -46, -150], opacity: [0, 1, 0], rotate: [0, 4, 10] }}
                    transition={{ duration: still ? 0.12 : 0.72, delay: 0.08 + i * 0.06, ease: EASE.inOut }}
                  >
                    <CardVisual card={card} size="xs" interactive={false} />
                  </motion.div>
                ))}
              </div>
            </div>
            <motion.p
              className="display mt-6 text-[18px] uppercase tracking-[0.08em] text-white"
              initial={still ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ ...SPRING.snap, delay: still ? 0 : 0.32 }}
            >
              Échange conclu
            </motion.p>
          </div>
        </motion.div>
      )}

      <motion.div
        key={step}
        className="space-y-4"
        initial={still ? false : { opacity: 0, x: step === 1 ? -14 : 14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: DUR.base, ease: EASE.out }}
      >
        <div className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-lg font-mono text-[13px] font-bold"
            style={{ background: `${trade.partnerColor}30`, border: `1px solid ${trade.partnerColor}66`, color: trade.partnerColor }}
          >
            {trade.partnerName.slice(0, 1)}
          </span>
          <div>
            <p className="text-[12.5px] text-white">{trade.partnerName}</p>
            <p className="text-[11px] text-muted">{trade.message ?? 'Proposition d\'échange.'}</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-white/[0.07] p-3">
            <p className="mb-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#ff8b82]">Vous cédez</p>
            <div className="flex flex-wrap gap-1.5">
              {trade.give.map((ref, i) => {
                const card = CARD_BY_ID.get(ref.cardId);
                return card ? <div key={i} className="w-[66px]"><CardVisual card={card} size="xs" interactive={false} /></div> : null;
              })}
              {trade.giveCredits > 0 && <Chip icon={<CreditIcon className="h-3 w-3" />} label={formatCredits(trade.giveCredits)} />}
            </div>
            <p className="num mt-2 text-[12px] text-white">{formatCredits(totals.give)}</p>
          </div>
          <div className="rounded-lg border border-white/[0.07] p-3">
            <p className="mb-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#86e79e]">Vous recevez</p>
            <div className="flex flex-wrap gap-1.5">
              {trade.receive.map((ref, i) => {
                const card = CARD_BY_ID.get(ref.cardId);
                return card ? <div key={i} className="w-[66px]"><CardVisual card={card} size="xs" interactive={false} /></div> : null;
              })}
              {trade.receiveCredits > 0 && <Chip icon={<CreditIcon className="h-3 w-3" />} label={formatCredits(trade.receiveCredits)} />}
            </div>
            <p className="num mt-2 text-[12px] text-white">{formatCredits(totals.receive)}</p>
          </div>
        </div>

        {step === 2 && (
          <div className="rounded-lg border border-racing/30 bg-racing/[0.06] p-3 text-[11.5px] leading-relaxed text-[#ffb4ad]">
            <p className="mb-1 flex items-center gap-1.5 font-medium"><ShieldCheck className="h-3.5 w-3.5" /> Vérification finale</p>
            Les cartes seront retirées de votre collection immédiatement. Vérifiez que vous avez bien sélectionné les bons
            exemplaires, notamment en cas de doublon.
          </div>
        )}
      </motion.div>
    </Modal>
  );
}

function TradeBuilder({
  open,
  onClose,
  initialPartnerId,
}: {
  open: boolean;
  onClose: () => void;
  initialPartnerId?: string;
}) {
  const { state } = useGame();
  const { push } = useToast();
  const committed = useMemo(() => committedCardUids(state), [state]);
  const [step, setStep] = useState<1 | 2>(1);
  const [partnerId, setPartnerId] = useState(initialPartnerId ?? state.collectors[0]?.id ?? '');

  useEffect(() => {
    if (open && initialPartnerId) setPartnerId(initialPartnerId);
  }, [open, initialPartnerId]);
  const [giveUids, setGiveUids] = useState<string[]>([]);
  const [receiveIds, setReceiveIds] = useState<string[]>([]);
  const [credits, setCredits] = useState(0);
  const [message, setMessage] = useState('');

  const partner = state.collectors.find((c) => c.id === partnerId) ?? state.collectors[0];
  const friendPartner = Boolean(partner && isFriend(state, partner.id));
  const giveValue =
    giveUids.reduce((sum, uid) => {
      const owned = state.collection.find((c) => c.uid === uid);
      return sum + (owned ? cardValue(state, owned.cardId) : 0);
    }, 0) + credits;
  const receiveValue = receiveIds.reduce((sum, id) => sum + cardValue(state, id), 0);

  const availableOwn = state.collection.filter((c) => !committed.has(c.uid));
  const canSend = giveUids.length + receiveIds.length > 0 && giveValue > 0 && Boolean(partner);

  const reset = () => {
    setStep(1);
    setGiveUids([]);
    setReceiveIds([]);
    setCredits(0);
    setMessage('');
  };

  const send = () => {
    if (!partner) return;
    const result = gameStore.createTrade({
      partnerId: partner.id,
      giveUids,
      receiveCardIds: receiveIds,
      giveCredits: credits,
      receiveCredits: 0,
      message,
    });
    if (!result.ok) {
      push({ tone: 'error', title: 'Envoi impossible', description: result.error });
      return;
    }
    push({ tone: 'success', title: 'Proposition envoyée', description: `${partner.name} répondra dans quelques secondes.` });
    reset();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title={step === 1 ? 'Composer un échange' : 'Vérifier et envoyer'}
      size="xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] text-muted">
            Vous offrez <span className="num text-white">{formatCredits(giveValue)}</span> · vous demandez{' '}
            <span className="num text-white">{formatCredits(receiveValue)}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={step === 1 ? () => { reset(); onClose(); } : () => setStep(1)}>
              {step === 1 ? 'Annuler' : 'Retour'}
            </Button>
            {step === 1 ? (
              <Button variant="primary" onClick={() => setStep(2)} disabled={!canSend}>
                Vérifier <ArrowLeftRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="primary" onClick={send}>
                <ShieldCheck className="h-4 w-4" /> Envoyer la proposition
              </Button>
            )}
          </div>
        </div>
      }
    >
      {step === 1 ? (
        <div className="space-y-4">
          <Field label="Collectionneur partenaire">
            <select value={partnerId} onChange={(e) => { setPartnerId(e.target.value); setReceiveIds([]); }} className={inputClass}>
              {state.collectors.map((c) => (
                <option key={c.id} value={c.id}>
                  {isFriend(state, c.id) ? '★ ' : ''}{c.name} — {c.inventory.length} cartes
                </option>
              ))}
            </select>
          </Field>

          {friendPartner && partner && (
            <div className="flex items-start gap-2 rounded-lg border border-[#47d16c]/25 bg-[#47d16c]/[0.05] px-3 py-2.5">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#86e79e]" />
              <p className="text-[11px] leading-relaxed text-[#b7dcc1]">
                <span className="font-medium text-white">{partner.name} est dans votre cercle d’amis.</span> Cette
                proposition sera acceptée dès {Math.round(FRIEND_TRADE_RATIO * 100)} % de la valeur demandée.
              </p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff8b82]">
                Vos cartes · {giveUids.length} sélectionnée{giveUids.length > 1 ? 's' : ''}
              </p>
              <div className="max-h-[240px] overflow-y-auto rounded-lg border border-white/[0.06] p-1.5">
                {availableOwn.length === 0 && <p className="p-3 text-[11px] text-muted">Aucune carte disponible.</p>}
                <div className="grid grid-cols-3 gap-1.5">
                  {availableOwn.map((owned) => {
                    const card = CARD_BY_ID.get(owned.cardId);
                    if (!card) return null;
                    const selected = giveUids.includes(owned.uid);
                    return (
                      <button
                        key={owned.uid}
                        onClick={() => setGiveUids((prev) => (selected ? prev.filter((u) => u !== owned.uid) : [...prev, owned.uid]))}
                        className={cx('focus-ring relative rounded-md text-left', selected && 'ring-2 ring-racing')}
                      >
                        <CardVisual card={card} size="xs" interactive={false} dimmed={!selected} />
                        {selected && (
                          <motion.span
                            className="absolute right-1 top-1 rounded bg-racing p-0.5 text-white"
                            initial={{ scale: 0.3, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={SPRING.snap}
                          >
                            <Check className="h-3 w-3" />
                          </motion.span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#86e79e]">
                Cartes de {partner?.name ?? '—'} · {receiveIds.length} sélectionnée{receiveIds.length > 1 ? 's' : ''}
              </p>
              <div className="max-h-[240px] overflow-y-auto rounded-lg border border-white/[0.06] p-1.5">
                {(partner?.inventory.length ?? 0) === 0 && <p className="p-3 text-[11px] text-muted">Inventaire vide.</p>}
                <div className="grid grid-cols-3 gap-1.5">
                  {partner?.inventory.map((cardId, index) => {
                    const card = CARD_BY_ID.get(cardId);
                    if (!card) return null;
                    const selected = receiveIds.includes(cardId);
                    return (
                      <button
                        key={`${cardId}-${index}`}
                        onClick={() => setReceiveIds((prev) => (selected ? prev.filter((id) => id !== cardId) : [...prev, cardId]))}
                        className={cx('focus-ring relative rounded-md text-left', selected && 'ring-2 ring-[#47d16c]')}
                      >
                        <CardVisual card={card} size="xs" interactive={false} dimmed={!selected} />
                        {selected && (
                          <motion.span
                            className="absolute right-1 top-1 rounded bg-[#1c7a3a] p-0.5 text-white"
                            initial={{ scale: 0.3, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={SPRING.snap}
                          >
                            <Check className="h-3 w-3" />
                          </motion.span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Crédits ajoutés à votre offre" hint={`Solde : ${formatCredits(state.credits)}`}>
              <input
                type="number"
                min={0}
                max={state.credits}
                value={credits}
                onChange={(e) => setCredits(Math.max(0, Math.min(state.credits, Number(e.target.value) || 0)))}
                className={inputClass}
              />
            </Field>
            <Field label="Message (optionnel)">
              <input value={message} onChange={(e) => setMessage(e.target.value)} className={inputClass} maxLength={280} placeholder="Un petit mot pour le collectionneur…" />
            </Field>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-white/[0.07] bg-black/25 p-3 text-[11.5px]">
            <span className="text-muted">Balance de l'offre</span>
            <span className={cx('num', giveValue >= receiveValue ? 'text-[#86e79e]' : 'text-[#ff8b82]')}>
              {formatCredits(giveValue - receiveValue)}
            </span>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-white/[0.07] p-3">
              <p className="mb-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#ff8b82]">Vous cédez</p>
              <div className="flex flex-wrap gap-1.5">
                {giveUids.map((uid) => {
                  const owned = state.collection.find((c) => c.uid === uid);
                  const card = owned ? CARD_BY_ID.get(owned.cardId) : undefined;
                  return card ? <div key={uid} className="w-[66px]"><CardVisual card={card} size="xs" interactive={false} /></div> : null;
                })}
                {credits > 0 && <Chip icon={<CreditIcon className="h-3 w-3" />} label={formatCredits(credits)} />}
              </div>
              <p className="num mt-2 text-[12px] text-white">{formatCredits(giveValue)}</p>
            </div>
            <div className="rounded-lg border border-white/[0.07] p-3">
              <p className="mb-2 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#86e79e]">Vous recevez</p>
              <div className="flex flex-wrap gap-1.5">
                {receiveIds.map((id, i) => {
                  const card = CARD_BY_ID.get(id);
                  return card ? <div key={`${id}-${i}`} className="w-[66px]"><CardVisual card={card} size="xs" interactive={false} /></div> : null;
                })}
              </div>
              <p className="num mt-2 text-[12px] text-white">{formatCredits(receiveValue)}</p>
            </div>
          </div>
          <div className="rounded-lg border border-white/[0.07] bg-black/25 p-3 text-[11.5px] leading-relaxed text-muted">
            <p className="mb-1 flex items-center gap-1.5 font-medium text-white"><Search className="h-3.5 w-3.5" /> Le collectionneur évalue votre offre</p>
            Accepter dépend de la valeur relative des cartes et du moment. Une offre trop déséquilibrée sera refusée. Votre
            réponse arrivera dans quelques secondes.
          </div>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-muted">Solde après échange (si accepté)</span>
            <span className="num text-white">{formatCredits(state.credits - credits)}</span>
          </div>
        </div>
      )}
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
