import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Check,
  Compass,
  Gavel,
  Gift,
  Layers,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { PageHeader } from '../components/Layout';
import { CreditIcon } from '../components/CreditIcon';
import { Button, EmptyState, ProgressBar, inputClass, useToast, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import { gameStore } from '../services/game';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_TOTAL,
  achievementReward,
  achievementValue,
  unclaimedAchievements,
  type AchievementCategory,
  type AchievementDef,
} from '../services/achievements';
import type { AchievementUnlock, GameState } from '../services/gameTypes';
import { formatCredits, formatNumber } from '../utils/format';

const CATEGORY_ICONS: Record<AchievementCategory, React.ComponentType<{ className?: string }>> = {
  collection: Layers,
  boosters: Package,
  market: ShoppingBag,
  auctions: Gavel,
  trading: ArrowLeftRight,
  social: Users,
  wallet: CreditIcon,
  explorer: Compass,
};

const formatDate = (at: number): string =>
  new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(at));

type Filter = 'all' | 'claimable' | AchievementCategory;

export default function AchievementsPage() {
  const { state } = useGame();
  const { push } = useToast();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const entries = useMemo(
    () => new Map(state.achievements.map((entry) => [entry.id, entry])),
    [state.achievements],
  );
  const pending = useMemo(() => unclaimedAchievements(state), [state]);
  const pendingCredits = useMemo(
    () => pending.reduce((sum, def) => sum + achievementReward(def), 0),
    [pending],
  );

  const perCategory = useMemo(() => {
    const counts: Record<AchievementCategory, { total: number; done: number }> = {
      collection: { total: 0, done: 0 },
      boosters: { total: 0, done: 0 },
      market: { total: 0, done: 0 },
      auctions: { total: 0, done: 0 },
      trading: { total: 0, done: 0 },
      social: { total: 0, done: 0 },
      wallet: { total: 0, done: 0 },
      explorer: { total: 0, done: 0 },
    };
    for (const def of ACHIEVEMENTS) {
      counts[def.category].total += 1;
      if (entries.has(def.id)) counts[def.category].done += 1;
    }
    return counts;
  }, [entries]);

  const doneCount = entries.size;
  const ratio = doneCount / ACHIEVEMENT_TOTAL;

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    const rank = (def: AchievementDef): number => {
      const entry = entries.get(def.id);
      if (!entry) return 2;
      return entry.claimedAt ? 1 : 0;
    };
    return ACHIEVEMENTS.filter((def) => {
      if (filter === 'claimable') {
        const entry = entries.get(def.id);
        if (!entry || entry.claimedAt) return false;
      } else if (filter !== 'all' && def.category !== filter) {
        return false;
      }
      if (!term) return true;
      return `${def.title} ${def.description}`.toLowerCase().includes(term);
    }).sort((a, b) => rank(a) - rank(b));
  }, [filter, query, entries]);

  const claim = (def: AchievementDef) => {
    const result = gameStore.claimAchievement(def.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Récupération impossible', description: result.error });
      return;
    }
    push({
      tone: 'success',
      title: 'Récompense récupérée',
      description: `${def.title} · +${formatCredits(result.data?.credits ?? achievementReward(def))}`,
    });
  };

  const claimAll = () => {
    const result = gameStore.claimAllAchievements();
    if (!result.ok) {
      push({ tone: 'error', title: 'Récupération impossible', description: result.error });
      return;
    }
    push({
      tone: 'success',
      title: 'Récompenses récupérées',
      description: `${formatNumber(result.data?.count ?? 0)} succès · +${formatCredits(result.data?.credits ?? 0)}`,
    });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Succès"
        title={`${ACHIEVEMENT_TOTAL} succès à décrocher`}
        description="Objectifs calculés à partir de votre sauvegarde : collection, boosters, marché, enchères, échanges et paddock. Ils se débloquent tout seuls ; à vous ensuite d’encaisser la prime en F1C, plus grosse à mesure que le succès est dur."
        actions={
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Chercher un succès…"
              className={cx(inputClass, 'pl-9')}
              aria-label="Rechercher un succès"
            />
          </div>
        }
      />

      <div className="glass mb-4 rounded-xl p-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow flex items-center gap-1.5">
              <Award className="h-3.5 w-3.5" /> Progression
            </p>
            <p className="display mt-1 text-[30px] leading-none text-white">
              {formatNumber(doneCount)}
              <span className="text-white/35"> / {ACHIEVEMENT_TOTAL}</span>
            </p>
          </div>
          <div className="text-right">
            <p className="num text-[18px] text-[#ffcc4d]">{Math.round(ratio * 100)} %</p>
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#6f7887]">
              {ACHIEVEMENT_TOTAL - doneCount} restant{ACHIEVEMENT_TOTAL - doneCount !== 1 ? 's' : ''}
            </p>
          </div>
        </div>
        <ProgressBar value={ratio} tone="gold" className="mt-3" />

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#ffcc4d]/20 bg-[#ffcc4d]/[0.05] px-3.5 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#ffcc4d]/30 bg-[#ffcc4d]/12 text-[#ffcc4d]">
              <CreditIcon className="h-4 w-4" />
            </span>
            <div>
              <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#ffcc4d]/80">
                Récompenses à récupérer
              </p>
              <p className="num mt-0.5 text-[22px] leading-none text-[#ffe0a3]">
                {formatCredits(pendingCredits)}
              </p>
              <p className="mt-1 text-[10px] text-[#8b93a1]">
                {pending.length === 0
                  ? 'Aucune prime en attente'
                  : `${formatNumber(pending.length)} succès à encaisser`}
              </p>
            </div>
          </div>
          <Button variant="gold" size="sm" onClick={claimAll} disabled={pending.length === 0}>
            <Gift className="h-3.5 w-3.5" /> Tout récupérer
          </Button>
        </div>
      </div>

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <FilterChip
          active={filter === 'all'}
          onClick={() => setFilter('all')}
          label={`Tous · ${doneCount}/${ACHIEVEMENT_TOTAL}`}
          icon={Sparkles}
        />
        <FilterChip
          active={filter === 'claimable'}
          onClick={() => setFilter('claimable')}
          label={`À récupérer · ${pending.length}`}
          icon={Gift}
        />
        {ACHIEVEMENT_CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category];
          const stat = perCategory[category];
          return (
            <FilterChip
              key={category}
              active={filter === category}
              onClick={() => setFilter(category)}
              label={`${ACHIEVEMENT_CATEGORY_LABELS[category]} · ${stat.done}/${stat.total}`}
              icon={Icon}
            />
          );
        })}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={filter === 'claimable' ? <Gift className="h-6 w-6" /> : <Search className="h-6 w-6" />}
          title={filter === 'claimable' ? 'Toutes les primes sont encaissées' : 'Aucun succès trouvé'}
          description={
            filter === 'claimable'
              ? 'Continuez à jouer : les prochains succès débloqués apparaîtront ici avec leur récompense.'
              : 'Essayez un autre mot-clé ou revenez à toutes les catégories.'
          }
        />
      ) : (
        <div className="stagger-in grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((def) => (
            <AchievementCard
              key={def.id}
              def={def}
              state={state}
              entry={entries.get(def.id)}
              onClaim={claim}
            />
          ))}
        </div>
      )}

      <p className="mt-5 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-[#565e6b]">
        Les primes sont créditées en F1C et enregistrées dans votre sauvegarde locale.
      </p>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  label,
  icon: Icon,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'focus-ring inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3 font-mono text-[9px] uppercase tracking-[0.1em] transition',
        active ? 'border-[#ffcc4d]/50 bg-[#ffcc4d]/12 text-[#ffe0a3]' : 'border-white/[0.07] bg-white/[0.02] text-[#8b93a1] hover:border-white/20 hover:text-white',
      )}
    >
      <Icon className="h-3 w-3" />
      {label}
    </button>
  );
}

