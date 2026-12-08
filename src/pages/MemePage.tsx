import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Laugh, Package, Search, Sparkles, Star } from 'lucide-react';
import { CATALOG, cardSearchText } from '../data/catalog';
import { memes } from '../data/memes';
import { RARITIES, RARITY_ORDER } from '../data/rarities';
import type { RarityKey } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { AnimatedNumber, DUR, EASE, SPRING, useStill } from '../components/motion';
import { Badge, EmptyState, Panel, ProgressBar, inputClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { uniqueOwned } from '../services/collection';
import { buildMarketContext, priceOf } from '../services/economy';
import { formatCredits, formatNumber } from '../utils/format';

export default function MemePage() {
  const { state } = useGame();
  const still = useStill();
  const [query, setQuery] = useState('');
  const [rarity, setRarity] = useState<RarityKey | 'all'>('all');
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const owned = useMemo(() => uniqueOwned(state), [state]);

  const memeCards = useMemo(() => CATALOG.filter((c) => c.category === 'meme'), []);
  const rows = useMemo(() => {
    const term = query.trim().toLowerCase();
    return memeCards
      .filter((c) => (rarity === 'all' ? true : c.rarity === rarity))
      .filter((c) => !term || cardSearchText(c).includes(term))
      .sort((a, b) => {
        const ownedDiff = Number(owned.has(b.id)) - Number(owned.has(a.id));
        return ownedDiff || RARITIES[b.rarity].order - RARITIES[a.rarity].order;
      });
  }, [memeCards, rarity, query, owned]);

  const ownedCount = memeCards.filter((c) => owned.has(c.id)).length;
  const hero = useMemo(
    () => memeCards.filter((c) => owned.has(c.id)).sort((a, b) => RARITIES[b.rarity].order - RARITIES[a.rarity].order)[0] ?? memeCards[0],
    [memeCards, owned],
  );
  const heroMeme = hero ? memes.find((m) => m.id === hero.refId) : undefined;

  return (
    <div>
      <PageHeader
        eyebrow="Collection Meme"
        title="La catégorie MEME"
        description={`${memeCards.length} cartes humoristiques originales, illustrées en vectoriel. Chaque blague est séparée de son contexte réel.`}
        actions={
          <Link
            to="/packs"
            className="focus-ring inline-flex h-10 items-center gap-2 rounded-lg bg-gradient-to-b from-[#47d16c] to-[#1c7a3a] px-4 text-[13px] font-medium text-white transition hover:brightness-110"
          >
            <Package className="h-4 w-4" /> Voir le booster
          </Link>
        }
      />

      <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        {hero && (
          <motion.section
            className="glass relative overflow-hidden rounded-xl"
            initial={still ? { opacity: 0 } : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.slow, ease: EASE.out }}
          >
            <motion.div
              className="pointer-events-none absolute inset-0"
              style={{ background: `radial-gradient(500px 300px at 75% 20%, ${RARITIES[hero.rarity].color}33, transparent 70%)` }}
              initial={still ? { opacity: 0.5 } : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 0.5, scale: 1 }}
              transition={{ duration: DUR.cinematic, ease: EASE.out, delay: 0.08 }}
              aria-hidden
            />
            <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
              <motion.div
                className="shrink-0 self-center"
                initial={still ? { opacity: 0 } : { opacity: 0, y: 26, rotate: -3, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, rotate: 0, scale: 1 }}
                transition={still ? { duration: 0.2 } : { ...SPRING.soft, delay: 0.06 }}
              >
                <Link to={`/card/${hero.id}`} className="focus-ring block w-[170px]">
                  <CardVisual card={hero} size="sm" tilt price={priceOf(hero, ctx)} />
                </Link>
              </motion.div>
              <motion.div
                className="min-w-0"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.055, delayChildren: 0.14 } } }}
              >
                <motion.p
                  className="eyebrow"
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } } }}
                >
                  Meme du jour
                </motion.p>
                <motion.h2
                  className="display mt-1 text-[24px] uppercase leading-none text-white"
                  variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: DUR.slow, ease: EASE.out } } }}
                >
                  {hero.name}
                </motion.h2>
                <motion.p
                  className="mt-1 font-mono text-[9.5px] uppercase tracking-wider"
                  style={{ color: RARITIES[hero.rarity].color }}
                  variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } } }}
                >
                  {RARITIES[hero.rarity].label} · {hero.subtitle}
                </motion.p>
                {heroMeme && (
                  <>
                    <motion.p
                      className="mt-3 text-[12px] leading-relaxed text-[#c3c9d6]"
                      variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } } }}
                    >
                      {heroMeme.description}
                    </motion.p>
                    {heroMeme.quote && (
                      <motion.p
                        className="mt-2 text-[12px] italic text-white/80"
                        variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } } }}
                      >
                        « {heroMeme.quote} »
                      </motion.p>
                    )}
                    <motion.p
                      className="mt-2 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-[#6f7887]"
                      variants={{ hidden: { opacity: 0, y: 8 }, show: { opacity: 1, y: 0, transition: { duration: DUR.base, ease: EASE.out } } }}
                    >
                      <Sparkles className="mt-0.5 h-3 w-3 shrink-0" /> Contexte : {heroMeme.context}
                    </motion.p>
                  </>
                )}
              </motion.div>
            </div>
          </motion.section>
        )}

        <Panel title="Progression MEME" subtitle={`${ownedCount} / ${memeCards.length} cartes`}>
          <div className="flex items-end justify-between">
            <span className="num text-[28px] text-white">
              <AnimatedNumber
                value={Math.round((ownedCount / Math.max(1, memeCards.length)) * 100)}
                format={(next) => `${Math.round(next)} %`}
                duration={520}
              />
            </span>
            <span className="font-mono text-[10px] text-[#6f7887]">{formatNumber(ownedCount)} / {formatNumber(memeCards.length)}</span>
          </div>
          <ProgressBar value={ownedCount / Math.max(1, memeCards.length)} className="mt-2" tone="gold" />
          <div className="mt-4 space-y-1.5">
            {RARITY_ORDER.slice().reverse().map((key) => {
              const pool = memeCards.filter((c) => c.rarity === key);
              const have = pool.filter((c) => owned.has(c.id)).length;
              return (
                <div key={key} className="flex items-center justify-between text-[10.5px]">
                  <span className="flex items-center gap-1.5" style={{ color: RARITIES[key].color }}>
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: RARITIES[key].color }} />
                    {RARITIES[key].label}
                  </span>
                  <span className="num text-white/60">{have}/{pool.length}</span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 border-t border-white/[0.06] pt-2.5 text-[10px] leading-relaxed text-[#5f6774]">
            Les memes sont des créations humoristiques du jeu. Les faits cités dans les fiches sont documentés séparément.
          </p>
        </Panel>
      </div>

      <div className="glass mb-4 flex flex-wrap items-center gap-2 rounded-xl p-3">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="GP2, BWOAH, stratégie Ferrari…"
            className={cx(inputClass, 'pl-9')}
            aria-label="Rechercher un meme"
          />
        </div>
        <div className="flex flex-wrap gap-1">
          <FilterChip active={rarity === 'all'} onClick={() => setRarity('all')} label="Toutes" color="#c8ced8" />
          {RARITY_ORDER.slice().reverse().map((key) => (
            <FilterChip key={key} active={rarity === key} onClick={() => setRarity(key)} label={RARITIES[key].label} color={RARITIES[key].color} />
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <Panel>
          <EmptyState icon={<Laugh className="h-6 w-6" />} title="Aucun meme trouvé" description="Essayez un autre mot-clé ou retirez le filtre de rareté." />
        </Panel>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-7">
          <AnimatePresence mode="popLayout" initial={false}>
            {rows.map((card, index) => {
              const entry = owned.get(card.id);
              return (
                <motion.div
                  key={card.id}
                  layout="position"
                  initial={still ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={still ? { opacity: 0 } : { opacity: 0, scale: 0.94, transition: { duration: DUR.fast, ease: EASE.in } }}
                  transition={{
                    duration: still ? 0.15 : DUR.base,
                    ease: EASE.out,
                    delay: still ? 0 : Math.min(index, 14) * 0.02,
                  }}
                  whileHover={still ? undefined : { y: -4, rotate: index % 2 ? 0.6 : -0.6 }}
                  className="relative"
                >
                  <Link to={`/card/${card.id}`} className="focus-ring relative block">
                    <CardVisual card={card} size="sm" price={priceOf(card, ctx)} favorite={entry?.favorite} quantity={entry?.count} dimmed={!entry} />
                    {!entry && (
                      <span className="absolute right-2 top-[30px] z-20 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[7.5px] uppercase tracking-wider text-white/50">
                        Manquante
                      </span>
                    )}
                  </Link>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}

      <Panel className="mt-4" title="Les memes iconiques" subtitle="Rareté holographique de la catégorie" padded={false}>
        <div className="grid gap-2.5 p-3 sm:grid-cols-2 lg:grid-cols-3">
          {memeCards
            .filter((c) => c.rarity === 'iconic' || c.rarity === 'mythic')
            .sort((a, b) => RARITIES[b.rarity].order - RARITIES[a.rarity].order)
            .map((card, index) => {
              const meme = memes.find((m) => m.id === card.refId);
              const entry = owned.get(card.id);
              return (
                <motion.div
                  key={card.id}
                  initial={still ? { opacity: 0 } : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: DUR.base, ease: EASE.out, delay: still ? 0 : Math.min(index, 8) * 0.04 }}
                >
                <Link to={`/card/${card.id}`} className="focus-ring menu-item flex items-center gap-2.5 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2 hover:border-white/20 hover:bg-white/[0.04]">
                  <div className="w-[56px] shrink-0">
                    <CardVisual card={card} size="xs" interactive={false} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[11.5px] text-white">{card.name}</p>
                    <p className="line-clamp-2-safe text-[10px] leading-snug text-muted">{meme?.description}</p>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span className="font-mono text-[8px] uppercase tracking-wider" style={{ color: RARITIES[card.rarity].color }}>
                        {RARITIES[card.rarity].label}
                      </span>
                      {entry ? <Badge tone="green">Possédée</Badge> : <span className="font-mono text-[8px] uppercase tracking-wider text-[#5f6774]">Manquante</span>}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="num text-[10.5px] text-white">{formatCredits(priceOf(card, ctx))}</p>
                    {entry && <Star className="ml-auto mt-1 h-3 w-3 fill-[#ffcc4d] text-[#ffcc4d]" />}
                  </div>
                </Link>
                </motion.div>
              );
            })}
        </div>
      </Panel>
    </div>
  );
}

function FilterChip({ active, onClick, label, color }: { active: boolean; onClick: () => void; label: string; color: string }) {
  return (
    <motion.button
      onClick={onClick}
      whileTap={{ scale: 0.93 }}
      transition={SPRING.snap}
      className={cx('focus-ring inline-flex min-h-[30px] items-center rounded-md border px-2 py-1.5 font-mono text-[8.5px] uppercase tracking-wider transition', active ? 'text-white' : 'text-[#8b93a1] hover:text-white')}
      style={{
        borderColor: active ? color : 'rgba(255,255,255,0.1)',
        background: active ? `${color}22` : 'transparent',
        boxShadow: active ? `0 0 16px -8px ${color}` : undefined,
      }}
    >
      {label}
    </motion.button>
  );
}
