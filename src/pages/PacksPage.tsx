import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, type MotionStyle } from 'framer-motion';
import { ArrowLeft, ChevronsRight, Clock, Gift, Layers, Package, Percent, Sparkles } from 'lucide-react';
import { CARD_BY_ID, CATALOG } from '../data/catalog';
import { PACK_BULK_LIMIT, PACK_LIST, PACK_TIMER, PACKS, type PackConfig, type PackId } from '../data/packs';
import { RARITIES, RARITY_ORDER } from '../data/rarities';
import { PageHeader } from '../components/Layout';
import { PackTimerCard } from '../components/PackTimer';
import { PackArt } from '../components/PackArt';
import { PackOpening } from '../components/PackOpening';
import { CardVisual } from '../components/CardVisual';
import { Badge, Button, EmptyState, Modal, Panel, btnClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { EASE, SPRING } from '../components/motion';
import { packPoolSize } from '../services/packs';
import { formatCredits, formatDate } from '../utils/format';

export default function PacksPage() {
  const { state } = useGame();
  const [activePack, setActivePack] = useState<{ packId: PackId; count: number } | null>(null);
  const [oddsPack, setOddsPack] = useState<PackConfig | null>(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  const recent = useMemo(
    () =>
      state.openedPacks.slice(0, 3).map((open) => ({
        ...open,
        cards: open.cardIds.map((id) => CARD_BY_ID.get(id)).filter((c): c is NonNullable<typeof c> => Boolean(c)),
      })),
    [state.openedPacks],
  );

  const totalCards = CATALOG.length;
  const ultra = PACKS.ultra;
  const ultraLegPlus = ultra.odds.legendary + ultra.odds.mythic + ultra.odds.iconic;
  const ultraGuarantee = RARITIES[ultra.guaranteed ?? 'legendary'].label;

  return (
    // While a booster is open every effect on the page behind stops: the wrapper
    // foil, the card holos and the idle drifts all pause during the ceremony.
    <div className={activePack ? 'pause-effects' : undefined} aria-hidden={activePack ? true : undefined}>
      <PageHeader
        eyebrow="Boosters"
        title="Booster"
        description={`${PACK_LIST.length} séries, ${totalCards.toLocaleString('fr-FR')} cartes possibles. Le Classique se recharge gratuitement toutes les 5 minutes ; l'ULTRA coûte ${formatCredits(ultra.price)} et garantit une ${ultraGuarantee}.`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setRulesOpen(true)}>
              <Clock className="h-4 w-4" /> Règles & timer
            </Button>
            <Link to="/collection" className={btnClass('ghost', 'md')}>
              <Layers className="h-4 w-4" /> Ma collection
            </Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="grid gap-4">
          <motion.article
            className="relative overflow-hidden rounded-2xl border border-[#ffd166]/25 bg-[#100e07] p-4 sm:p-5"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE.out }}
          >
            <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[#ffd166] opacity-[0.09] blur-3xl" />
            <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ffd166]/35 bg-[#ffd166]/12 text-[#ffd166]">
                  <Gift className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-mono text-[8.5px] uppercase tracking-[0.18em] text-[#ffd166]/80">Récompense de mission</p>
                  <p className="mt-0.5 text-[14px] font-semibold text-white">
                    {state.missions.bonusPacks} booster{state.missions.bonusPacks !== 1 ? 's' : ''} bonus
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#8b93a1]">
                    5 cartes, une Légendaire garantie et les chances d’un ULTRA. Gratuit, sans timer.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button
                  variant="gold"
                  size="md"
                  disabled={state.missions.bonusPacks <= 0}
                  onClick={() => setActivePack({ packId: 'bonus', count: 1 })}
                >
                  <Gift className="h-4 w-4" /> Ouvrir
                </Button>
                {state.missions.bonusPacks > 1 && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() =>
                      setActivePack({ packId: 'bonus', count: Math.min(PACK_BULK_LIMIT, state.missions.bonusPacks) })
                    }
                  >
                    <ChevronsRight className="h-4 w-4" /> Tout ouvrir · {Math.min(PACK_BULK_LIMIT, state.missions.bonusPacks)}
                  </Button>
                )}
                <Link to="/missions" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8b93a1] hover:text-white">
                  Missions →
                </Link>
              </div>
            </div>
          </motion.article>

          {PACK_LIST.map((pack, packIndex) => {
            const price = pack.price;
            const canAfford = state.credits >= price;
            const disabled = price > 0 ? !canAfford : state.packs.available <= 0;
            const bulkCount = Math.min(
              PACK_BULK_LIMIT,
              price > 0 ? Math.floor(state.credits / price) : state.packs.available,
            );
            const legPlus = pack.odds.legendary + pack.odds.mythic + pack.odds.iconic;
            const openLabel =
              price > 0
                ? canAfford
                  ? `Ouvrir · ${formatCredits(price)}`
                  : 'Crédits insuffisants'
                : state.packs.available > 0
                  ? 'Ouvrir le booster'
                  : 'Timer en cours';
            return (
              <motion.article
                key={pack.id}
                className="defer-render group relative overflow-hidden rounded-2xl border border-white/10 bg-[#090c12] p-4 transition-colors duration-300 hover:border-white/25 hover:shadow-[0_36px_90px_-52px_var(--pack-accent)] sm:p-5"
                style={{ '--pack-accent': pack.accent } as MotionStyle}
                initial={{ opacity: 0, y: 20, scale: 0.99 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.44, ease: EASE.out, delay: packIndex * 0.06 }}
                whileHover={{ y: -5, transition: SPRING.soft }}
              >
                <div
                  className="pointer-events-none absolute -left-24 -top-28 h-64 w-64 rounded-full blur-3xl"
                  style={{ background: pack.accent, opacity: 0.13 }}
                />
                <div
                  className="pointer-events-none absolute inset-x-0 top-0 h-px"
                  style={{ background: `linear-gradient(90deg, transparent, ${pack.accent}cc, transparent)` }}
                />
                <div
                  className="pointer-events-none absolute inset-y-0 left-0 w-[3px]"
                  style={{ background: `linear-gradient(180deg, ${pack.accent}, ${pack.accent}22)` }}
                />
                <div className="relative flex flex-col gap-5 sm:h-full sm:flex-row sm:items-center sm:gap-6">
                  <div className="relative mx-auto w-[176px] shrink-0 sm:mx-0 sm:w-[212px]">
                    <div
                      className="pointer-events-none absolute -inset-8 rounded-full opacity-70 blur-2xl transition-opacity duration-700 group-hover:opacity-100"
                      style={{ background: `radial-gradient(circle, ${pack.accent}44, transparent 68%)` }}
                    />
                    <motion.div
                      className="relative"
                      animate={{ y: [0, -7, 0] }}
                      transition={{ duration: 6.5 + packIndex * 0.7, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <PackArt pack={pack} size="lg" interactive />
                    </motion.div>
                    <div className="pointer-events-none absolute inset-x-8 -bottom-2 h-3 rounded-[50%] bg-black/60 blur-md" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span
                        className="inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.2em]"
                        style={{ color: pack.accent }}
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: pack.accent }} />
                        {pack.series}
                      </span>
                      {price > 0 && <Badge tone="gold">Premium</Badge>}
                    </div>

                    <h2 className="display mt-1.5 text-[24px] uppercase leading-none text-white">{pack.name}</h2>
                    <p className="mt-2 max-w-[48ch] text-[12px] leading-relaxed text-muted">{pack.description}</p>

                    <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      <Spec label="Cartes" value={String(pack.cards)} />
                      <Spec
                        label="Garantie"
                        value={pack.guaranteed ? `${RARITIES[pack.guaranteed].label}+` : '—'}
                        color={pack.guaranteed ? RARITIES[pack.guaranteed].color : undefined}
                      />
                      <Spec label="Éligibles" value={String(packPoolSize(pack.id))} />
                      <Spec
                        label="Prix"
                        value={price > 0 ? formatCredits(price) : 'Gratuit'}
                        color={price > 0 ? '#ffd166' : undefined}
                      />
                    </div>

                    <div className="mt-4">
                      <div className="flex items-center justify-between font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#5f6774]">
                        <span>Chances par carte</span>
                        <span>
                          {legPlus >= 25
                            ? `${legPlus.toFixed(0)} % légendaire+`
                            : pack.odds.iconic > 0
                              ? `${pack.odds.iconic.toFixed(2)} % iconique`
                              : `${pack.odds.mythic.toFixed(1)} % mythique`}
                        </span>
                      </div>
                      <div className="mt-1.5 flex h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        {RARITY_ORDER.map((rarity) =>
                          pack.odds[rarity] > 0 ? (
                            <span
                              key={rarity}
                              style={{ width: `${pack.odds[rarity]}%`, background: RARITIES[rarity].color }}
                              title={`${RARITIES[rarity].label} ${pack.odds[rarity]}%`}
                            />
                          ) : null,
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      <Button
                        variant="primary"
                        size="md"
                        className="flex-1 sm:max-w-[230px]"
                        disabled={disabled}
                        onClick={() => setActivePack({ packId: pack.id, count: 1 })}
                        title={price > 0 ? `Booster premium : ${formatCredits(price)}` : undefined}
                      >
                        <Package className="h-4 w-4" />
                        {openLabel}
                      </Button>
                      <button
                        onClick={() => setOddsPack(pack)}
                        className="focus-ring flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#8b93a1] transition hover:border-white/20 hover:text-white sm:h-9 sm:w-9"
                        aria-label={`Probabilités ${pack.name}`}
                        title="Voir les probabilités"
                      >
                        <Percent className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {bulkCount > 1 && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="mt-2 w-full justify-center sm:max-w-[230px]"
                        onClick={() => setActivePack({ packId: pack.id, count: bulkCount })}
                        title={
                          price > 0
                            ? `Acheter et ouvrir ${bulkCount} boosters pour ${formatCredits(price * bulkCount)}`
                            : `Ouvrir ${bulkCount} boosters d'un coup`
                        }
                      >
                        <ChevronsRight className="h-3.5 w-3.5" />
                        Tout ouvrir · {bulkCount}
                      </Button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>

        <div className="space-y-4">
          <PackTimerCard />
          <Panel title="Comment ça marche">
            <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-muted">
              <Rule index="01">1 ouverture gratuite toutes les 5 minutes, calculée depuis un timestamp sauvegardé.</Rule>
              <Rule index="02">Réserve maximum de 20 ouvertures. Une fois pleine, le compteur s'arrête.</Rule>
              <Rule index="03">Le Classique consomme 1 ouverture gratuite. L'ULTRA s'achète {formatCredits(ultra.price)} et ne touche pas au timer.</Rule>
              <Rule index="04">Chaque ULTRA garantit une {ultraGuarantee}, avec {ultraLegPlus.toFixed(0)} % de chance par carte de faire Légendaire ou mieux.</Rule>
              <Rule index="05">Toutes les cartes obtenues sont enregistrées immédiatement dans votre collection.</Rule>
              <Rule index="06">Le timer continue même navigateur fermé : revenez plus tard pour cumuler.</Rule>
            </ul>
            <div className="mt-4 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6f7887]">Ouverture disponible</p>
              <p className="num mt-1 text-[18px] text-white">
                {state.packs.available}
                <span className="text-[12px] text-[#6f7887]"> / {PACK_TIMER.maxAvailable}</span>
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <Panel
        className="mt-4"
        title="Historique des ouvertures"
        subtitle="Vos trois derniers boosters"
        action={
          <Link to="/settings" className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#8b93a1] hover:text-white">
            Sauvegarde →
          </Link>
        }
      >
        {recent.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="Pas encore de booster ouvert"
            description="Ouvrez le booster ci-dessus. Les cartes apparaîtront une par une avec un effet propre à leur rareté."
          />
        ) : (
          <div className="space-y-4">
            {recent.map((open) => (
              <div key={open.id}>
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-[12px] text-white">
                    {PACKS[open.packId as PackId]?.name ?? 'Booster'}
                    <span className="ml-2 font-mono text-[9.5px] text-[#5f6774]">{formatDate(open.at, true)}</span>
                  </p>
                  <span className="font-mono text-[9px] uppercase tracking-wider text-[#5f6774]">
                    {open.cards.length} cartes
                  </span>
                </div>
                <div className="stagger-in grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {open.cards.map((card, i) => (
                    <Link key={`${open.id}-${card.id}-${i}`} to={`/card/${card.id}`} className="focus-ring">
                      <CardVisual card={card} size="xs" />
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </Panel>

      {activePack && (
        <PackOpening
          packId={activePack.packId}
          initialCount={activePack.count}
          onClose={() => setActivePack(null)}
        />
      )}

      <Modal open={Boolean(oddsPack)} onClose={() => setOddsPack(null)} title={oddsPack ? `Probabilités — ${oddsPack.name}` : ''} size="md">
        {oddsPack && (
          <div>
            <p className="mb-4 text-[12px] leading-relaxed text-muted">
              Chances par carte tirée. Le booster contient {oddsPack.cards} cartes.
              {oddsPack.guaranteed && (
                <> Au moins une carte <span style={{ color: RARITIES[oddsPack.guaranteed].color }}>{RARITIES[oddsPack.guaranteed].label}</span> est garantie.</>
              )}
            </p>
            <div className="overflow-hidden rounded-lg border border-white/[0.07]">
              <table className="w-full text-[11.5px]">
                <thead>
                  <tr className="border-b border-white/[0.07] bg-white/[0.03] font-mono text-[9px] uppercase tracking-wider text-[#6f7887]">
                    <th className="px-3 py-2 text-left font-normal">Rareté</th>
                    <th className="px-3 py-2 text-right font-normal">Probabilité</th>
                    <th className="px-3 py-2 text-right font-normal">Valeur plancher</th>
                  </tr>
                </thead>
                <tbody>
                  {RARITY_ORDER.filter((r) => oddsPack.odds[r] > 0).map((rarity) => (
                    <tr key={rarity} className="border-b border-white/[0.04] last:border-0">
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: RARITIES[rarity].color }} />
                          <span style={{ color: RARITIES[rarity].color }}>{RARITIES[rarity].label}</span>
                        </span>
                      </td>
                      <td className="num px-3 py-2 text-right text-white">{oddsPack.odds[rarity].toFixed(2)} %</td>
                      <td className="num px-3 py-2 text-right text-muted">{formatCredits(RARITIES[rarity].floor)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 flex items-start gap-2 text-[10.5px] leading-relaxed text-[#6f7887]">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Les probabilités sont configurées dans <code className="text-white/60">src/data/packs.ts</code> et peuvent être
              ajustées sans modifier l'interface.
            </p>
          </div>
        )}
      </Modal>

      <Modal open={rulesOpen} onClose={() => setRulesOpen(false)} title="Timer & économie des boosters" size="lg">
        <div className="space-y-4 text-[12.5px] leading-relaxed text-muted">
                      <div className="grid gap-3 sm:grid-cols-4">
              <Fact label="Intervalle" value="5 min" />
              <Fact label="Réserve max" value="20" />
              <Fact label="Ouvertures offertes" value="5 au départ" />
              <Fact label="Prix ULTRA" value={formatCredits(ultra.price)} />
            </div>
          <p>
            Le compteur repose uniquement sur des timestamps Unix enregistrés dans IndexedDB. Changer l'heure du système,
            changer de fuseau horaire ou rafraîchir la page ne crée donc aucune ouverture supplémentaire : lorsque l'horloge
            recule, l'ancre est simplement replacée sur l'instant courant.
          </p>
          <p>
            Le <strong className="text-white">Booster ULTRA</strong> est un achat premium : {formatCredits(ultra.price)},
            cinq cartes, une {ultraGuarantee} garantie et {ultraLegPlus.toFixed(0)} % de chance par carte de faire
            Légendaire ou mieux. Il ne consomme aucune ouverture gratuite.
          </p>
          <p>
            Votre progression est stockée localement dans ce navigateur. Elle survit à la fermeture du navigateur et au
            redémarrage de l'ordinateur, mais elle n'est pas synchronisée entre plusieurs appareils. Utilisez
            l'export/import JSON dans les Paramètres pour transférer une sauvegarde.
          </p>
          <div className="rounded-lg border border-white/[0.07] bg-black/25 p-3">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#6f7887]">Astuce</p>
            <p className="mt-1.5 text-[11.5px]">
              Le <strong className="text-white">Booster Classique</strong> couvre les pilotes, écuries, circuits et
              livrées. L'<strong className="text-white">ULTRA</strong> est le raccourci premium : une {ultraGuarantee}{' '}
              garantie et {ultraLegPlus.toFixed(0)} % de Légendaire+ par carte.
            </p>
          </div>
          <Link to="/settings" className={cx(btnClass('secondary', 'md'), 'inline-flex')} onClick={() => setRulesOpen(false)}>
            Gérer ma sauvegarde <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
          </Link>
        </div>
      </Modal>
    </div>
  );
}

function Rule({ index, children }: { index: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-2.5">
      <span className="font-mono text-[9px] text-racing">{index}</span>
      <span>{children}</span>
    </li>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3">
      <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">{label}</p>
      <p className="display mt-1 text-[18px] text-white">{value}</p>
    </div>
  );
}

function Spec({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
      <p className="font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#5f6774]">{label}</p>
      <p className="num mt-0.5 truncate text-[12px] font-medium" style={{ color: color ?? '#e9ecf1' }}>
        {value}
      </p>
    </div>
  );
}
