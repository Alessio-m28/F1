import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, Filter, Layers } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import { RARITIES, RARITY_ORDER } from '../data/rarities';
import type { RarityKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { Button, Panel, btnClass, cx } from '../components/ui';
import { formatNumber } from '../utils/format';

/** Highest rarity first, then highest intrinsic value, then alphabetical. */
const CATALOG_BY_RARITY = [...CATALOG].sort((a, b) => {
  const byRarity = RARITIES[b.rarity].order - RARITIES[a.rarity].order;
  if (byRarity !== 0) return byRarity;
  const byValue = b.baseValue - a.baseValue;
  if (byValue !== 0) return byValue;
  return a.name.localeCompare(b.name, 'fr');
});

const RARITY_COUNTS = new Map<RarityKey, number>();
for (const card of CATALOG) {
  RARITY_COUNTS.set(card.rarity, (RARITY_COUNTS.get(card.rarity) ?? 0) + 1);
}

const DESCENDING_RARITIES = [...RARITY_ORDER].reverse();

export default function CatalogPage() {
  const [rarity, setRarity] = useState<RarityKey | 'all'>('all');
  const [visible, setVisible] = useState(60);

  useEffect(() => {
    setVisible(60);
  }, [rarity]);

  const cards = useMemo(
    () => (rarity === 'all' ? CATALOG_BY_RARITY : CATALOG_BY_RARITY.filter((card) => card.rarity === rarity)),
    [rarity],
  );
  const shown = cards.slice(0, visible);
  const remaining = cards.length - shown.length;

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue complet"
        title="Toutes les cartes"
        description={`Les ${formatNumber(CATALOG.length)} cartes disponibles dans F1 LEGENDS, de la rareté la plus haute à la plus commune.`}
        actions={
          <Link to="/collection" className={btnClass('secondary', 'sm')}>
            <Layers className="h-3.5 w-3.5" /> Ma collection
          </Link>
        }
      />

      <Panel padded={false} className="mb-3">
        <div className="flex flex-col gap-3 p-3.5 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#5f6774]">
              <Filter className="h-3 w-3" /> Rareté
            </span>
            <button
              type="button"
              onClick={() => setRarity('all')}
              aria-pressed={rarity === 'all'}
              className={cx(
                'focus-ring rounded-md border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider transition',
                rarity === 'all'
                  ? 'border-white/30 bg-white/10 text-white'
                  : 'border-white/10 text-[#8b93a1] hover:text-white',
              )}
            >
              Toutes <span className="opacity-50">{formatNumber(CATALOG.length)}</span>
            </button>
            {DESCENDING_RARITIES.map((key) => {
              const active = rarity === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setRarity(key)}
                  aria-pressed={active}
                  className={cx(
                    'focus-ring rounded-md border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider transition',
                    active ? 'text-white' : 'text-[#8b93a1] hover:text-white',
                  )}
                  style={{
                    borderColor: active ? RARITIES[key].color : 'rgba(255,255,255,0.1)',
                    background: active ? `${RARITIES[key].color}22` : 'transparent',
                  }}
                >
                  {RARITIES[key].label} <span className="opacity-50">{formatNumber(RARITY_COUNTS.get(key) ?? 0)}</span>
                </button>
              );
            })}
          </div>
          <span className="flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#5f6774]">
            <ArrowDown className="h-3 w-3" /> Rareté descendante
          </span>
        </div>
      </Panel>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#6f7887]">
          {rarity === 'all' ? 'Toutes les raretés' : RARITIES[rarity].label} ·{' '}
          <span className="num text-white/80">{formatNumber(cards.length)}</span> cartes
        </p>
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#565e6b]">Iconique → Commune</p>
      </div>

      <div className="stagger-in grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
        {shown.map((card) => (
          <Link key={card.id} to={`/card/${card.id}`} className="defer-card focus-ring block">
            <CardVisual card={card} />
          </Link>
        ))}
      </div>

      {remaining > 0 && (
        <div className="mt-5 flex justify-center">
          <Button variant="secondary" onClick={() => setVisible((value) => value + 90)}>
            Afficher plus ({formatNumber(remaining)} restantes)
          </Button>
        </div>
      )}
    </div>
  );
}
