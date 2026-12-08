import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Check,
  Coins,
  Compass,
  Gavel,
  Layers,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
} from 'lucide-react';
import { PageHeader } from '../components/Layout';
import { EmptyState, ProgressBar, inputClass, cx } from '../components/ui';
import { useGame } from '../hooks/useGame';
import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_TOTAL,
  achievementValue,
  type AchievementCategory,
  type AchievementDef,
} from '../services/achievements';
import type { GameState } from '../services/gameTypes';
import { formatNumber } from '../utils/format';

const CATEGORY_ICONS: Record<AchievementCategory, React.ComponentType<{ className?: string }>> = {
  collection: Layers,
  boosters: Package,
  market: ShoppingBag,
  auctions: Gavel,
  trading: ArrowLeftRight,
  social: Users,
  wallet: Coins,
  explorer: Compass,
};

const formatDate = (at: number): string =>
  new Intl.DateTimeFormat('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(at));

type Filter = 'all' | AchievementCategory;

export default function AchievementsPage() {
  const { state } = useGame();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const unlocked = useMemo(() => new Map(state.achievements.map((entry) => [entry.id, entry.at])), [state.achievements]);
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
      if (unlocked.has(def.id)) counts[def.category].done += 1;
    }
    return counts;
  }, [unlocked]);

  const doneCount = unlocked.size;
  const ratio = doneCount / ACHIEVEMENT_TOTAL;

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return ACHIEVEMENTS.filter((def) => {
      if (filter !== 'all' && def.category !== filter) return false;
      if (!term) return true;
      return `${def.title} ${def.description}`.toLowerCase().includes(term);
    });
  }, [filter, query]);

  return (
    <div>
      <PageHeader
        eyebrow="Succès"
        title={`${ACHIEVEMENT_TOTAL} succès à décrocher`}
        description="Objectifs calculés à partir de votre sauvegarde : collection, boosters, marché, enchères, échanges et paddock. Ils se débloquent tout seuls."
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
      </div>

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <FilterChip
          active={filter === 'all'}
          onClick={() => setFilter('all')}
          label={`Tous · ${doneCount}/${ACHIEVEMENT_TOTAL}`}
          icon={Sparkles}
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
          icon={<Search className="h-6 w-6" />}
          title="Aucun succès trouvé"
          description="Essayez un autre mot-clé ou revenez à toutes les catégories."
        />
      ) : (
        <div className="stagger-in grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((def) => (
            <AchievementCard key={def.id} def={def} state={state} unlockedAt={unlocked.get(def.id)} />
          ))}
        </div>
      )}

      <p className="mt-5 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-[#565e6b]">
        Les succès sont stockés dans votre sauvegarde locale et suivent vos exports.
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
  unlockedAt,
}: {
  def: AchievementDef;
  state: GameState;
  unlockedAt?: number;
}) {
  const done = unlockedAt !== undefined;
  const value = done ? def.target : achievementValue(def, state);
  const Icon = done ? Check : CATEGORY_ICONS[def.category];

  return (
    <article
      className={cx(
        'relative overflow-hidden rounded-xl border p-3.5 transition',
        done
          ? 'border-[#47d16c]/25 bg-[#47d16c]/[0.045]'
          : 'border-white/[0.06] bg-white/[0.02] hover:border-white/12',
      )}
    >
      <div className="flex items-start gap-3">
        <span
          className={cx(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border',
            done
              ? 'border-[#47d16c]/30 bg-[#47d16c]/12 text-[#86e79e]'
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
                done ? 'text-[#86e79e]' : 'text-[#5f6774]',
              )}
            >
              {done ? 'Acquis' : ACHIEVEMENT_CATEGORY_LABELS[def.category]}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#8b93a1]">{def.description}</p>
          <div className="mt-2.5 flex items-center gap-2">
            <ProgressBar value={done ? 1 : value / def.target} tone={done ? 'gold' : 'red'} className="flex-1" />
            <span className="num shrink-0 text-[10px] text-white/55">
              {done ? (
                <Check className="inline h-3 w-3 text-[#86e79e]" />
              ) : (
                <>
                  {formatNumber(value)}/{formatNumber(def.target)}
                </>
              )}
            </span>
          </div>
          {done && (
            <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-[#47d16c]/70">
              Débloqué le {formatDate(unlockedAt)}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

