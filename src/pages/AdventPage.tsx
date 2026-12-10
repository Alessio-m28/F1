import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Gift, Lock, Sparkles, TreePine } from 'lucide-react';
import { RARITIES } from '../data/rarities';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { Badge, Button, Modal, Panel, ProgressBar, btnClass, cx, useToast } from '../components/ui';
import { CreditIcon } from '../components/CreditIcon';
import { useGame, useNow } from '../hooks/useGame';
import { gameStore } from '../services/game';
import {
  ADVENT_DAYS,
  adventDay,
  adventDoors,
  claimableAdventCount,
  giftLabel,
  msUntilNextDoor,
  type AdventDoor,
} from '../services/advent';
import { formatCredits, formatDuration } from '../utils/format';

export default function AdventPage() {
  const { state } = useGame();
  const { push } = useToast();
  const now = useNow(30_000);
  const [selected, setSelected] = useState<AdventDoor | null>(null);

  const doors = useMemo(() => adventDoors(state, now), [state, now]);
  const unlocked = adventDay(now);
  const claimed = doors.filter((door) => door.claimed).length;
  const ready = claimableAdventCount(state, now);
  const nextDoor = msUntilNextDoor(now);

  const claim = (door: AdventDoor) => {
    const result = gameStore.claimAdventGift(door.day);
    if (!result.ok) {
      push({ tone: 'error', title: 'Cadeau indisponible', description: result.error });
      return;
    }
    const parts: string[] = [];
    if (result.data?.credits) parts.push(`+${formatCredits(result.data.credits)}`);
    if (result.data?.bonusPacks) {
      parts.push(`+${result.data.bonusPacks} booster${result.data.bonusPacks > 1 ? 's' : ''} bonus`);
    }
    if (result.data?.card) parts.push(result.data.card.name);
    push({ tone: 'success', title: `Case ${door.day} ouverte`, description: parts.join(' · ') });
    setSelected(null);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Événement de Noël"
        title="Calendrier de l’avent"
        description="Une case par jour jusqu’au 24 décembre. Chaque case ouverte donne un cadeau : crédits, boosters bonus ou carte rare. Les cases non ouvertes restent disponibles jusqu’à la fin du mois."
        actions={
          <>
            <Link to="/packs" className={cx(btnClass('secondary', 'md'), 'whitespace-nowrap')}>
              <Gift className="h-4 w-4" /> Mes boosters bonus
            </Link>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#ffd166]/30 bg-[#ffd166]/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#ffdc8a]">
              {unlocked > 0
                ? nextDoor === null
                  ? 'Toutes les cases sont ouvertes'
                  : `Prochaine case dans ${formatDuration(nextDoor)}`
                : 'Le calendrier ouvre le 1er décembre'}
            </span>
          </>
        }
      />

      <section className="glass relative mb-4 overflow-hidden rounded-xl p-4 sm:p-5">
        <span className="pointer-events-none absolute -right-16 -top-24 h-56 w-56 rounded-full bg-[#ffd166]/10 blur-3xl" aria-hidden />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#ffd166]/35 bg-[#ffd166]/12 text-[#ffd166]">
              <TreePine className="h-5 w-5" />
            </span>
            <div>
              <p className="eyebrow">Noël 2026</p>
              <p className="display mt-1 text-[24px] leading-none text-white">
                {claimed}
                <span className="text-white/35"> / {ADVENT_DAYS} cases ouvertes</span>
              </p>
            </div>
          </div>
          <div className="text-right">
            {ready > 0 ? (
              <Badge tone="gold">{ready} cadeau{ready > 1 ? 'x' : ''} à ouvrir</Badge>
            ) : (
              <Badge tone="green">Tout est récupéré</Badge>
            )}
            <p className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.14em] text-[#6f7887]">
              {unlocked} case{unlocked !== 1 ? 's' : ''} ouverte{unlocked !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <ProgressBar value={claimed / ADVENT_DAYS} tone="gold" className="mt-4" />
      </section>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Panel title="Les 24 cases" subtitle="Cliquez sur une case ouverte pour prendre le cadeau">
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
            {doors.map((door) => (
              <Door key={door.day} door={door} onClick={() => setSelected(door)} />
            ))}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Règles de l’événement">
            <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-muted">
              <Rule index="01">Une case s’ouvre chaque jour à minuit, du 1er au 24 décembre.</Rule>
              <Rule index="02">Les cases non ouvertes restent disponibles jusqu’au 31 décembre.</Rule>
              <Rule index="03">Chaque cadeau se récupère une seule fois, sur votre sauvegarde locale.</Rule>
              <Rule index="04">Les cartes des cases rares rejoignent directement votre collection.</Rule>
            </ul>
          </Panel>

          <Panel title="Les gros cadeaux" subtitle="À ne pas manquer">
            <div className="space-y-2 text-[11.5px] text-muted">
              <p className="flex items-center justify-between gap-2">
                <span>Case 18 · carte Légendaire</span>
                <Badge tone="gold">18 déc.</Badge>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span>Case 24 · 10 000 F1C</span>
                <Badge tone="gold">24 déc.</Badge>
              </p>
              <p className="flex items-center justify-between gap-2">
                <span>Case 24 · 3 boosters bonus</span>
                <Badge tone="gold">24 déc.</Badge>
              </p>
            </div>
          </Panel>
        </div>
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Case ${selected.day} — ${giftLabel(selected.gift)}` : ''}
        size="md"
      >
        {selected && (
          <div>
            {selected.claimed ? (
              <div className="flex items-start gap-3 rounded-lg border border-[#47d16c]/25 bg-[#47d16c]/[0.05] p-4">
                <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#86e79e]" />
                <div>
                  <p className="text-[13px] font-medium text-white">Cadeau déjà récupéré</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                    Cette case a été ouverte le {selected.day} décembre. Revenez demain pour la suivante.
                  </p>
                </div>
              </div>
            ) : !selected.unlocked ? (
              <div className="flex items-start gap-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-4">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-[#8b93a1]" />
                <div>
                  <p className="text-[13px] font-medium text-white">Case encore fermée</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                    Elle s’ouvrira le {selected.day} décembre. Revenez ce jour-là pour prendre le cadeau.
                  </p>
                </div>
              </div>
            ) : (
              <>
                <GiftSummary door={selected} />
                <Button
                  variant="gold"
                  className="mt-4 w-full justify-center"
                  onClick={() => claim(selected)}
                >
                  <Gift className="h-4 w-4" /> Récupérer le cadeau
                </Button>
                <p className="mt-2 text-center font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#5f6774]">
                  Cadeau unique, enregistré dans votre sauvegarde
                </p>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}

function Door({ door, onClick }: { door: AdventDoor; onClick: () => void }) {
  const state = door.claimed ? 'claimed' : !door.unlocked ? 'locked' : door.today ? 'today' : 'ready';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Case ${door.day}${door.claimed ? ' (récupérée)' : !door.unlocked ? ' (fermée)' : ' (à ouvrir)'}`}
      className={cx(
        'focus-ring group relative flex aspect-[4/3] flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border p-1.5 text-center transition',
        state === 'claimed'
          ? 'border-[#47d16c]/20 bg-[#47d16c]/[0.05] text-[#86e79e]'
          : state === 'locked'
            ? 'border-white/[0.05] bg-white/[0.015] text-[#4c545f]'
            : state === 'today'
              ? 'border-[#ffd166]/60 bg-[#ffd166]/10 text-white shadow-[0_0_26px_-8px_rgba(255,209,102,0.55)]'
              : 'border-[#ffd166]/30 bg-[#ffd166]/[0.06] text-white hover:border-[#ffd166]/60 hover:bg-[#ffd166]/10',
      )}
    >
      <span
        className={cx(
          'display text-[20px] leading-none sm:text-[24px]',
          state === 'claimed' ? 'text-[#86e79e]' : state === 'locked' ? 'text-[#4c545f]' : 'text-white',
        )}
      >
        {String(door.day).padStart(2, '0')}
      </span>
      <span className="font-mono text-[7px] uppercase tracking-[0.1em] opacity-80">
        {door.claimed ? (
          <span className="inline-flex items-center gap-0.5">
            <Check className="h-2.5 w-2.5" /> Reçu
          </span>
        ) : !door.unlocked ? (
          <Lock className="mx-auto h-2.5 w-2.5" />
        ) : door.today ? (
          'Aujourd’hui'
        ) : (
          'À ouvrir'
        )}
      </span>
      {state === 'today' && (
        <span className="absolute right-1 top-1 h-1.5 w-1.5 animate-pulse rounded-full bg-[#ffd166]" aria-hidden />
      )}
    </button>
  );
}