function AchievementCard({
  def,
  state,
  entry,
  onClaim,
}: {
  def: AchievementDef;
  state: GameState;
  entry?: AchievementUnlock;
  onClaim: (def: AchievementDef) => void;
}) {
  const done = Boolean(entry);
  const claimed = Boolean(entry?.claimedAt);
  const value = done ? def.target : achievementValue(def, state);
  const reward = achievementReward(def);
  const Icon = claimed ? Check : done ? Gift : CATEGORY_ICONS[def.category];

  return (
    <article
      className={cx(
        'relative overflow-hidden rounded-xl border p-3.5 transition',
        claimed
          ? 'border-[#47d16c]/20 bg-[#47d16c]/[0.035]'
          : done
            ? 'border-[#ffcc4d]/25 bg-[#ffcc4d]/[0.045]'
            : 'border-white/[0.06] bg-white/[0.02] hover:border-white/12',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cx(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
            claimed
              ? 'border-[#47d16c]/25 bg-[#47d16c]/10 text-[#86e79e]'
              : done
                ? 'border-[#ffcc4d]/30 bg-[#ffcc4d]/12 text-[#ffd77a]'
                : 'border-white/[0.07] bg-white/[0.03] text-[#8b93a1]',
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className={cx('text-[12.5px] font-medium leading-tight', done ? 'text-white' : 'text-[#c3c9d6]')}>
              {def.title}
            </h3>
            <span
              className={cx(
                'shrink-0 font-mono text-[8px] uppercase tracking-[0.12em]',
                claimed ? 'text-[#86e79e]' : done ? 'text-[#ffcc4d]' : 'text-[#5f6774]',
              )}
            >
              {claimed ? 'Récupéré' : done ? 'À récupérer' : ACHIEVEMENT_CATEGORY_LABELS[def.category]}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#8b93a1]">{def.description}</p>
          <div className="mt-2.5 flex items-center gap-2">
            <ProgressBar value={done ? 1 : value / def.target} tone={done ? 'gold' : 'red'} className="flex-1" />
            <span className={cx('num shrink-0 text-[10px]', done ? 'text-[#86e79e]' : 'text-white/55')}>
              {formatNumber(value)}/{formatNumber(def.target)}
            </span>
          </div>
          {done && (
            <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-[#6f7887]">
              Débloqué le {formatDate(entry!.at)}
            </p>
          )}

          <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
            <span
              className={cx(
                'inline-flex items-center gap-1 font-mono text-[9.5px] uppercase tracking-[0.1em]',
                claimed ? 'text-[#86e79e]' : done ? 'text-[#ffcc4d]' : 'text-[#6f7887]',
              )}
            >
              <CreditIcon className="h-3 w-3" /> {formatCredits(reward)}
            </span>
            {claimed ? (
              <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#47d16c]/75">Prime reçue</span>
            ) : done ? (
              <Button
                variant="gold"
                size="sm"
                className="px-2.5 text-[11px]"
                onClick={() => onClaim(def)}
                aria-label={`Récupérer la récompense de ${def.title}`}
              >
                <Gift className="h-3 w-3" /> Récupérer
              </Button>
            ) : (
              <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#565e6b]">À débloquer</span>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
