import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowUpRight, BarChart3, Flame, Search, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { CATALOG, cardSearchText, categoryLabel } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { RarityKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { EmptyState, Panel, inputClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { marketOverview } from '../services/economy';
import { formatCredits, formatNumber, formatPct } from '../utils/format';

export default function StatsPage() {
  const { state } = useGame();
  const overview = useMemo(() => marketOverview(state), [state]);
  const [query, setQuery] = useState('');

  const suggestions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return [];
    return CATALOG.filter((c) => cardSearchText(c).includes(term)).slice(0, 6);
  }, [query]);

  const totalMarketValue = useMemo(
    () => overview.topValue.reduce((sum, row) => sum + row.price, 0),
    [overview.topValue],
  );

  return (
    <div>
      <PageHeader
        eyebrow="Statistiques"
        title="Statistiques du marché"
        description="Tendances, volumes et classements calculés uniquement à partir des transactions réellement enregistrées dans ce navigateur."
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Analyser une carte…"
              className={cx(inputClass, 'pl-9')}
              aria-label="Rechercher une carte pour ses statistiques"
            />
            {suggestions.length > 0 && (
              <div className="absolute inset-x-0 top-11 z-30 overflow-hidden rounded-lg border border-white/10 bg-[#0b0d12] shadow-2xl">
                {suggestions.map((card) => (
                  <Link
                    key={card.id}
                    to={`/card/${card.id}`}
                    onClick={() => setQuery('')}
                    className="flex items-center justify-between gap-2 px-3 py-2 text-[11.5px] text-[#c3c9d6] transition hover:bg-white/[0.06] hover:text-white"
                  >
                    <span className="truncate">{card.name}</span>
                    <span className="shrink-0 font-mono text-[9px]" style={{ color: RARITIES[card.rarity].color }}>
                      {RARITIES[card.rarity].label}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        }
      />

      <div className="stagger-in mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Kpi icon={<Activity className="h-4 w-4" />} label="Transactions 24 h" value={formatNumber(overview.trades24h)} />
        <Kpi icon={<Wallet className="h-4 w-4" />} label="Crédits échangés 24 h" value={formatCredits(overview.credits24h, true)} />
        <Kpi
          icon={overview.indexChangePct !== null && overview.indexChangePct < 0 ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
          label="Indice 24 h"
          value={overview.indexChangePct === null ? '—' : formatPct(overview.indexChangePct)}
          tone={overview.indexChangePct === null ? 'neutral' : overview.indexChangePct >= 0 ? 'up' : 'down'}
        />
        <Kpi icon={<BarChart3 className="h-4 w-4" />} label="Top 8 valeur cumulée" value={formatCredits(totalMarketValue, true)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Cartes les plus chères" subtitle="Valorisation du marché actuel" padded={false} action={<Link to="/market" className="font-mono text-[9.5px] uppercase tracking-wider text-[#8b93a1] hover:text-white">Marché →</Link>}>
          <div className="stagger-in divide-y divide-white/[0.05]">
            {overview.topValue.map((row, index) => (
              <Row
                key={row.cardId}
                index={index + 1}
                name={row.name}
                rarity={row.rarity}
                value={formatCredits(row.price)}
                meta={categoryLabel(row.category)}
                to={`/card/${row.cardId}`}
              />
            ))}
          </div>
        </Panel>

        <Panel title="Cartes les plus recherchées" subtitle="Transactions + tension d'offre" padded={false}>
          {overview.mostSought.length === 0 ? (
            <EmptyState icon={<Flame className="h-6 w-6" />} title="Pas encore assez de données" description="Les cartes les plus demandées apparaissent après quelques transactions sur le marché local." />
          ) : (
            <div className="stagger-in divide-y divide-white/[0.05]">
              {overview.mostSought.map((row, index) => (
                <Row
                  key={row.cardId}
                  index={index + 1}
                  name={row.name}
                  rarity={row.rarity}
                  value={formatCredits(row.price)}
                  meta={`demande ${row.demand}`}
                  to={`/card/${row.cardId}`}
                />
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Plus fortes hausses" subtitle="Variation sur 7 jours" padded={false}>
          {overview.gainers.length === 0 ? (
            <EmptyState
              icon={<TrendingUp className="h-6 w-6" />}
              title="Aucune hausse mesurable"
              description="Une variation nécessite au moins deux transactions sur la même carte. Aucun historique n'est simulé."
            />
          ) : (
            <div className="stagger-in divide-y divide-white/[0.05]">
              {overview.gainers.map((row, index) => (
                <Row
                  key={row.cardId}
                  index={index + 1}
                  name={row.name}
                  rarity={row.rarity}
                  value={formatCredits(row.price)}
                  meta={`${row.volume} transactions`}
                  trend={row.changePct}
                  to={`/card/${row.cardId}`}
                />
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Plus fortes baisses" subtitle="Variation sur 7 jours" padded={false}>
          {overview.losers.length === 0 ? (
            <EmptyState
              icon={<TrendingDown className="h-6 w-6" />}
              title="Aucune baisse mesurable"
              description="Les baisses s'affichent dès que deux transactions encadrent une correction de prix."
            />
          ) : (
            <div className="stagger-in divide-y divide-white/[0.05]">
              {overview.losers.map((row, index) => (
                <Row
                  key={row.cardId}
                  index={index + 1}
                  name={row.name}
                  rarity={row.rarity}
                  value={formatCredits(row.price)}
                  meta={`${row.volume} transactions`}
                  trend={row.changePct}
                  to={`/card/${row.cardId}`}
                />
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Cartes les plus échangées" subtitle="Volume sur 30 jours" padded={false}>
          {overview.mostTraded.length === 0 ? (
            <EmptyState icon={<BarChart3 className="h-6 w-6" />} title="Aucun échange enregistré" description="Ouvrez des boosters, achetez ou vendez pour alimenter le marché local." />
          ) : (
            <div className="stagger-in divide-y divide-white/[0.05]">
              {overview.mostTraded.map((row, index) => (
                <Row
                  key={row.cardId}
                  index={index + 1}
                  name={row.name}
                  rarity={row.rarity}
                  value={formatCredits(row.price)}
                  meta={`${row.volume} échanges`}
                  to={`/card/${row.cardId}`}
                />
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Lecture des chiffres" subtitle="Transparence des données">
          <div className="space-y-3 text-[11.5px] leading-relaxed text-muted">
            <p>
              Toutes les valeurs affichées proviennent des transactions enregistrées localement : vos achats, vos ventes,
              vos enchères, vos échanges et les opérations des collectionneurs simulés.
            </p>
            <p>
              Une carte jamais échangée n'a pas d'historique : elle est valorisée par son prix intrinsèque (rareté et
              prestige), jamais par une courbe inventée.
            </p>
            <div className="rounded-lg border border-white/[0.06] bg-black/25 p-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6f7887]">Couverture</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <p className="num text-[13px] text-white">{formatNumber(state.marketTrades.length)}</p>
                  <p className="text-[10px]">transactions totales</p>
                </div>
                <div>
                  <p className="num text-[13px] text-white">{formatNumber(CATALOG.length)}</p>
                  <p className="text-[10px]">cartes au catalogue</p>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-[#5f6774]">
              Les collectionneurs sont simulés par le moteur local du jeu ; aucun serveur ni compte n'est requis.
            </p>
          </div>
        </Panel>
      </div>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  tone = 'neutral',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone?: 'neutral' | 'up' | 'down';
}) {
  return (
    <div className="glass rounded-lg p-3">
      <div className="flex items-center gap-1.5 text-[#6f7887]">
        {icon}
        <span className="font-mono text-[8px] uppercase tracking-[0.14em]">{label}</span>
      </div>
      <p className={cx('num mt-1.5 text-[15px]', tone === 'up' ? 'text-[#86e79e]' : tone === 'down' ? 'text-[#ff8b82]' : 'text-white')}>
        {value}
      </p>
    </div>
  );
}

function Row({
  index,
  name,
  rarity,
  value,
  meta,
  trend,
  to,
}: {
  index: number;
  name: string;
  rarity: RarityKey;
  value: string;
  meta?: string;
  trend?: number;
  to: string;
}) {
  return (
    <Link to={to} className="focus-ring group flex items-center gap-3 px-4 py-2.5 transition hover:bg-white/[0.03] active:bg-white/[0.05]">
      <span className="num w-5 shrink-0 text-[10.5px] text-[#5f6774]">{String(index).padStart(2, '0')}</span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[12px] text-white">{name}</p>
        <p className="font-mono text-[8.5px] uppercase tracking-wider" style={{ color: RARITIES[rarity].color }}>
          {RARITIES[rarity].label}
          {meta && <span className="ml-2 text-[#5f6774]">{meta}</span>}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="num text-[11.5px] text-white">{value}</p>
        {trend !== undefined && (
          <p className={cx('num text-[10px]', trend >= 0 ? 'text-[#86e79e]' : 'text-[#ff8b82]')}>{formatPct(trend)}</p>
        )}
      </div>
      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#3f4652] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-white" />
    </Link>
  );
}
