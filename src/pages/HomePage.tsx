import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  ArrowLeftRight,
  Gavel,
  Gift,
  Layers,
  LineChart,
  Package,
  Sparkles,
  Star,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { CARD_BY_ID } from '../data/catalog';
import { PACKS, type PackId } from '../data/packs';
import { RARITIES, byRarityDesc } from '../data/rarities';
import { buildMarketContext, collectionValue, marketOverview } from '../services/economy';
import { buildGoals, completion, uniqueOwned } from '../services/collection';
import { claimableAdventCount, isAdventSeason } from '../services/advent';
import { useGame } from '../hooks/useGame';
import { PageHeader } from '../components/Layout';
import { PackTimerCard } from '../components/PackTimer';
import { CardVisual } from '../components/CardVisual';
import { CreditIcon } from '../components/CreditIcon';
import { Badge, Panel, ProgressBar, btnClass, cx } from '../components/ui';
import { AnimatedNumber, StaggerGroup, StaggerItem } from '../components/motion';
import { formatCredits, formatNumber, formatPct, timeAgo } from '../utils/format';

export default function HomePage() {
  const { state } = useGame();
  const reduceMotion = useReducedMotion();
  const ring = 2 * Math.PI * 42;
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const value = useMemo(() => collectionValue(state.collection, ctx), [state, ctx]);
  const stats = useMemo(() => completion(state), [state]);
  const overview = useMemo(() => marketOverview(state), [state]);
  const goals = useMemo(() => buildGoals(state), [state]);
  const unique = useMemo(() => uniqueOwned(state), [state]);

  const rarest = useMemo(
    () =>
      Array.from(unique.values())
        .map((e) => e.card)
        .sort((a, b) => byRarityDesc(a, b) || b.baseValue - a.baseValue)
        .slice(0, 5),
    [unique],
  );

  const topGainer = overview.gainers[0];
  const topLoser = overview.losers[0];
  const bestGoal = goals[0];

  return (
    <div>
      <PageHeader
        eyebrow="Tableau de bord"
        title={`Bonjour, ${state.playerName}.`}
        description="Votre garage de collectionneur : boosters, portefeuille et activité du marché local en un coup d'œil."
        actions={
          <>
            <Link to="/packs" className={cx(btnClass('primary', 'md'), 'flex-1 whitespace-nowrap sm:flex-none')}>
              <Package className="h-4 w-4" /> Ouvrir<span className="hidden sm:inline"> un booster</span>
            </Link>
            <Link to="/market" className={cx(btnClass('secondary', 'md'), 'flex-1 whitespace-nowrap sm:flex-none')}>
              <LineChart className="h-4 w-4" /> Marché
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-4">
          <section className="glass relative overflow-hidden rounded-xl p-5 sm:p-6">
            <span
              className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-racing/[0.13] blur-3xl"
              aria-hidden
            />
            <span
              className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-racing/60 to-transparent"
              aria-hidden
            />
            <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Valeur estimée de la collection</p>
                <p className="num mt-2 text-[34px] leading-none text-white sm:text-[40px]">
                  <AnimatedNumber value={value} format={(next) => formatCredits(next)} />
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                  <span>{formatNumber(state.collection.length)} cartes</span>
                  <span className="text-white/20">·</span>
                  <span>{formatNumber(stats.unique)} cartes uniques</span>
                  <span className="text-white/20">·</span>
                  <span>{stats.duplicates} doublons</span>
                </p>
              </div>
              <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
                <div className="text-right">
                  <p className="eyebrow">Catalogue complété</p>
                  <p className="num mt-1 text-[22px] text-white">
                    <AnimatedNumber value={stats.pct * 100} format={(next) => `${next.toFixed(1)} %`} />
                  </p>
                  <p className="mt-0.5 font-mono text-[9.5px] text-[#6f7887]">
                    {formatNumber(stats.unique)} / {formatNumber(stats.total)}
                  </p>
                </div>
                <div className="relative h-[72px] w-[72px]">
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                    <motion.circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      stroke="#e10600"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={ring}
                      initial={reduceMotion ? false : { strokeDashoffset: ring }}
                      animate={{ strokeDashoffset: ring * (1 - stats.pct) }}
                      transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
                      style={{ filter: 'drop-shadow(0 0 6px rgba(225,6,0,0.45))' }}
                    />
                  </svg>
                  <Sparkles className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 text-white/70" />
                </div>
              </div>
            </div>

            <StaggerGroup className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4" delay={0.1} stagger={0.05}>
              <StaggerItem>
                <MiniStat
                  icon={<CreditIcon className="h-3.5 w-3.5" />}
                  label="Portefeuille"
                  value={state.credits}
                  format={(next) => formatCredits(next)}
                  to="/market"
                />
              </StaggerItem>
              <StaggerItem>
                <MiniStat
                  icon={<Package className="h-3.5 w-3.5" />}
                  label="Boosters"
                  value={state.packs.available}
                  format={(next) => `${Math.round(next)} / 20`}
                  to="/packs"
                />
              </StaggerItem>
              <StaggerItem>
                <MiniStat
                  icon={<Layers className="h-3.5 w-3.5" />}
                  label="Uniques"
                  value={stats.unique}
                  format={(next) => formatNumber(next)}
                  to="/collection"
                />
              </StaggerItem>
              <StaggerItem>
                <MiniStat
                  icon={<Star className="h-3.5 w-3.5" />}
                  label="Favoris"
                  value={state.collection.filter((c) => c.favorite).length}
                  format={(next) => formatNumber(next)}
                  to="/collection"
                />
              </StaggerItem>
            </StaggerGroup>
          </section>

          <Panel title="Objectif en cours" subtitle={bestGoal.title}>
              <p className="text-[12px] leading-relaxed text-muted">{bestGoal.description}</p>
              <div className="mt-4 flex items-end justify-between">
                <span className="num text-[22px] text-white">
                  {bestGoal.current}
                  <span className="text-[13px] text-[#6f7887]">/{bestGoal.total}</span>
                </span>
                <span className="font-mono text-[10px] text-[#6f7887]">
                  {Math.round((bestGoal.current / Math.max(1, bestGoal.total)) * 100)} %
                </span>
              </div>
              <ProgressBar value={bestGoal.current / Math.max(1, bestGoal.total)} className="mt-2" />
              <Link to={bestGoal.to} className={cx(btnClass('secondary', 'sm'), 'mt-4 w-full')}>
                Continuer <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <div className="mt-4 space-y-2 border-t border-white/[0.06] pt-3">
                {goals.slice(1, 4).map((goal) => (
                  <div key={goal.id} className="flex items-center justify-between text-[11px]">
                    <span className="truncate text-[#8b93a1]">{goal.title}</span>
                    <span className="num text-white/70">
                      {goal.current}/{goal.total}
                    </span>
                  </div>
                ))}
              </div>
          </Panel>

          <div className="grid gap-4 sm:grid-cols-2">
            <Panel
              title="Cartes les plus rares"
              subtitle="Votre top personnel"
              action={
                <Link to="/collection?sort=rarity" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8b93a1] hover:text-white">
                  Collection →
                </Link>
              }
              padded={false}
            >
              {rarest.length === 0 ? (
                <p className="px-4 py-8 text-center text-[12px] text-muted">Vos cartes les plus rares apparaîtront ici.</p>
              ) : (
                <div className="stagger-in grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-5 sm:p-4">
                  {rarest.map((card) => (
                    <Link key={card.id} to={`/card/${card.id}`} className="focus-ring">
                      <CardVisual card={card} size="xs" />
                    </Link>
                  ))}
                </div>
              )}
            </Panel>

            <Panel title="Tendances du marché" subtitle="Basé sur les transactions locales">
              {topGainer || topLoser ? (
                <div className="space-y-3">
                  {topGainer && (
                    <TrendRow
                      name={topGainer.name}
                      rarity={topGainer.rarity}
                      pct={topGainer.changePct}
                      price={topGainer.price}
                      up
                    />
                  )}
                  {topLoser && (
                    <TrendRow
                      name={topLoser.name}
                      rarity={topLoser.rarity}
                      pct={topLoser.changePct}
                      price={topLoser.price}
                      up={false}
                    />
                  )}
                  <Link to="/stats" className={cx(btnClass('secondary', 'sm'), 'mt-1 w-full')}>
                    Voir toutes les statistiques
                  </Link>
                </div>
              ) : (
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 text-[12px] leading-relaxed text-muted">
                  <p className="font-medium text-white/80">Données de marché insuffisantes</p>
                  <p className="mt-1">
                    Les variations de prix apparaîtront quand au moins deux transactions auront été enregistrées pour une
                    carte. Aucun historique n'est inventé.
                  </p>
                </div>
              )}
            </Panel>
          </div>
        </div>

        <div className="space-y-4">
          {isAdventSeason() && (
            <Link
              to="/advent"
              className="group block overflow-hidden rounded-xl border border-[#ffd166]/25 bg-[#100f08] p-4 transition hover:border-[#ffd166]/50"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="eyebrow flex items-center gap-1.5 text-[#ffd166]">
                    <Gift className="h-3 w-3" /> Calendrier de l’avent
                  </p>
                  <p className="mt-1 text-[13px] text-white">
                    {claimableAdventCount(state) > 0
                      ? `${claimableAdventCount(state)} cadeau${claimableAdventCount(state) > 1 ? 'x' : ''} à ouvrir`
                      : 'Tous les cadeaux sont récupérés'}
                  </p>
                  <p className="mt-1 text-[11px] text-[#8b93a1]">Une case par jour jusqu’au 24 décembre.</p>
                </div>
                <Gift className="h-8 w-8 shrink-0 text-[#ffd166] transition group-hover:scale-105" />
              </div>
            </Link>
          )}

          <PackTimerCard />

          <Panel title="Raccourcis">
            <div className="space-y-1.5">
              <Shortcut to="/market" icon={<ShoppingIcon />} label="Marché" hint={`${state.listings.length} annonces`} />
              <Shortcut to="/auctions" icon={<Gavel className="h-4 w-4" />} label="Salle des ventes" hint={`${state.auctions.filter((a) => !a.settled).length} lots`} />
              <Shortcut to="/trading" icon={<ArrowLeftRight className="h-4 w-4" />} label="Échanges" hint={`${state.trades.filter((t) => t.status === 'proposed').length} propositions`} />
              <Shortcut to="/hall" icon={<Star className="h-4 w-4" />} label="Panthéon" hint="Légendes F1" />
            </div>
          </Panel>

          <Panel title="Dernières ouvertures" subtitle="Historique de vos boosters">
            {state.openedPacks.length === 0 ? (
              <p className="text-[12px] text-muted">Aucune ouverture enregistrée.</p>
            ) : (
              <div className="space-y-2">
                {state.openedPacks.slice(0, 4).map((open) => {
                  const best = open.cardIds
                    .map((id) => CARD_BY_ID.get(id))
                    .filter((c): c is NonNullable<typeof c> => Boolean(c))
                    .sort(byRarityDesc)[0];
                  return (
                    <div key={open.id} className="flex items-center gap-2.5 rounded-lg border border-white/[0.05] bg-white/[0.02] p-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded bg-white/[0.05]">
                        <Package className="h-3.5 w-3.5 text-[#8b93a1]" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11.5px] text-white">{PACKS[open.packId as PackId]?.name ?? 'Booster'}</p>
                        <p className="font-mono text-[9px] text-[#5f6774]">{timeAgo(open.at)} · {open.cardIds.length} cartes</p>
                      </div>
                      {best && (
                        <Badge tone="neutral" className="shrink-0" >
                          <span style={{ color: RARITIES[best.rarity].color }}>{RARITIES[best.rarity].label}</span>
                        </Badge>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function MiniStat({
  icon,
  label,
  value,
  format,
  to,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  format: (value: number) => string;
  to: string;
}) {
  return (
    <Link
      to={to}
      className="pressable focus-ring group relative block overflow-hidden rounded-lg border border-white/[0.05] bg-white/[0.02] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/[0.045] hover:shadow-[0_10px_24px_-18px_rgba(0,0,0,0.9)]"
    >
      <span className="pointer-light absolute inset-0" aria-hidden />
      <div className="relative flex items-center gap-1.5 text-[#6f7887] transition group-hover:text-[#a9b1bf]">
        {icon}
        <span className="font-mono text-[8.5px] uppercase tracking-[0.12em]">{label}</span>
      </div>
      <p className="num relative mt-1 truncate text-[13px] text-white">
        <AnimatedNumber value={value} format={format} />
      </p>
    </Link>
  );
}

function TrendRow({ name, rarity, pct, price, up }: { name: string; rarity: keyof typeof RARITIES; pct: number; price: number; up: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
      <span className={cx('flex h-8 w-8 items-center justify-center rounded-md', up ? 'bg-[#47d16c]/12 text-[#68e28b]' : 'bg-[#e10600]/12 text-[#ff8b82]')}>
        {up ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-white">{name}</p>
        <p className="font-mono text-[9px]" style={{ color: RARITIES[rarity].color }}>
          {RARITIES[rarity].label}
        </p>
      </div>
      <div className="text-right">
        <p className="num text-[11.5px] text-white">{formatCredits(price)}</p>
        <p className={cx('num text-[10px]', up ? 'text-[#68e28b]' : 'text-[#ff8b82]')}>{formatPct(pct)}</p>
      </div>
    </div>
  );
}

function Shortcut({ to, icon, label, hint }: { to: string; icon: React.ReactNode; label: string; hint: string }) {
  return (
    <Link
      to={to}
      className="focus-ring group flex items-center gap-2.5 rounded-lg px-2 py-2 transition hover:bg-white/[0.05]"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-md border border-white/[0.07] bg-white/[0.03] text-[#8b93a1] group-hover:text-white">
        {icon}
      </span>
      <span className="flex-1 text-[12px] text-[#c3c9d6] group-hover:text-white">{label}</span>
      <span className="font-mono text-[9px] text-[#5f6774]">{hint}</span>
      <ArrowUpRight className="h-3 w-3 text-[#5f6774] group-hover:text-white" />
    </Link>
  );
}

function ShoppingIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 7H6" />
      <circle cx="10" cy="20" r="1.4" />
      <circle cx="18" cy="20" r="1.4" />
    </svg>
  );
}
