import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Layers, Sparkles, Trophy } from 'lucide-react';
import { CATALOG, CHAMPIONSHIP_YEARS } from '../data/catalog';
import { RARITIES } from '../data/rarities';
import type { CategoryKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { DUR, EASE, SPRING, useStill } from '../components/motion';
import { Badge, EmptyState, Panel, Segmented, btnClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { uniqueOwned } from '../services/collection';
import { buildMarketContext, priceOf } from '../services/economy';
import { formatCredits, formatNumber } from '../utils/format';

type Filter = 'all' | CategoryKey | 'champion';

export default function HallPage() {
  const { state } = useGame();
  const [filter, setFilter] = useState<Filter>('all');
  const still = useStill();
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

  const patrons = useMemo(
    () => CATALOG.filter((c) => c.category === 'principal').sort((a, b) => b.baseValue - a.baseValue),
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
    { key: 'principal' as Filter, title: 'Les patrons', subtitle: 'Ceux qui ont bâti les écuries', cards: patrons },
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
              { value: 'principal', label: 'Patrons' },
              { value: 'livery', label: 'Livrées' },
              { value: 'circuit', label: 'Circuits' },
              { value: 'champion', label: 'Titres' },
            ]}
          />
        }
      />

      {hero && (
        <motion.section
          /* The masterpiece is presented, not listed: the frame opens first,
             then the card rotates into the light, then the text catches up. */
          className="glass relative mb-5 overflow-hidden rounded-xl"
          initial={still ? { opacity: 0 } : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: DUR.slow, ease: EASE.out }}
        >
          <motion.div
            className="pointer-events-none absolute inset-0"
            style={{ background: `radial-gradient(700px 400px at 15% 0%, ${RARITIES[hero.rarity].color}33, transparent 65%)` }}
            initial={still ? { opacity: 0.4 } : { opacity: 0, scale: 0.9 }}
            animate={{ opacity: 0.4, scale: 1 }}
            transition={{ duration: DUR.cinematic, ease: EASE.out, delay: 0.1 }}
            aria-hidden
          />
          <div className="relative grid gap-5 p-5 sm:grid-cols-[220px_minmax(0,1fr)] sm:items-center">
            <motion.div
              initial={still ? { opacity: 0 } : { opacity: 0, y: 40, rotateY: -18, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, rotateY: 0, scale: 1 }}
              transition={still ? { duration: 0.2 } : { ...SPRING.heavy, delay: 0.08 }}
              style={{ transformPerspective: 1200 }}
            >
              <Link to={`/card/${hero.id}`} className="focus-ring mx-auto block w-full max-w-[220px]">
                <CardVisual card={hero} size="md" tilt price={priceOf(hero, ctx)} />
              </Link>
            </motion.div>
            <motion.div
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.18 } } }}
            >
              <motion.div
                className="flex flex-wrap items-center gap-2"
                variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } } }}
              >
                <Badge tone="gold"><Crown className="h-2.5 w-2.5" /> Pièce maîtresse</Badge>
                <Badge tone="neutral">{RARITIES[hero.rarity].label.toUpperCase()}</Badge>
                <Badge tone="neutral">{owned.has(hero.id) ? 'Dans votre collection' : 'À collectionner'}</Badge>
              </motion.div>
              <motion.h2
                className="display mt-3 text-[28px] uppercase leading-none text-white sm:text-[36px]"
                variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE.out } } }}
              >
                {hero.name}
              </motion.h2>
              <motion.p
                className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted"
                variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE.out } } }}
              >
                {hero.flavor}
              </motion.p>
              <motion.div
                className="mt-4 grid max-w-lg grid-cols-3 gap-2"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
              >
                {Object.entries(hero.meta).slice(0, 3).map(([label, value]) => (
                  <motion.div
                    key={label}
                    className="rounded-lg border border-white/[0.07] bg-black/25 px-2.5 py-2"
                    variants={{
                      hidden: { opacity: 0, y: 8 },
                      show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } },
                    }}
                  >
                    <p className="font-mono text-[8px] uppercase tracking-wider text-[#6f7887]">{label}</p>
                    <p className="num mt-0.5 truncate text-[12px] text-white">{value}</p>
                  </motion.div>
                ))}
              </motion.div>
              <motion.div
                className="mt-4 flex flex-wrap items-center gap-2"
                variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } } }}
              >
                <span className="num text-[16px] text-white">{formatCredits(priceOf(hero, ctx))}</span>
                <span className="font-mono text-[9px] uppercase tracking-wider text-[#6f7887]">valeur de marché</span>
                <Link to={`/card/${hero.id}`} className={cx(btnClass('secondary', 'sm'), 'ml-auto')}>
                  Voir la fiche
                </Link>
              </motion.div>
            </motion.div>
          </div>
        </motion.section>
      )}

      <motion.div
        className="mb-4 grid grid-cols-3 gap-2.5"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } } }}
      >
        {[
          { label: 'Galerie iconique', value: `${ownedIconic} / ${totalIconic}`, icon: <Sparkles className="h-3.5 w-3.5" /> },
          { label: 'Cartes du panthéon', value: formatNumber(hallDrivers.length + machines.length + temples.length + championshipCards.length), icon: <Trophy className="h-3.5 w-3.5" /> },
          { label: 'Champions couronnés', value: formatNumber(new Set(CHAMPIONSHIP_YEARS.map((c) => c.driverId)).size), icon: <Crown className="h-3.5 w-3.5" /> },
        ].map((stat) => (
          <motion.div
            key={stat.label}
            variants={{
              hidden: still ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 },
              show: { opacity: 1, y: 0, scale: 1, transition: { duration: DUR.base, ease: EASE.out } },
            }}
          >
            <Stat label={stat.label} value={stat.value} icon={stat.icon} />
          </motion.div>
        ))}
      </motion.div>

      <AnimatePresence mode="popLayout" initial={false}>
        {visibleSections.map((section) => (
          <motion.div
            key={section.key}
            layout="position"
            initial={still ? { opacity: 0 } : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={still ? { opacity: 0 } : { opacity: 0, scale: 0.99, transition: { duration: DUR.fast, ease: EASE.in } }}
            transition={{ duration: DUR.slow, ease: EASE.out }}
            style={{ marginBottom: '1rem' }}
          >
            <Panel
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
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                  {section.cards.map((card, index) => {
                    const entry = owned.get(card.id);
                    return (
                      <motion.div
                        key={card.id}
                        initial={still ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true, amount: 0.1 }}
                        transition={{ duration: DUR.base, ease: EASE.out, delay: still ? 0 : Math.min(index, 12) * 0.022 }}
                      >
                        <Link to={`/card/${card.id}`} className="focus-ring group block">
                          <CardVisual
                            card={card}
                            price={priceOf(card, ctx)}
                            favorite={entry?.favorite}
                            quantity={entry?.count}
                            ribbon={!entry ? 'MANQUANTE' : undefined}
                            dimmed={!entry && section.key !== 'principal'}
                          />
                        </Link>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="glass relative overflow-hidden rounded-lg p-3">
      <span className="pointer-light pointer-events-none absolute inset-0" aria-hidden />
      <div className="flex items-center gap-1.5 text-[#6f7887]">
        {icon}
        <span className="font-mono text-[8.5px] uppercase tracking-[0.1em]">{label}</span>
      </div>
      <p className="num mt-1.5 text-[15px] text-white">{value}</p>
    </div>
  );
}
