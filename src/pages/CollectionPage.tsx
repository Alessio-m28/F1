import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Filter, Layers, Search, Star, Target } from 'lucide-react';
import { CATALOG, CARD_BY_ID, CATEGORY_ORDER, FACETS, cardSearchText, categoryLabel } from '../data/catalog';
import { RARITIES, RARITY_ORDER, byRarityDesc } from '../data/rarities';
import type { CategoryKey, RarityKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { CreditIcon } from '../components/CreditIcon';
import { SellDuplicatesModal } from '../components/SellDuplicatesModal';
import { AnimatedNumber, EASE } from '../components/motion';
import { Button, EmptyState, Panel, ProgressBar, Segmented, inputClass, selectClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { bestOwnedVariants, buildGoals, completion, duplicateSaleGroups, uniqueOwned } from '../services/collection';
import { buildMarketContext, collectionValue, priceOf } from '../services/economy';
import { gameStore } from '../services/game';
import { committedCardUids } from '../services/world';
import { formatCredits, formatNumber } from '../utils/format';

type SortKey = 'recent' | 'value-desc' | 'value-asc' | 'rarity' | 'name';

const SORTS: Array<{ value: SortKey; label: string }> = [
  { value: 'rarity', label: 'Rareté ↓' },
  { value: 'recent', label: 'Récentes' },
  { value: 'value-desc', label: 'Valeur ↓' },
  { value: 'value-asc', label: 'Valeur ↑' },
  { value: 'name', label: 'A–Z' },
];

export default function CollectionPage() {
  const { state } = useGame();
  const { prefs, setPrefs } = usePrefs();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState<CategoryKey | 'all'>('all');
  const [rarities, setRarities] = useState<RarityKey[]>(() => {
    const initial = params.get('rarity');
    return initial && RARITY_ORDER.includes(initial as RarityKey) ? [initial as RarityKey] : [];
  });
  const [team, setTeam] = useState('all');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [duplicatesOnly, setDuplicatesOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>((params.get('sort') as SortKey) ?? prefs.defaultSort);
  const [view, setView] = useState<'grid' | 'album'>(prefs.collectionView);
  const [visible, setVisible] = useState(60);
  const [sellDuplicatesOpen, setSellDuplicatesOpen] = useState(false);

  const queryParam = params.get('q') ?? '';
  useEffect(() => {
    setQuery((current) => (current === queryParam ? current : queryParam));
  }, [queryParam]);

  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const unique = useMemo(() => uniqueOwned(state), [state]);
  const bestVariants = useMemo(() => bestOwnedVariants(state.collection), [state.collection]);
  const stats = useMemo(() => completion(state), [state]);
  const goals = useMemo(() => buildGoals(state), [state]);
  const value = useMemo(() => collectionValue(state.collection, ctx), [state.collection, ctx]);
  const committed = useMemo(() => committedCardUids(state), [state]);
  const duplicateSale = useMemo(() => duplicateSaleGroups(state, ctx), [state, ctx]);
  const duplicateSaleCount = duplicateSale.reduce((total, group) => total + group.sellable, 0);

  useEffect(() => {
    const next = new URLSearchParams(params);
    if (deferredQuery) next.set('q', deferredQuery);
    else next.delete('q');
    if (sort !== 'recent') next.set('sort', sort);
    else next.delete('sort');
    if (rarities.length === 1) next.set('rarity', rarities[0]);
    else next.delete('rarity');
    setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferredQuery, sort, rarities]);

  useEffect(() => {
    setVisible(60);
  }, [deferredQuery, category, rarities, team, favoritesOnly, duplicatesOnly, view, sort]);

  const matchesFilters = (card: (typeof CATALOG)[number]) => {
    if (category !== 'all' && card.category !== category) return false;
    if (rarities.length > 0 && !rarities.includes(card.rarity)) return false;
    if (team !== 'all' && !card.tags.includes(team)) return false;
    if (deferredQuery && !cardSearchText(card).includes(deferredQuery.toLowerCase())) return false;
    return true;
  };

  const ownedInstances = useMemo(() => {
    if (view !== 'grid') return [];
    const rows = state.collection
      .map((owned) => ({ owned, card: CARD_BY_ID.get(owned.cardId) }))
      .filter((row): row is { owned: typeof state.collection[number]; card: NonNullable<ReturnType<typeof CARD_BY_ID.get>> } => Boolean(row.card));
    return rows.filter(({ owned, card }) => {
      if (!matchesFilters(card)) return false;
      if (favoritesOnly && !owned.favorite) return false;
      if (duplicatesOnly && (unique.get(card.id)?.count ?? 0) < 2) return false;
      return true;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, state.collection, category, rarities, team, deferredQuery, favoritesOnly, duplicatesOnly, unique]);

  const sortedInstances = useMemo(() => {
    if (view !== 'grid') return [];
    const rows = [...ownedInstances];
    rows.sort((a, b) => {
      switch (sort) {
        case 'value-desc':
          return priceOf(b.card, ctx) - priceOf(a.card, ctx);
        case 'value-asc':
          return priceOf(a.card, ctx) - priceOf(b.card, ctx);
        case 'rarity':
          return byRarityDesc(a.card, b.card) || priceOf(b.card, ctx) - priceOf(a.card, ctx);
        case 'name':
          return a.card.name.localeCompare(b.card.name, 'fr');
        default:
          return b.owned.acquiredAt - a.owned.acquiredAt;
      }
    });
    return rows;
  }, [view, ownedInstances, sort, ctx]);

  const albumRows = useMemo(() => {
    if (view !== 'album') return [];
    const rows = CATALOG.filter(matchesFilters).map((card) => ({
      card,
      entry: unique.get(card.id),
    }));
    if (favoritesOnly) return rows.filter((row) => row.entry?.favorite);
    if (duplicatesOnly) return rows.filter((row) => (row.entry?.count ?? 0) > 1);
    rows.sort((a, b) => {
      const ownedDiff = Number(Boolean(b.entry)) - Number(Boolean(a.entry));
      if (sort === 'name') return a.card.name.localeCompare(b.card.name, 'fr');
      if (sort === 'value-desc' || sort === 'value-asc') {
        const dir = sort === 'value-desc' ? -1 : 1;
        return (priceOf(a.card, ctx) - priceOf(b.card, ctx)) * dir;
      }
      return ownedDiff || byRarityDesc(a.card, b.card);
    });
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, category, rarities, team, deferredQuery, favoritesOnly, duplicatesOnly, sort, unique, ctx]);

  const filteredTotal = view === 'grid' ? sortedInstances.length : albumRows.length;
  const shown = view === 'grid' ? sortedInstances.slice(0, visible) : albumRows.slice(0, visible);
  // Re-key the grid when the selection changes so the entrance cascade replays.
  const gridKey = [view, category, team, sort, deferredQuery, rarities.join('.'), favoritesOnly, duplicatesOnly]
    .map(String)
    .join('|');

  const toggleRarity = (rarity: RarityKey) => {
    setRarities((prev) => (prev.includes(rarity) ? prev.filter((r) => r !== rarity) : [...prev, rarity]));
  };

  const changeView = (next: 'grid' | 'album') => {
    setView(next);
    setPrefs({ collectionView: next });
  };

  const resetFilters = () => {
    setRarities([]);
    setTeam('all');
    setCategory('all');
    setFavoritesOnly(false);
    setDuplicatesOnly(false);
    setQuery('');
  };

  return (
    <div>
      <PageHeader
        eyebrow="Ma Collection"
        title="Ma collection"
        description="Toutes vos cartes, leurs doublons et l'album complet avec les silhouettes des cartes manquantes."
        actions={
          <>
            <Link to="/packs" className="inline-flex">
              <Button variant="primary">
                <Layers className="h-4 w-4" /> Ouvrir un booster
              </Button>
            </Link>
            <Segmented
              value={view}
              onChange={changeView}
              options={[
                { value: 'grid', label: 'Collection' },
                { value: 'album', label: 'Album' },
              ]}
            />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0">
          <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <Stat label="Valeur estimée" value={value} format={(n) => formatCredits(n)} accent="#ffcc4d" />
            <Stat label="Cartes" value={state.collection.length} format={(n) => formatNumber(n)} accent="#e10600" />
            <Stat
              label="Uniques"
              value={stats.unique}
              format={(n) => `${formatNumber(n)} / ${formatNumber(stats.total)}`}
              accent="#3d8bff"
            />
            <Stat label="Doublons" value={stats.duplicates} format={(n) => formatNumber(n)} accent="#47d16c" />
          </div>

          <div className="glass z-20 mb-4 rounded-xl p-3 shadow-[0_18px_36px_-30px_rgba(0,0,0,0.95)] md:sticky md:top-[4.75rem]">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[minmax(0,1.5fr)_repeat(3,minmax(0,1fr))]">
              <div className="relative col-span-2 sm:col-span-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher une carte, un pilote…"
                  className={cx(inputClass, 'pl-9')}
                  aria-label="Rechercher dans la collection"
                />
              </div>
              <select value={category} onChange={(e) => setCategory(e.target.value as CategoryKey | 'all')} className={selectClass} aria-label="Catégorie">
                <option value="all">Catégories</option>
                {CATEGORY_ORDER.map((c) => (
                  <option key={c} value={c}>{categoryLabel(c)}</option>
                ))}
              </select>
              <select value={team} onChange={(e) => setTeam(e.target.value)} className={selectClass} aria-label="Écurie">
                <option value="all">Écuries</option>
                {FACETS.teams.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={cx(selectClass, 'col-span-2 sm:col-span-1')} aria-label="Tri">
                {SORTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#5f6774]">
                <Filter className="h-3 w-3" /> Rareté
              </span>
              {RARITY_ORDER.map((rarity) => {
                const active = rarities.includes(rarity);
                return (
                  <button
                    key={rarity}
                    onClick={() => toggleRarity(rarity)}
                    className={cx(
                      'pressable focus-ring inline-flex min-h-[30px] items-center rounded-md border px-2 py-1.5 font-mono text-[8.5px] uppercase tracking-wider transition',
                      active ? 'text-white' : 'text-[#8b93a1] hover:text-white',
                    )}
                    style={{
                      borderColor: active ? RARITIES[rarity].color : 'rgba(255,255,255,0.1)',
                      background: active ? `${RARITIES[rarity].color}22` : 'transparent',
                    }}
                  >
                    {RARITIES[rarity].label}
                  </button>
                );
              })}
              <span className="mx-1 h-4 w-px bg-white/10" />
              <button
                onClick={() => setFavoritesOnly((v) => !v)}
                className={cx(
                  'pressable focus-ring flex min-h-[30px] items-center gap-1 rounded-md border px-2 py-1.5 font-mono text-[8.5px] uppercase tracking-wider transition',
                  favoritesOnly ? 'border-[#ffcc4d]/60 bg-[#ffcc4d]/10 text-[#ffdc8a]' : 'border-white/10 text-[#8b93a1] hover:text-white',
                )}
              >
                <Star className="h-3 w-3" /> Favoris
              </button>
              <button
                onClick={() => setDuplicatesOnly((v) => !v)}
                className={cx(
                  'pressable focus-ring inline-flex min-h-[30px] items-center rounded-md border px-2 py-1.5 font-mono text-[8.5px] uppercase tracking-wider transition',
                  duplicatesOnly ? 'border-[#47d16c]/60 bg-[#47d16c]/10 text-[#86e79e]' : 'border-white/10 text-[#8b93a1] hover:text-white',
                )}
              >
                Doublons
              </button>
              {(rarities.length > 0 || team !== 'all' || category !== 'all' || favoritesOnly || duplicatesOnly || query) && (
                <button
                  onClick={resetFilters}
                  className="focus-ring ml-auto font-mono text-[8.5px] uppercase tracking-wider text-[#8b93a1] underline-offset-2 hover:text-white hover:underline"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          </div>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#6f7887]">
              <span>{view === 'grid' ? 'Vos cartes' : 'Album complet'} ·</span>
              <AnimatedNumber value={filteredTotal} format={(next) => formatNumber(next)} className="text-white/80" />
              <span className="sr-only">{view === 'grid' ? 'exemplaires' : 'cartes'}</span>
              <span aria-hidden>{view === 'grid' ? 'exemplaires' : 'cartes'}</span>
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSellDuplicatesOpen(true)}
              disabled={duplicateSaleCount === 0}
              className="border-[#47d16c]/25 bg-[#47d16c]/[0.055] text-[#b9f2c8] hover:border-[#47d16c]/40 hover:bg-[#47d16c]/10"
              title={
                duplicateSaleCount > 0
                  ? `Vendre ${formatNumber(duplicateSaleCount)} doublons au marché`
                  : 'Aucun doublon vendable pour le moment'
              }
            >
              <CreditIcon className="h-3.5 w-3.5" />
              Vendre les doublons
              <span className="num rounded bg-[#47d16c]/15 px-1.5 py-0.5 text-[9px] text-[#86e79e]">
                {formatNumber(duplicateSaleCount)}
              </span>
            </Button>
          </div>

          {shown.length === 0 ? (
            <Panel>
              <EmptyState
                icon={<Layers className="h-6 w-6" />}
                title={state.collection.length === 0 ? 'Votre collection est vide' : 'Aucune carte ne correspond'}
                description={
                  state.collection.length === 0
                    ? 'Ouvrez un booster pour obtenir vos premières cartes. Chaque tirage est enregistré localement.'
                    : 'Essayez de retirer un filtre ou de modifier votre recherche.'
                }
                action={
                  state.collection.length === 0 ? (
                    <Link to="/packs">
                      <Button variant="primary">Ouvrir un booster</Button>
                    </Link>
                  ) : (
                    <Button variant="secondary" onClick={resetFilters}>
                      Effacer les filtres
                    </Button>
                  )
                }
              />
            </Panel>
          ) : (
            <>
              <motion.div
                key={gridKey}
                className="stagger-in grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: EASE.out }}
              >
                {view === 'grid'
                  ? shown.map((row) => {
                      const { owned, card } = row as { owned: (typeof state.collection)[number]; card: (typeof CATALOG)[number] };
                      return (
                        <div key={owned.uid} className="defer-card group relative">
                          <Link to={`/card/${card.id}`} className="focus-ring block">
                            <CardVisual
                              card={card}
                              price={priceOf(card, ctx)}
                              favorite={owned.favorite}
                              variant={owned.variant}
                              ribbon={committed.has(owned.uid) ? 'ENGAGÉE' : undefined}
                            />
                          </Link>
                          <motion.button
                            onClick={(e) => {
                              e.preventDefault();
                              gameStore.toggleFavorite(owned.uid);
                            }}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.82 }}
                            transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                            className={cx(
                              'focus-ring absolute -right-1 bottom-0 top-0 z-20 my-auto flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-[#080b11]/95 shadow-[0_4px_12px_rgba(0,0,0,0.6)] transition-colors',
                              owned.favorite ? 'text-[#ffcc4d]' : 'text-white/50 hover:text-white',
                            )}
                            aria-label={owned.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                            title={owned.favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                          >
                            <Star className={cx('h-3 w-3 transition-transform', owned.favorite && 'scale-110 fill-[#ffcc4d]')} />
                          </motion.button>
                        </div>
                      );
                    })
                  : (shown as Array<{ card: (typeof CATALOG)[number]; entry?: { count: number; favorite: boolean } }>).map(({ card, entry }) =>
                      entry ? (
                        <Link key={card.id} to={`/card/${card.id}`} className="defer-card focus-ring relative block">
                          <CardVisual
                            card={card}
                            price={priceOf(card, ctx)}
                            favorite={entry.favorite}
                            quantity={entry.count}
                            variant={bestVariants.get(card.id)}
                          />
                        </Link>
                      ) : (
                        <Link
                          key={card.id}
                          to={`/card/${card.id}`}
                          className="focus-ring group relative block aspect-[3/4.15] overflow-hidden rounded-[11px] border border-dashed border-white/[0.09] bg-white/[0.015]"
                          title={`${card.name} — carte manquante`}
                        >
                          <div className="absolute inset-0 carbon opacity-40" />
                          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-2 text-center">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 text-white/20">
                              ?
                            </span>
                            <p className="line-clamp-2-safe font-mono text-[8.5px] uppercase tracking-wider text-white/25">{card.name}</p>
                            <span className="font-mono text-[7.5px] uppercase tracking-wider" style={{ color: `${RARITIES[card.rarity].color}66` }}>
                              {RARITIES[card.rarity].label}
                            </span>
                          </div>
                        </Link>
                      ),
                    )}
              </motion.div>

              {filteredTotal > visible && (
                <div className="mt-5 flex justify-center">
                  <Button variant="secondary" onClick={() => setVisible((v) => v + 90)}>
                    Afficher plus ({formatNumber(filteredTotal - visible)} restantes)
                  </Button>
                </div>
              )}
            </>
          )}
        </div>

        <div className="space-y-4">
          <Panel title="Progression" subtitle="Catalogue complet">
            <div className="flex items-end justify-between">
              <span className="num text-[26px] text-white">{(stats.pct * 100).toFixed(1)} %</span>
              <span className="font-mono text-[10px] text-[#6f7887]">{formatNumber(stats.unique)} / {formatNumber(stats.total)}</span>
            </div>
            <ProgressBar value={stats.pct} className="mt-2" />
            <div className="mt-4 space-y-2.5">
              {stats.byCategory.map((row) => (
                <div key={row.category}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="text-[#8b93a1]">{row.category}</span>
                    <span className="num text-white/70">{row.owned}/{row.total}</span>
                  </div>
                  <ProgressBar value={row.pct} tone="silver" />
                </div>
              ))}
            </div>
          </Panel>

          <Panel title="Objectifs" subtitle="Collection à compléter">
            <div className="space-y-3">
              {goals.map((goal) => {
                const pct = goal.current / Math.max(1, goal.total);
                return (
                  <Link key={goal.id} to={goal.to} className="focus-ring block rounded-lg border border-white/[0.05] bg-white/[0.02] p-2.5 transition hover:border-white/15">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[11.5px] font-medium text-white">{goal.title}</p>
                      <span className="num shrink-0 text-[10px]" style={{ color: goal.accent }}>
                        {goal.current}/{goal.total}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2-safe text-[10.5px] leading-snug text-[#6f7887]">{goal.description}</p>
                    <ProgressBar value={pct} className="mt-2" />
                  </Link>
                );
              })}
            </div>
          </Panel>

          <Panel title="Répartition par rareté">
            <div className="space-y-2">
              {stats.byRarity.map((row) => (
                <div key={row.rarity} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: row.color }} />
                  <span className="w-20 font-mono text-[9px] uppercase tracking-wider" style={{ color: row.color }}>
                    {RARITIES[row.rarity].label}
                  </span>
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div className="h-full rounded-full" style={{ width: `${row.pct * 100}%`, background: row.color }} />
                  </div>
                  <span className="num w-12 text-right text-[9.5px] text-white/60">{row.owned}/{row.total}</span>
                </div>
              ))}
            </div>
            <p className="mt-3 flex items-start gap-2 text-[10px] leading-relaxed text-[#5f6774]">
              <Target className="mt-0.5 h-3 w-3 shrink-0" />
              Les objectifs se mettent à jour automatiquement à chaque carte obtenue.
            </p>
          </Panel>
        </div>
      </div>

      <SellDuplicatesModal open={sellDuplicatesOpen} onClose={() => setSellDuplicatesOpen(false)} />
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
  format,
}: {
  label: string;
  value: number;
  accent: string;
  format: (value: number) => string;
}) {
  return (
    <div className="glass rounded-lg p-3">
      <p className="flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#78808e]">
        <span className="h-1 w-1 rounded-full" style={{ background: accent }} />
        {label}
      </p>
      <p className="num mt-1.5 truncate text-[15px] text-white">
        <AnimatedNumber value={value} format={format} />
      </p>
    </div>
  );
}
