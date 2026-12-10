import { Suspense, lazy, useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BellRing,
  Crosshair,
  Info,
  Layers,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
} from 'lucide-react';
import { CARD_BY_ID, CATALOG, categoryLabel } from '../data/catalog';
import { EDITIONS, RARITIES } from '../data/rarities';
import { memes } from '../data/memes';
import { photoForCard } from '../data/photos';
import { TEAM_LOGOS } from '../data/teamLogos';
import { CardVisual } from '../components/CardVisual';
import { CARD_VARIANTS, VARIANT_BY_KEY, type VariantKey } from '../data/variants';
import { CreditIcon } from '../components/CreditIcon';
import { MomentOverlay, type Moment } from '../components/Cinematic';
/* recharts is ~400 kB: the card must paint before the chart chunk arrives. */
const PriceChart = lazy(() =>
  import('../components/PriceChart')
    .then((module) => ({ default: module.PriceChart }))
    // A failed chart chunk must never take the whole card down with it.
    .catch(() => ({ default: () => <span className="hidden" aria-hidden /> })),
);
import { DUR, EASE, SPRING, useStill } from '../components/motion';
import { SellCardModal } from '../components/SellCardModal';
import { Badge, Button, EmptyState, Modal, Panel, Segmented, btnClass, useToast, cx } from '../components/ui';
import { useGame, useNow } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { SALE_FEE_PERCENT, buildMarketContext, cardTrend, priceOf } from '../services/economy';
import { gameStore } from '../services/game';
import { committedCardUids } from '../services/world';
import { formatCredits, formatNumber, formatPct, timeAgo } from '../utils/format';
import NotFoundPage from './NotFoundPage';

const RANGES = [
  { value: '24h', label: '24 h', ms: 24 * 3600_000 },
  { value: '7d', label: '7 j', ms: 7 * 24 * 3600_000 },
  { value: '30d', label: '30 j', ms: 30 * 24 * 3600_000 },
  { value: '90d', label: '90 j', ms: 90 * 24 * 3600_000 },
  { value: 'all', label: 'Tout', ms: null },
] as const;

type RangeKey = (typeof RANGES)[number]['value'];

