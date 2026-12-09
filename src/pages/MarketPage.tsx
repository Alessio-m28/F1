import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, Search, ShoppingBag, Tag, Timer, X } from 'lucide-react';
import { CARD_BY_ID, CATEGORY_ORDER, FACETS, cardSearchText, categoryLabel } from '../data/catalog';
import { RARITIES, RARITY_ORDER } from '../data/rarities';
import type { CategoryKey, RarityKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { CreditIcon } from '../components/CreditIcon';
import { MomentOverlay, type Moment } from '../components/Cinematic';
import { SellCardModal } from '../components/SellCardModal';
import { Badge, Button, EmptyState, Field, Modal, Panel, inputClass, selectClass, useToast, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { SALE_FEE_PERCENT, buildMarketContext, feeFor, marketOverview, priceOf } from '../services/economy';
import { gameStore } from '../services/game';
import { formatCredits, formatDate, timeAgo } from '../utils/format';
import { AnimatedNumber, DUR, EASE, SPRING, useStill } from '../components/motion';

type SortKey = 'recent' | 'price-asc' | 'price-desc' | 'popularity' | 'value';

export default function MarketPage() {
  const { state } = useGame();
  const { prefs } = usePrefs();
  const { push } = useToast();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const [category, setCategory] = useState<CategoryKey | 'all'>('all');
  const [rarity, setRarity] = useState<RarityKey | 'all'>('all');
  const [team, setTeam] = useState('all');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [moment, setMoment] = useState<Moment | null>(null);
  const closeMoment = useCallback(() => setMoment(null), []);
  const [sort, setSort] = useState<SortKey>('recent');
  const [visible, setVisible] = useState(48);
  const [sellOpen, setSellOpen] = useState(false);
  const [buyId, setBuyId] = useState<string | null>(null);
  const still = useStill(prefs.reduceMotion);
  // A short ledger beat: the amount leaves the wallet in a single floating chip.
  const [spend, setSpend] = useState<{ id: number; amount: number } | null>(null);
  const spendTimer = useRef<number | undefined>(undefined);

  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const overview = useMemo(() => marketOverview(state), [state]);

  const listings = useMemo(() => {
    const term = deferred.trim().toLowerCase();
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Number.POSITIVE_INFINITY;
    const rows = state.listings
      .map((listing) => ({ listing, card: CARD_BY_ID.get(listing.cardId) }))
      .filter((row): row is { listing: (typeof state.listings)[number]; card: NonNullable<ReturnType<typeof CARD_BY_ID.get>> } => Boolean(row.card))
      .filter(({ listing, card }) => {
        if (term && !cardSearchText(card).includes(term)) return false;
        if (category !== 'all' && card.category !== category) return false;
        if (rarity !== 'all' && card.rarity !== rarity) return false;
        if (team !== 'all' && !card.tags.includes(team)) return false;
        if (listing.price < min || listing.price > max) return false;
        return true;
      });
    rows.sort((a, b) => {
      switch (sort) {
        case 'price-asc':
          return a.listing.price - b.listing.price;
        case 'price-desc':
          return b.listing.price - a.listing.price;
        case 'popularity': {
          const pa = state.marketTrades.filter((t) => t.cardId === a.card.id).length;
          const pb = state.marketTrades.filter((t) => t.cardId === b.card.id).length;
          return pb - pa;
        }
        case 'value': {
          const diffA = priceOf(a.card, ctx) - a.listing.price;
          const diffB = priceOf(b.card, ctx) - b.listing.price;
          return diffB - diffA;
        }
        default:
          return b.listing.createdAt - a.listing.createdAt;
      }
    });
    return rows;
  }, [state.listings, state.marketTrades, deferred, category, rarity, team, minPrice, maxPrice, sort, ctx]);

  useEffect(() => setVisible(48), [deferred, category, rarity, team, minPrice, maxPrice, sort]);
  useEffect(() => () => window.clearTimeout(spendTimer.current), []);

  const flashSpend = (amount: number) => {
    if (still) return;
    window.clearTimeout(spendTimer.current);
    setSpend({ id: Date.now(), amount });
    spendTimer.current = window.setTimeout(() => setSpend(null), 1300);
  };

  const myListings = state.listings.filter((l) => l.origin === 'player');
  const activeBuy = buyId ? state.listings.find((l) => l.id === buyId) : undefined;
  const buyCard = activeBuy ? CARD_BY_ID.get(activeBuy.cardId) : undefined;

  const celebrate = (cardId: string, price: number, seller: string) => {
    const card = CARD_BY_ID.get(cardId);
    if (!card) return;
    setMoment({
      tone: 'buy',
      kicker: 'Transaction confirmée',
      title: card.name,
      description: `La carte quitte l'annonce de ${seller} et rejoint immédiatement votre collection.`,
      cards: [card],
      value: formatCredits(price),
    });
  };

  const buy = (id?: string) => {
    const target = id ? state.listings.find((l) => l.id === id) : activeBuy;
    if (!target) return;
    if (!prefs.confirmPurchases) {
      const direct = gameStore.buyListing(target.id);
      if (!direct.ok) {
        push({ tone: 'error', title: 'Achat impossible', description: direct.error });
        return;
      }
      flashSpend(target.price);
      push({ tone: 'success', title: 'Carte achetée', description: `${CARD_BY_ID.get(target.cardId)?.name ?? 'Carte'} a rejoint votre collection.` });
      celebrate(target.cardId, target.price, target.sellerName);
      setBuyId(null);
      return;
    }
    const result = gameStore.buyListing(target.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Achat impossible', description: result.error });
      return;
    }
    flashSpend(target.price);
    celebrate(target.cardId, target.price, target.sellerName);
    push({
      tone: 'success',
      title: 'Carte achetée',
      description: `${CARD_BY_ID.get(target.cardId)?.name ?? 'Carte'} a rejoint votre collection.`,
    });
    setBuyId(null);
  };

  const cancel = (id: string) => {
    const result = gameStore.cancelListing(id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Annulation impossible', description: result.error });
      return;
    }
    push({ tone: 'info', title: 'Annonce annulée', description: 'La carte reste dans votre collection.' });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Marché"
        title="Marché des cartes"
        description="Achetez, vendez et comparez les prix. Les autres vendeurs sont des collectionneurs simulés localement."
        actions={
          <>
            <div className="relative flex items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2">
              <CreditIcon className="h-4 w-4" />
              <AnimatedNumber
                value={state.credits}
                format={(next) => formatCredits(next)}
                className="num text-[12px] text-white"
              />
              <AnimatePresence>
                {spend && (
                  <motion.span
                    key={spend.id}
                    className="num pointer-events-none absolute -top-1 right-0 translate-y-[-100%] rounded-md border border-[#ff8b82]/35 bg-[#1a0b0b] px-2 py-0.5 text-[10px] text-[#ff8b82] shadow-lg"
                    initial={{ opacity: 0, y: 4, scale: 0.9 }}
                    animate={{ opacity: 1, y: -6, scale: 1 }}
                    exit={{ opacity: 0, y: -18, scale: 0.96 }}
                    transition={{ duration: 0.42, ease: EASE.out }}
                    aria-live="polite"
                  >
                    −{formatCredits(spend.amount)}
                  </motion.span>
                )}
              </AnimatePresence>
            </div>
            <Button variant="primary" onClick={() => setSellOpen(true)}>
              <Tag className="h-4 w-4" /> Vendre une carte
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Mini label="Annonces actives" value={String(state.listings.length)} />
        <Mini label="Vos annonces" value={String(myListings.length)} />
        <Mini label="Volume 24 h" value={String(overview.volume24h)} />
        <Mini label="Valeur médiane du marché" value={overview.topValue[0] ? formatCredits(overview.topValue[0].price) : '—'} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div className="glass mb-4 rounded-xl p-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.6fr)_repeat(4,minmax(0,1fr))]">
              <div className="relative col-span-2 sm:col-span-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher une carte, un pilote, un sponsor…"
                  className={cx(inputClass, 'pl-9')}
                  aria-label="Rechercher une annonce"
                />
              </div>
              <select value={category} onChange={(e) => setCategory(e.target.value as CategoryKey | 'all')} className={selectClass} aria-label="Catégorie">
                <option value="all">Catégories</option>
                {CATEGORY_ORDER.map((c) => (
                  <option key={c} value={c}>{categoryLabel(c)}</option>
                ))}
              </select>
              <select value={rarity} onChange={(e) => setRarity(e.target.value as RarityKey | 'all')} className={selectClass} aria-label="Rareté">
                <option value="all">Raretés</option>
                {RARITY_ORDER.map((r) => (
                  <option key={r} value={r}>{RARITIES[r].label}</option>
                ))}
              </select>
              <select value={team} onChange={(e) => setTeam(e.target.value)} className={selectClass} aria-label="Écurie">
                <option value="all">Écuries</option>
                {FACETS.teams.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={selectClass} aria-label="Trier">
                <option value="recent">Plus récentes</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="popularity">Popularité</option>
                <option value="value">Meilleure affaire</option>
              </select>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#5f6774]">Prix</span>
                <input
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  type="number"
                  placeholder="min"
                  className={cx(inputClass, 'h-10 w-20 text-[11px] sm:h-8')}
                  aria-label="Prix minimum"
                />
                <span className="text-[#5f6774]">–</span>
                <input
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  type="number"
                  placeholder="max"
                  className={cx(inputClass, 'h-10 w-20 text-[11px] sm:h-8')}
                  aria-label="Prix maximum"
                />
              </div>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={`count-${listings.length}`}
                  className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#5f6774]"
                  initial={still ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4, transition: { duration: 0.12 } }}
                  transition={{ duration: DUR.fast, ease: EASE.out }}
                >
                  {listings.length} annonce{listings.length !== 1 ? 's' : ''}
                </motion.span>
              </AnimatePresence>
              {(query || category !== 'all' || rarity !== 'all' || team !== 'all' || minPrice || maxPrice) && (
                <button
                  onClick={() => {
                    setQuery('');
                    setCategory('all');
                    setRarity('all');
                    setTeam('all');
                    setMinPrice('');
                    setMaxPrice('');
                  }}
                  className="focus-ring ml-auto font-mono text-[9px] uppercase tracking-wider text-[#8b93a1] hover:text-white"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          </div>

          {listings.length === 0 ? (
            <Panel>
              <EmptyState
                icon={<ShoppingBag className="h-6 w-6" />}
                title="Aucune annonce ne correspond"
                description="Modifiez vos filtres ou ouvrez un booster : vous pouvez aussi mettre vos propres cartes en vente."
                action={<Button variant="primary" onClick={() => setSellOpen(true)}>Vendre une carte</Button>}
              />
            </Panel>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
                <AnimatePresence initial={false} mode="popLayout">
                {listings.slice(0, visible).map(({ listing, card }, cardIndex) => (
                  <motion.div
                    key={listing.id}
                    layout
                    initial={still ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.965 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.94, rotateZ: -1.2, transition: { duration: DUR.fast, ease: EASE.in } }}
                    transition={{ ...SPRING.soft, delay: Math.min(cardIndex * 0.018, 0.22) }}
                    className="glass group relative overflow-hidden rounded-xl p-2"
                  >
                    <Link to={`/card/${card.id}`} className="focus-ring block">
                      <CardVisual card={card} size="sm" price={priceOf(card, ctx)} />
                    </Link>
                    <div className="mt-2 px-0.5">
                      <div className="flex items-baseline justify-between gap-1">
                        <motion.span
                          key={listing.price}
                          className="num text-[14px] font-semibold text-white"
                          initial={still ? false : { opacity: 0.55, y: -3 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: DUR.base, ease: EASE.out }}
                        >
                          <AnimatedNumber value={listing.price} format={(next) => formatCredits(next)} duration={520} />
                        </motion.span>
                        {listing.price < priceOf(card, ctx) * 0.9 && (
                          <motion.span
                            initial={still ? false : { scale: 0.7, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ ...SPRING.snap, delay: 0.08 }}
                          >
                            <Badge tone="green">Affaire</Badge>
                          </motion.span>
                        )}
                      </div>
                      <p className="mt-1 flex items-center gap-1 truncate font-mono text-[8.5px] uppercase tracking-wider text-[#6f7887]">
                        <BadgeCheck className="h-3 w-3 shrink-0" />
                        {listing.sellerName}
                        {listing.origin === 'player' && <span className="text-racing">(vous)</span>}
                      </p>
                      <p className="mt-0.5 font-mono text-[8px] text-[#565e6b]">{timeAgo(listing.createdAt)}</p>
                      {listing.origin === 'player' ? (
                        <Button variant="danger" size="sm" className="mt-2 w-full" onClick={() => cancel(listing.id)}>
                          <X className="h-3 w-3" /> Annuler
                        </Button>
                      ) : (
                        <Button
                          variant="secondary"
                          size="sm"
                          className="mt-2 w-full"
                          onClick={() => (prefs.confirmPurchases ? setBuyId(listing.id) : buy(listing.id))}
                        >
                          <ShoppingBag className="h-3 w-3" /> Acheter
                        </Button>
                      )}
                    </div>
                  </motion.div>
                ))}
                </AnimatePresence>
              </div>
              {listings.length > visible && (
                <div className="mt-5 flex justify-center">
                  <Button variant="secondary" onClick={() => setVisible((v) => v + 48)}>
                    Afficher plus ({listings.length - visible})
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-4">
          <Panel title="Vos annonces" subtitle={`${myListings.length} carte(s) en vente`}>
            {myListings.length === 0 ? (
              <p className="text-[11.5px] leading-relaxed text-muted">
                Vous n'avez aucune carte en vente. Publiez une annonce pour fixer votre prix ; la commission est de{' '}
                {SALE_FEE_PERCENT} % à la vente.
              </p>
            ) : (
              <div className="space-y-2">
                <AnimatePresence initial={false}>
                {myListings.map((listing) => {
                  const card = CARD_BY_ID.get(listing.cardId);
                  if (!card) return null;
                  return (
                    <motion.div
                      key={listing.id}
                      layout
                      initial={still ? { opacity: 0 } : { opacity: 0, x: 10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 14, transition: { duration: DUR.fast, ease: EASE.in } }}
                      transition={{ ...SPRING.soft }}
                      className="flex items-center gap-2 rounded-lg border border-white/[0.05] bg-white/[0.02] p-2"
                    >
                      <div className="h-12 w-9 shrink-0">
                        <CardVisual card={card} size="xs" interactive={false} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] text-white">{card.name}</p>
                        <p className="num text-[10px] text-[#8b93a1]">{formatCredits(listing.price)}</p>
                        <p className="font-mono text-[8px] text-[#565e6b]">{formatDate(listing.expiresAt)}</p>
                      </div>
                      <button
                        onClick={() => cancel(listing.id)}
                        className="focus-ring rounded p-1 text-[#8b93a1] hover:bg-white/10 hover:text-white"
                        aria-label="Annuler l'annonce"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </motion.div>
                  );
                })}
                </AnimatePresence>
              </div>
            )}
            <Button variant="secondary" size="sm" className="mt-3 w-full" onClick={() => setSellOpen(true)}>
              <Tag className="h-3.5 w-3.5" /> Nouvelle annonce
            </Button>
          </Panel>

          <Panel title="Comment le prix est calculé">
            <p className="text-[11.5px] leading-relaxed text-muted">
              Chaque carte possède une valeur intrinsèque liée à sa rareté et à son prestige historique. Le prix du marché
              l'ajuste ensuite selon l'offre (annonces actives) et la demande réelle (transactions enregistrées).
            </p>
            <div className="mt-3 space-y-1.5 text-[10.5px] text-[#8b93a1]">
              <div className="flex justify-between"><span>Rareté</span><span className="text-white">Multiplicateur progressif</span></div>
              <div className="flex justify-between"><span>Offre</span><span className="text-white">Plus d'annonces = prix détendu</span></div>
              <div className="flex justify-between"><span>Demande</span><span className="text-white">Transactions récentes</span></div>
              <div className="flex justify-between"><span>Commission</span><span className="text-white">{feeFor(1000)} F1C / 1 000</span></div>
            </div>
            <p className="mt-3 flex items-start gap-1.5 text-[10px] leading-relaxed text-[#5f6774]">
              <Timer className="mt-0.5 h-3 w-3 shrink-0" /> Les annonces expirent après 7 jours.
            </p>
          </Panel>
        </div>
      </div>

      <SellCardModal open={sellOpen} onClose={() => setSellOpen(false)} />

      <Modal
        open={Boolean(activeBuy)}
        onClose={() => setBuyId(null)}
        title="Confirmer l'achat"
        size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setBuyId(null)}>Annuler</Button>
            <Button variant="primary" onClick={() => buy()} disabled={!activeBuy || state.credits < (activeBuy?.price ?? 0)}>
              Acheter maintenant
            </Button>
          </div>
        }
      >
        {activeBuy && buyCard && (
          <div className="space-y-4">
            <div className="grid grid-cols-[110px_1fr] gap-4">
              <CardVisual card={buyCard} size="sm" interactive={false} />
              <div>
                <p className="display text-[15px] uppercase text-white">{buyCard.name}</p>
                <p className="mt-1 text-[11px] text-muted">{buyCard.subtitle}</p>
                <p className="mt-3 text-[11px] text-muted">Vendeur</p>
                <p className="text-[12px] text-white">{activeBuy.sellerName}</p>
                <p className="mt-2 text-[11px] text-muted">Mise en vente</p>
                <p className="text-[12px] text-white">{formatDate(activeBuy.createdAt, true)}</p>
              </div>
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-black/25 p-3">
              <Field label="Détail du paiement">
                <div className="space-y-1 text-[12px]">
                  <div className="flex justify-between"><span className="text-muted">Prix</span><span className="num text-white">{formatCredits(activeBuy.price)}</span></div>
                  <div className="flex justify-between"><span className="text-muted">Solde actuel</span><span className="num text-white">{formatCredits(state.credits)}</span></div>
                  <div className="flex justify-between border-t border-white/[0.06] pt-1"><span className="text-muted">Après achat</span><span className={cx('num', state.credits < activeBuy.price ? 'text-[#ff8b82]' : 'text-[#86e79e]')}>{formatCredits(state.credits - activeBuy.price)}</span></div>
                </div>
              </Field>
            </div>
            {state.credits < activeBuy.price && (
              <p className="text-[11.5px] text-[#ff8b82]">Solde insuffisant : vendez une carte ou attendez vos prochains boosters.</p>
            )}
          </div>
        )}
      </Modal>
      <MomentOverlay moment={moment} onClose={closeMoment} />
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass rounded-lg px-3 py-3">
      <p className="font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#78808e]">{label}</p>
      <p className="num mt-1.5 truncate text-[15px] text-white">{value}</p>
    </div>
  );
}
