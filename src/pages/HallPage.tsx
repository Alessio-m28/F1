import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, Layers, Sparkles, Trophy } from 'lucide-react';
import { CATALOG, CHAMPIONSHIP_YEARS } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { CategoryKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { Badge, EmptyState, Panel, Segmented, btnClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { uniqueOwned } from '../services/collection';
import { buildMarketContext, priceOf } from '../services/economy';
import { formatCredits, formatNumber } from '../utils/format';

type Filter = 'all' | CategoryKey | 'champion';

export default function HallPage() {
  const { state } = useGame();
  const [filter, setFilter] = useState<Filter>('all');
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const owned = useMemo(() => uniqueOwned(state), [state]);

  const hallDrivers = useMemo(
    () =>
      CATALOG.filter((c) => c.category === 'driver' && (c.edition === 'hall-of-fame' || c.edition === 'world-champion'))
        .sort((a, b) => b.baseValue - a.baseValue)
        .slice(0, 12),
    [],
  );

  const championshipCards = useMemo(
    () =>
      CATALOG.filter((c) => c.category === 'driver' && c.edition === 'world-champion' && c.year !== undefined)
        .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
        .slice(0, 16),
    [],
  );

  const machines = useMemo(
    () =>
      CATALOG.filter((c) => c.category === 'livery' && RARITIES[c.rarity].order >= 4)
        .sort((a, b) => b.baseValue - a.baseValue)
        .slice(0, 10),
    [],
  );

  const temples = useMemo(
    () =>
      CATALOG.filter((c) => c.category === 'circuit' && RARITIES[c.rarity].order >= 3)
        .sort((a, b) => b.baseValue - a.baseValue)
        .slice(0, 10),
    [],
  );

  const heroPool = useMemo(
    () => CATALOG.filter((c) => c.rarity === 'iconic').sort((a, b) => b.baseValue - a.baseValue),
    [],
  );
  const hero = heroPool[0];

  const sections = [
    { key: 'driver' as Filter, title: 'Légendes du volant', subtitle: 'Panthéon & champions du monde', cards: hallDrivers },
    { key: 'livery' as Filter, title: 'Machines de légende', subtitle: 'Livrées qui ont marqué les circuits', cards: machines },
    { key: 'circuit' as Filter, title: 'Temples de la vitesse', subtitle: 'Circuits historiques et modernes', cards: temples },
    { key: 'champion' as Filter, title: 'Galerie des titres', subtitle: 'Une carte par couronne mondiale', cards: championshipCards },
  ];

  const visibleSections = sections.filter((section) => filter === 'all' || filter === section.key);

  const totalIconic = heroPool.length;
  const ownedIconic = heroPool.filter((c) => owned.has(c.id)).length;

  return (
    <div>
      <PageHeader
        eyebrow="Panthéon"
        title="Le panthéon de la F1"
        description="Les cartes les plus prestigieuses du catalogue : champions, machines mythiques et circuits sacrés."
        actions={
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'Tout' },
              { value: 'driver', label: 'Pilotes' },
              { value: 'livery', label: 'Livrées' },
              { value: 'circuit', label: 'Circuits' },
              { value: 'champion', label: 'Titres' },
            ]}
          />
        }
      />

      {hero && (
        <section className="glass relative mb-5 overflow-hidden rounded-xl">
          <div className="pointer-events-none absolute inset-0 opacity-40" style={{ background: `radial-gradient(700px 400px at 15% 0%, ${RARITIES[hero.rarity].color}33, transparent 65%)` }} />
          <div className="relative grid gap-5 p-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center">
            <Link to={`/card/${hero.id}`} className="focus-ring mx-auto w-full max-w-[220px]">
              <CardVisual card={hero} size="md" tilt price={priceOf(hero, ctx)} />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="gold"><Crown className="h-2.5 w-2.5" /> Pièce maîtresse</Badge>
                <Badge tone="neutral">{RARITIES[hero.rarity].label.toUpperCase()}</Badge>
                <Badge tone="neutral">{owned.has(hero.id) ? 'Dans votre collection' : 'À collectionner'}</Badge>
              </div>
              <h2 className="display mt-3 text-[28px] uppercase leading-none text-white sm:text-[36px]">{hero.name}</h2>
              <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted">{hero.flavor}</p>
              <div className="mt-4 grid max-w-lg grid-cols-3 gap-2">
                {Object.entries(hero.meta).slice(0, 3).map(([label, value]) => (
                  <div key={label} className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2">
                    <p className="font-mono text-[8px] uppercase tracking-wider text-[#6f7887]">{label}</p>
                    <p className="num mt-0.5 truncate text-[12px] text-white">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="num text-[16px] text-white">{formatCredits(priceOf(hero, ctx))}</span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[#6f7887]">valeur de marché</span>
                <Link to={`/card/${hero.id}`} className={cx(btnClass('secondary', 'sm'), 'ml-auto')}>
                  Voir la fiche
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      <div className="mb-4 grid grid-cols-3 gap-2.5">
        <Stat label="Galerie iconique" value={`${ownedIconic} / ${totalIconic}`} icon={<Sparkles className="h-3.5 w-3.5" />} />
        <Stat label="Cartes du panthéon" value={formatNumber(hallDrivers.length + machines.length + temples.length + championshipCards.length)} icon={<Trophy className="h-3.5 w-3.5" />} />
        <Stat label="Champions couronnés" value={formatNumber(new Set(CHAMPIONSHIP_YEARS.map((c) => c.driverId)).size)} icon={<Crown className="h-3.5 w-3.5" />} />
      </div>

      {visibleSections.map((section) => (
        <Panel
          key={section.key}
          className="mb-4"
          title={section.title}
          subtitle={section.subtitle}
          action={
            <span className="font-mono text-[9px] uppercase tracking-wider text-[#5f6774]">
              {section.cards.length} cartes
            </span>
          }
        >
          {section.cards.length === 0 ? (
            <EmptyState icon={<Layers className="h-6 w-6" />} title="Aucune carte" description="Cette sélection est vide pour le moment." />
          ) : (
            <div className="stagger-in grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
              {section.cards.map((card) => {
                const entry = owned.get(card.id);
                return (
                  <Link key={card.id} to={`/card/${card.id}`} className="focus-ring group">
                    <CardVisual
                      card={card}
                      price={priceOf(card, ctx)}
                      favorite={entry?.favorite}
                      quantity={entry?.count}
                      ribbon={!entry ? 'MANQUANTE' : undefined}
                      dimmed={!entry}
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </Panel>
      ))}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="glass rounded-lg p-3">
      <div className="flex items-center gap-1.5 text-[#6f7887]">
        {icon}
        <span className="font-mono text-[8.5px] uppercase tracking-[0.1em]">{label}</span>
      </div>
      <p className="num mt-1.5 text-[15px] text-white">{value}</p>
    </div>
  );
}