function GiftSummary({ door }: { door: AdventDoor }) {
  const gift = door.gift;
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-lg border border-[#ffd166]/25 bg-[#ffd166]/[0.06] p-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#ffd166]/35 bg-[#ffd166]/12 text-[#ffd166]">
          <Sparkles className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-white">{giftLabel(gift)}</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            {gift.card
              ? `Une carte ${RARITIES[gift.card.rarity].label} rejoint directement votre collection.`
              : gift.bonusPacks
                ? 'Les boosters bonus s’ouvrent dans la page Boosters : 5 cartes et une Légendaire garantie.'
                : 'Les crédits arrivent tout de suite dans votre portefeuille.'}
          </p>
        </div>
      </div>

      {gift.credits ? (
        <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
          <CreditIcon className="h-4 w-4" />
          <span className="num text-[14px] text-white">+{formatCredits(gift.credits)}</span>
        </div>
      ) : null}

      {gift.bonusPacks ? (
        <div className="flex items-center gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
          <Gift className="h-4 w-4 text-[#ffd166]" />
          <span className="text-[13px] text-white">
            +{gift.bonusPacks} booster{gift.bonusPacks > 1 ? 's' : ''} bonus
          </span>
        </div>
      ) : null}

      {gift.card ? (
        <div className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3">
          <span className="w-16 shrink-0">
            <CardVisual card={gift.card} size="xs" interactive={false} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] text-white">{gift.card.name}</p>
            <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.12em]" style={{ color: RARITIES[gift.card.rarity].color }}>
              {RARITIES[gift.card.rarity].label}
            </p>
          </div>
        </div>
      ) : null}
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
