import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, Filter, Layers } from 'lucide-react';
import { CATALOG } from '../data/catalog';
import { RARITIES, RARITY_ORDER, byRarityDesc } from '../data/rarities';
import type { RarityKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { AnimatedNumber, DUR, EASE, SPRING, useStill } from '../components/motion';
import { Button, Panel, btnClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { bestOwnedVariants } from '../services/collection';
import { formatNumber } from '../utils/format';

/** Highest rarity first, then highest intrinsic value, then alphabetical. */
const CATALOG_BY_RARITY = [...CATALOG].sort((a, b) => {
  const byRarity = byRarityDesc(a, b);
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
  const { state } = useGame();
  const [rarity, setRarity] = useState<RarityKey | 'all'>('all');
  const [variantsOnly, setVariantsOnly] = useState(false);
  const [visible, setVisible] = useState(60);
  const still = useStill();
  // One tile per card: when the player owns several finishes, the rarest one
  // is the one printed on the tile.
  const bestVariants = useMemo(() => bestOwnedVariants(state.collection), [state.collection]);

  useEffect(() => {
    setVisible(60);
  }, [rarity, variantsOnly]);

  const cards = useMemo(() => {
    const pool = rarity === 'all' ? CATALOG_BY_RARITY : CATALOG_BY_RARITY.filter((card) => card.rarity === rarity);
    return variantsOnly ? pool.filter((card) => bestVariants.has(card.id)) : pool;
  }, [rarity, variantsOnly, bestVariants]);
  const shown = cards.slice(0, visible);
  const remaining = cards.length - shown.length;

  return (
    <div>
      <PageHeader
        eyebrow="Catalogue complet"
        title="Toutes les cartes"
        description={`Les ${formatNumber(CATALOG.length)} cartes disponibles dans F1 LEGENDS, de la rareté la plus haute à la plus commune.${
          bestVariants.size > 0 ? ' La finition que vous possédez apparaît sur la carte.' : ''
        }`}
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
            <motion.button
              type="button"
              onClick={() => setRarity('all')}
              aria-pressed={rarity === 'all'}
              whileTap={{ scale: 0.94 }}
              transition={SPRING.snap}
              className={cx(
                'focus-ring rounded-md border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider transition',
                rarity === 'all'
                  ? 'border-white/30 bg-white/10 text-white'
                  : 'border-white/10 text-[#8b93a1] hover:text-white',
              )}
            >
              Toutes <span className="opacity-50">{formatNumber(CATALOG.length)}</span>
            </motion.button>
            {DESCENDING_RARITIES.map((key) => {
              const active = rarity === key;
              return (
                <motion.button
                  key={key}
                  type="button"
                  onClick={() => setRarity(key)}
                  aria-pressed={active}
                  whileTap={{ scale: 0.94 }}
                  transition={SPRING.snap}
                  className={cx(
                    'focus-ring inline-flex min-h-[30px] items-center rounded-md border px-2 py-1.5 font-mono text-[8.5px] uppercase tracking-wider transition',
                    active ? 'text-white' : 'text-[#8b93a1] hover:text-white',
                  )}
                  style={{
                    borderColor: active ? RARITIES[key].color : 'rgba(255,255,255,0.1)',
                    background: active ? `${RARITIES[key].color}22` : 'transparent',
                    boxShadow: active ? `0 0 18px -8px ${RARITIES[key].color}` : undefined,
                  }}
                >
                  {RARITIES[key].label} <span className="opacity-50">{formatNumber(RARITY_COUNTS.get(key) ?? 0)}</span>
                </motion.button>
              );
            })}
            <span className="mx-1 h-4 w-px bg-white/10" />
            <motion.button
              type="button"
              onClick={() => setVariantsOnly((value) => !value)}
              aria-pressed={variantsOnly}
              disabled={bestVariants.size === 0}
              whileTap={{ scale: 0.94 }}
              transition={SPRING.snap}
              className={cx(
                'focus-ring inline-flex min-h-[30px] items-center gap-1 rounded-md border px-2 py-1.5 font-mono text-[8.5px] uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-40',
                variantsOnly
                  ? 'border-[#ffcc4d]/60 bg-[#ffcc4d]/10 text-[#ffdc8a]'
                  : 'border-white/10 text-[#8b93a1] hover:text-white',
              )}
              title="Afficher seulement les cartes dont vous possédez une variante"
            >
              Variantes <span className="opacity-60">{formatNumber(bestVariants.size)}</span>
            </motion.button>
          </div>
          <span className="flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#5f6774]">
            <ArrowDown className="h-3 w-3" /> Rareté descendante
          </span>
        </div>
      </Panel>

      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#6f7887]">
          {variantsOnly ? 'Variantes possédées' : rarity === 'all' ? 'Toutes les raretés' : RARITIES[rarity].label} ·{' '}
          <AnimatedNumber value={cards.length} className="num text-white/80" duration={420} /> cartes
        </p>
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#565e6b]">Iconique → Commune</p>
      </div>

      {/* The set changes as one object: the old grid leaves, the new one settles
          in with a short cascade. Only the first rows stagger, so a 60-card
          page still answers instantly. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={rarity}
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6"
          initial={still ? { opacity: 0 } : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={still ? { opacity: 0 } : { opacity: 0, scale: 0.992, transition: { duration: DUR.fast, ease: EASE.in } }}
          transition={{ duration: still ? 0.15 : DUR.base, ease: EASE.out }}
        >
          {shown.map((card, index) => (
            <motion.div
              key={card.id}
              className="defer-card"
              initial={still ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.965, rotateX: -5 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
              transition={{
                duration: still ? 0.15 : DUR.base,
                ease: EASE.out,
                delay: still ? 0 : Math.min(index, 18) * 0.018,
              }}
              style={{ transformPerspective: 900 }}
            >
              <Link key={card.id} to={`/card/${card.id}`} className="focus-ring block">
                <CardVisual card={card} variant={bestVariants.get(card.id)} />
              </Link>
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>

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