export default function CardPage() {
  const { cardId } = useParams();
  const navigate = useNavigate();
  const { state } = useGame();
  const { prefs } = usePrefs();
  const still = useStill(prefs.reduceMotion);
  const { push } = useToast();
  const now = useNow(15_000);
  const [range, setRange] = useState<RangeKey>('30d');
  const [sellOpen, setSellOpen] = useState(false);
  const [buyId, setBuyId] = useState<string | null>(null);

  const card = cardId ? CARD_BY_ID.get(cardId) : undefined;
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const committed = useMemo(() => committedCardUids(state), [state]);
  const owned = useMemo(() => state.collection.filter((c) => c.cardId === cardId), [state.collection, cardId]);
  const listings = useMemo(() => state.listings.filter((l) => l.cardId === cardId), [state.listings, cardId]);
  const related = useMemo(
    () => (card ? CATALOG.filter((c) => c.refId === card.refId && c.id !== card.id).slice(0, 8) : []),
    [card],
  );
  // The page shows one card, so it shows the best finish you own.
  const shownVariant = useMemo(() => {
    let best: VariantKey | undefined;
    let rank = -1;
    for (const entry of owned) {
      if (!entry.variant) continue;
      const next = CARD_VARIANTS.findIndex((variant) => variant.key === entry.variant);
      if (next > rank) {
        rank = next;
        best = entry.variant;
      }
    }
    return best;
  }, [owned]);

  // Declared before the `!card` early return so the hook order never changes.
  const [moment, setMoment] = useState<Moment | null>(null);

  if (!card) return <NotFoundPage />;

  const rarity = RARITIES[card.rarity];
  const edition = EDITIONS[card.edition];
  const marketPrice = priceOf(card, ctx);
  const activeRange = RANGES.find((r) => r.value === range)!;
  const trend = cardTrend(state, card.id, activeRange.ms, now);
  const meme = card.category === 'meme' ? memes.find((m) => m.id === card.refId) : undefined;
  const photo = photoForCard(card);
  const logo = card.category === 'team' ? TEAM_LOGOS[card.refId] : undefined;
  const availableOwned = owned.find((o) => !committed.has(o.uid));
  const buyListing = buyId ? state.listings.find((l) => l.id === buyId) : undefined;

  const favorite = owned.some((o) => o.favorite);
  const watched = state.watchedCards.includes(card.id);
  const closeMoment = useCallback(() => setMoment(null), []);
  const celebratePurchase = (price: number, seller: string) => {
    setMoment({
      tone: 'buy',
      kicker: 'Carte acquise',
      title: card.name,
      description: `Votre collection compte une carte de plus. Vendeur : ${seller}.`,
      cards: [card],
      value: formatCredits(price),
    });
  };

  const toggleFavorite = () => {
    const target = owned[0];
    if (!target) return;
    gameStore.toggleFavorite(target.uid);
    push({ tone: 'info', title: target.favorite ? 'Retirée des favoris' : 'Ajoutée aux favoris' });
  };

  const toggleWatch = () => {
    if (watched) {
      gameStore.unwatchCard(card.id);
      push({ tone: 'info', title: 'Surveillance arrêtée', description: card.name });
      return;
    }
    gameStore.watchCard(card.id);
    push({
      tone: 'info',
      title: 'Carte surveillée',
      description: 'Une notification arrivera dès qu’une annonce sera au marché, avec son prix.',
    });
  };

  const buy = () => {
    if (!buyListing) return;
    const result = gameStore.buyListing(buyListing.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Achat impossible', description: result.error });
      return;
    }
    celebratePurchase(buyListing.price, buyListing.sellerName);
    push({ tone: 'success', title: 'Carte achetée', description: `${card.name} a rejoint votre collection.` });
    setBuyId(null);
  };

  return (
    <div>
      <button
        onClick={() => navigate(-1)}
        className="focus-ring mb-4 inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#8b93a1] transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Retour
      </button>

      <div className="grid gap-5 lg:grid-cols-[356px_minmax(0,1fr)] xl:grid-cols-[390px_minmax(0,1fr)]">
        <div>
          {/* The detail view inherits the card's own material: it rises out of
              the page and turns its face to the reader. High rarities get a
              colour bloom behind the frame. */}
          <motion.div
            className="mx-auto max-w-[360px] lg:sticky lg:top-24"
            initial={still ? { opacity: 0 } : { opacity: 0, y: 30, scale: 0.93, rotateX: 9 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            transition={still ? { duration: 0.2 } : { ...SPRING.heavy }}
            style={{ transformPerspective: 1300 }}
          >
            {rarity.order >= 4 && (
              <motion.span
                className="pointer-events-none absolute inset-6 -z-10 rounded-[28px] blur-2xl"
                style={{ background: `radial-gradient(circle, ${rarity.color}55, transparent 70%)` }}
                initial={still ? { opacity: 0.5 } : { opacity: 0, scale: 0.8 }}
                animate={{ opacity: still ? 0.5 : 0.85, scale: 1 }}
                transition={{ duration: DUR.cinematic, ease: EASE.out, delay: 0.1 }}
                aria-hidden
              />
            )}
            <CardVisual
              card={card}
              size="lg"
              tilt
              price={marketPrice}
              favorite={favorite}
              variant={shownVariant}
            />
            <div className="mt-3 grid grid-cols-2 gap-2">
              {availableOwned ? (
                <Button variant="secondary" size="sm" onClick={() => setSellOpen(true)}>
                  <Tag className="h-3.5 w-3.5" /> Vendre
                </Button>
              ) : (
                <Link to="/packs" className={btnClass('secondary', 'sm')}>
                  <Layers className="h-3.5 w-3.5" /> Obtenir
                </Link>
              )}
              <Button variant="secondary" size="sm" onClick={toggleFavorite} disabled={owned.length === 0}>
                <Star className={cx('h-3.5 w-3.5', favorite && 'fill-[#ffcc4d] text-[#ffcc4d]')} />
                {favorite ? 'Favori' : 'Favori'}
              </Button>
            </div>
            <Button variant="secondary" size="sm" full className="mt-2" onClick={toggleWatch}>
              <BellRing className={cx('h-3.5 w-3.5', watched && 'text-[#ffcc4d]')} />
              {watched ? 'Surveillance active' : 'Surveiller au marché'}
            </Button>
            <p className="mt-1.5 text-[10px] leading-relaxed text-[#5f6774]">
              {watched
                ? 'Un message avec son prix arrive à chaque nouvelle annonce.'
                : 'Recevez une notification avec son prix dès qu’elle est en vente.'}
            </p>
            {shownVariant && (
              <div className="mt-2 flex items-start gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
                <span
                  className="card-variant-chip mt-0.5 shrink-0"
                  style={{ '--variant': VARIANT_BY_KEY[shownVariant].color } as React.CSSProperties}
                >
                  {VARIANT_BY_KEY[shownVariant].short}
                </span>
                <span className="text-[10px] leading-relaxed text-[#8b93a1]">
                  Variante {VARIANT_BY_KEY[shownVariant].label}. {VARIANT_BY_KEY[shownVariant].hint}
                </span>
              </div>
            )}
            <div className="mt-2 flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#6f7887]">Exemplaires possédés</span>
              <span className="num text-[13px] text-white">{owned.length}</span>
            </div>
          </motion.div>
        </div>

        <div className="min-w-0 space-y-4">
          <motion.div
            className="glass rounded-xl p-4 sm:p-5"
            initial={still ? { opacity: 0 } : { opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.slow, ease: EASE.out, delay: still ? 0 : 0.06 }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{categoryLabel(card.category)}</Badge>
              <span
                className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em]"
                style={{ borderColor: `${rarity.color}55`, color: rarity.color, background: `${rarity.color}12` }}
              >
                {card.rarity === 'iconic' && <Sparkles className="h-2.5 w-2.5" />}
                {rarity.label}
              </span>
              <Badge tone="gold">{edition.label}</Badge>
              {card.year && <Badge tone="neutral">{card.year}</Badge>}
            </div>

            <h1 className="display mt-3 text-[26px] uppercase leading-none text-white sm:text-[34px]">{card.name}</h1>
            <p className="mt-2 text-[12.5px] text-muted">{card.subtitle}</p>

            {card.flavor && (
              <p className="mt-4 border-l-2 pl-3 text-[12px] leading-relaxed text-[#c3c9d6]" style={{ borderColor: rarity.color }}>
                {card.flavor}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {Object.entries(card.meta).map(([label, value]) => (
                <div key={label} className="rounded-lg border border-white/[0.06] bg-black/20 px-2.5 py-2">
                  <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#6f7887]">{label}</p>
                  <p className="num mt-0.5 truncate text-[12px] text-white" title={value}>{value}</p>
                </div>
              ))}
            </div>

            {meme && (
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
                  <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">Le meme</p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#c3c9d6]">{meme.description}</p>
                  {meme.quote && <p className="mt-2 text-[11px] italic text-white/70">« {meme.quote} »</p>}
                </div>
                <div className="rounded-lg border border-[#ffcc4d]/20 bg-[#ffcc4d]/[0.04] p-3">
                  <p className="flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#ffcc4d]">
                    <Info className="h-3 w-3" /> Contexte réel
                  </p>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#c3c9d6]">{meme.context}</p>
                </div>
              </div>
            )}

            <p className="mt-4 flex items-start gap-1.5 text-[10px] leading-relaxed text-[#5f6774]">
              <Crosshair className="mt-0.5 h-3 w-3 shrink-0" />
              {logo
                ? logo.generated
                  ? 'Wordmark typographique original, sans source externe.'
                  : 'Logo de l’écurie, source ci-dessous.'
                : photo
                  ? photo.illustrative
                    ? 'Visuel d’illustration, crédité ci-dessous.'
                    : 'Photographie sous licence, créditée ci-dessous.'
                  : 'Illustration originale générée par le jeu.'}{' '}
              Données historiques compilées ; les logos servent uniquement à identifier les écuries. Les tracés de circuits
              sont stylisés, non géoréférencés.
            </p>
            {logo && !logo.generated && logo.sourceUrl && (
              <p className="mt-2 text-[10px] leading-relaxed text-[#7c7c85]">
                Logo : page source sur{' '}
                <a href={logo.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">
                  Wikipédia / Wikimedia Commons
                </a>
                . Marque utilisée uniquement pour identifier l’écurie.
              </p>
            )}
            {logo?.generated && (
              <p className="mt-2 text-[10px] leading-relaxed text-[#7c7c85]">
                Logo : wordmark typographique dessiné par le jeu, aucune source externe.
              </p>
            )}
            {!logo && photo && (
              <p className="mt-2 text-[10px] leading-relaxed text-[#7c7c85]">
                {photo.illustrative
                  ? 'Visuel d’illustration'
                  : photo.license === 'Illustration originale'
                    ? 'Illustration'
                    : 'Photo'}{' '}
                : {photo.author}, « {photo.title} »,{' '}
                <a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">
                  {photo.license}
                </a>
                , via{' '}
                <a href={photo.sourceUrl} target="_blank" rel="noreferrer" className="underline hover:text-white">
                  {photo.license === 'Illustration originale' ? 'F1 LEGENDS' : 'Wikimedia Commons'}
                </a>
                .{photo.illustrative ? ' Il ne représente pas nécessairement le sujet de la carte.' : ''}
              </p>
            )}
          </motion.div>

          <Panel
            title="Historique du prix"
            subtitle="Transactions réelles du marché local"
            action={<Segmented value={range} onChange={(v) => setRange(v)} options={RANGES.map((r) => ({ value: r.value, label: r.label }))} />}
          >
            <motion.div
              className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.08 } } }}
            >
              {[
                { label: 'Prix actuel', value: formatCredits(marketPrice), accent: true },
                { label: 'Moyenne', value: trend.volume ? formatCredits(trend.average) : '—' },
                { label: 'Plus haut', value: trend.volume ? formatCredits(trend.high) : '—' },
                { label: 'Plus bas', value: trend.volume ? formatCredits(trend.low) : '—' },
              ].map((stat) => (
                <motion.div
                  key={stat.label}
                  variants={{
                    hidden: still ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 },
                    show: { opacity: 1, y: 0, scale: 1, transition: { duration: DUR.base, ease: EASE.out } },
                  }}
                >
                  <PriceStat label={stat.label} value={stat.value} accent={stat.accent} />
                </motion.div>
              ))}
            </motion.div>
            <Suspense fallback={<div className="skel h-[168px] w-full rounded-lg" aria-label="Chargement du graphique" />}>
              <PriceChart points={trend.points} color={rarity.color} windowMs={activeRange.ms} />
            </Suspense>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#6f7887]">
                Volume : {formatNumber(trend.volume)} transaction{trend.volume !== 1 ? 's' : ''} sur {activeRange.label}
              </p>
              {trend.changePct !== null ? (
                <span className={cx('num text-[11.5px]', trend.changePct >= 0 ? 'text-[#86e79e]' : 'text-[#ff8b82]')}>
                  {formatPct(trend.changePct)} sur la période
                </span>
              ) : (
                <span className="text-[10.5px] text-[#5f6774]">Évolution indisponible</span>
              )}
            </div>
          </Panel>

          <Panel title="Annonces en cours" subtitle={`${listings.length} exemplaire(s) sur le marché`} padded={false}>
            {listings.length === 0 ? (
              <EmptyState
                icon={<ShoppingBag className="h-6 w-6" />}
                title="Aucune annonce pour cette carte"
                description="Mettez la vôtre en vente ou revenez plus tard : le marché se renouvelle automatiquement."
                action={
                  availableOwned ? (
                    <Button variant="secondary" onClick={() => setSellOpen(true)}>Vendre un exemplaire</Button>
                  ) : (
                    <Link to="/market" className={btnClass('secondary', 'md')}>Explorer le marché</Link>
                  )
                }
              />
            ) : (
              <div className="divide-y divide-white/[0.05]">
                <AnimatePresence initial={false}>
                {listings.map((listing) => (
                  <motion.div
                    key={listing.id}
                    layout
                    initial={still ? { opacity: 0 } : { opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, height: 0, transition: { duration: DUR.fast, ease: EASE.in } }}
                    transition={{ duration: DUR.base, ease: EASE.out }}
                    className="flex items-center gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] text-white">
                        {listing.sellerName}
                        {listing.origin === 'player' && <span className="ml-2 text-[10px] text-racing">(vous)</span>}
                      </p>
                      <p className="font-mono text-[9px] text-[#5f6774]">
                        {timeAgo(listing.createdAt)} · expire {new Date(listing.expiresAt).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                    <span className="num text-[13px] text-white">{formatCredits(listing.price)}</span>
                    {listing.origin === 'player' ? (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          const result = gameStore.cancelListing(listing.id);
                          if (!result.ok) push({ tone: 'error', title: 'Annulation impossible', description: result.error });
                        }}
                      >
                        Annuler
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          if (!prefs.confirmPurchases) {
                            const result = gameStore.buyListing(listing.id);
                            if (!result.ok) push({ tone: 'error', title: 'Achat impossible', description: result.error });
                            else {
                              celebratePurchase(listing.price, listing.sellerName);
                              push({ tone: 'success', title: 'Carte achetée', description: `${card.name} a rejoint votre collection.` });
                            }
                          } else {
                            setBuyId(listing.id);
                          }
                        }}
                      >
                        <ShoppingBag className="h-3 w-3" /> Acheter
                      </Button>
                    )}
                  </motion.div>
                ))}
                </AnimatePresence>
              </div>
            )}
          </Panel>

          {related.length > 0 && (
            <Panel title="Autres éditions" subtitle="Même sujet, variantes de collection">
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                {related.map((variant, index) => (
                  <motion.div
                    key={variant.id}
                    initial={still ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.95 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: DUR.base, ease: EASE.out, delay: still ? 0 : index * 0.035 }}
                  >
                    <Link to={`/card/${variant.id}`} className="focus-ring block">
                      <CardVisual card={variant} size="xs" />
                    </Link>
                  </motion.div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      </div>

      <SellCardModal open={sellOpen} onClose={() => setSellOpen(false)} preselectedUid={availableOwned?.uid} />

      <Modal
        open={Boolean(buyListing)}
        onClose={() => setBuyId(null)}
        title="Confirmer l'achat"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setBuyId(null)}>Annuler</Button>
            <Button variant="primary" onClick={buy} disabled={!buyListing || state.credits < (buyListing?.price ?? 0)}>
              Acheter
            </Button>
          </div>
        }
      >
        {buyListing && (
          <div className="space-y-3 text-[12px]">
            <div className="flex items-center justify-between">
              <span className="text-muted">Prix</span>
              <span className="num text-white">{formatCredits(buyListing.price)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted">Vendeur</span>
              <span className="text-white">{buyListing.sellerName}</span>
            </div>
            <div className="flex items-center justify-between border-t border-white/[0.07] pt-2">
              <span className="text-muted">Solde après achat</span>
              <span className={cx('num', state.credits < buyListing.price ? 'text-[#ff8b82]' : 'text-[#86e79e]')}>
                {formatCredits(state.credits - buyListing.price)}
              </span>
            </div>
            <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-[#5f6774]">
              <CreditIcon className="mt-0.5 h-3 w-3 shrink-0" /> Le vendeur reçoit le montant moins une commission de {SALE_FEE_PERCENT} %.
            </p>
          </div>
        )}
      </Modal>
      <MomentOverlay moment={moment} onClose={closeMoment} />
    </div>
  );
}

function PriceStat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-black/20 p-2.5">
      <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#6f7887]">{label}</p>
      <p className={cx('num mt-0.5 truncate text-[12.5px]', accent ? 'text-white' : 'text-[#c3c9d6]')}>{value}</p>
    </div>
  );
}
