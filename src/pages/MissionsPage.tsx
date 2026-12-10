import { Link } from 'react-router-dom';
import { CalendarDays, CalendarRange, Check, Clock, Gift, Sparkles, Target } from 'lucide-react';
import { PACKS } from '../data/packs';
import { RARITIES } from '../data/rarities';
import { PageHeader } from '../components/Layout';
import { Badge, Button, Panel, ProgressBar, btnClass, cx, useToast } from '../components/ui';
import { useGame, useNow } from '../hooks/useGame';
import { gameStore } from '../services/game';
import {
  missionClaimed,
  missionDone,
  missionValue,
  nextResetAt,
  periodMissions,
  rewardLabel,
  type MissionTemplate,
} from '../services/missions';
import type { GameState, MissionPeriodState, MissionScope } from '../services/gameTypes';
import { formatDuration, formatNumber } from '../utils/format';

const bonus = PACKS.bonus;
const legendPlus = bonus.odds.legendary + bonus.odds.mythic + bonus.odds.iconic;
const guarantee = RARITIES[bonus.guaranteed ?? 'legendary'].label;

export default function MissionsPage() {
  const { state } = useGame();
  const { push } = useToast();
  const now = useNow(30_000);

  const claim = (scope: MissionScope, mission: MissionTemplate) => {
    const result = gameStore.claimMission(scope, mission.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Récupération impossible', description: result.error });
      return;
    }
    const won = result.data?.bonusPacks ?? mission.reward;
    push({
      tone: 'success',
      title: 'Mission accomplie',
      description: `+${won} booster${won > 1 ? 's' : ''} bonus. Ouvrez-les dans la page Boosters.`,
    });
  };

  const daily = periodMissions(state.missions.daily);
  const weekly = periodMissions(state.missions.weekly);
  const dailyDone = daily.filter((mission) => missionDone(state.missions.daily, mission, state.stats)).length;
  const weeklyDone = weekly.filter((mission) => missionDone(state.missions.weekly, mission, state.stats)).length;
  const dailyReady = daily.filter(
    (mission) => missionDone(state.missions.daily, mission, state.stats) && !missionClaimed(state.missions.daily, mission),
  ).length;
  const weeklyReady = weekly.filter(
    (mission) => missionDone(state.missions.weekly, mission, state.stats) && !missionClaimed(state.missions.weekly, mission),
  ).length;

  return (
    <div>
      <PageHeader
        eyebrow="Missions"
        title="Missions quotidiennes et hebdomadaires"
        description="Trois missions par jour, trois par semaine. Chaque mission terminée rapporte un booster bonus : cinq cartes, les chances d’un ULTRA et une Légendaire garantie."
        actions={
          <Link to="/packs" className={btnClass('gold', 'md')}>
            <Gift className="h-4 w-4" /> Mes boosters bonus
            {state.missions.bonusPacks > 0 && <span className="num">({state.missions.bonusPacks})</span>}
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Panel
            title={
              <span className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[#8dbcff]" /> Quotidiennes
              </span>
            }
            subtitle={`Nouvelles missions dans ${formatDuration(Math.max(0, nextResetAt('daily', now) - now))}`}
            action={
              <div className="flex items-center gap-1.5">
                {dailyReady > 0 && <Badge tone="gold">{dailyReady} prête{dailyReady > 1 ? 's' : ''}</Badge>}
                <Badge tone="blue">
                  {dailyDone}/{daily.length}
                </Badge>
              </div>
            }
          >
            <div className="grid gap-2">
              {daily.map((mission) => (
                <MissionRow
                  key={mission.id}
                  scope="daily"
                  template={mission}
                  period={state.missions.daily}
                  state={state}
                  onClaim={claim}
                />
              ))}
            </div>
          </Panel>

          <Panel
            title={
              <span className="flex items-center gap-2">
                <CalendarRange className="h-4 w-4 text-[#ffcc4d]" /> Hebdomadaires
              </span>
            }
            subtitle={`Nouvelles missions lundi, dans ${formatDuration(Math.max(0, nextResetAt('weekly', now) - now))}`}
            action={
              <div className="flex items-center gap-1.5">
                {weeklyReady > 0 && <Badge tone="gold">{weeklyReady} prête{weeklyReady > 1 ? 's' : ''}</Badge>}
                <Badge tone="gold">
                  {weeklyDone}/{weekly.length}
                </Badge>
              </div>
            }
          >
            <div className="grid gap-2">
              {weekly.map((mission) => (
                <MissionRow
                  key={mission.id}
                  scope="weekly"
                  template={mission}
                  period={state.missions.weekly}
                  state={state}
                  onClaim={claim}
                />
              ))}
            </div>
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Booster bonus" subtitle="La récompense des missions">
            <div className="flex items-center gap-3 rounded-lg border border-[#ffd166]/25 bg-[#ffd166]/[0.06] p-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#ffd166]/35 bg-[#ffd166]/12 text-[#ffd166]">
                <Gift className="h-5 w-5" />
              </span>
              <div>
                <p className="num text-[22px] leading-none text-white">{state.missions.bonusPacks}</p>
                <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#ffd166]/80">
                  booster{state.missions.bonusPacks !== 1 ? 's' : ''} bonus
                </p>
              </div>
            </div>
            <ul className="mt-4 space-y-2.5 text-[11.5px] leading-relaxed text-muted">
              <li className="flex gap-2">
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
                {bonus.cards} cartes par booster, une {guarantee} garantie.
              </li>
              <li className="flex gap-2">
                <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
                {legendPlus.toFixed(0)} % de chance par carte de faire Légendaire ou mieux, comme un ULTRA.
              </li>
              <li className="flex gap-2">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#ffd166]" />
                Gratuit : ni crédits, ni ouverture du timer.
              </li>
            </ul>
            <Link to="/packs" className={cx(btnClass('secondary', 'md'), 'mt-4 w-full justify-center')}>
              <Gift className="h-4 w-4" /> Ouvrir mes boosters bonus
            </Link>
          </Panel>

          <Panel title="Comment ça marche">
            <ul className="space-y-2.5 text-[11.5px] leading-relaxed text-muted">
              <Rule index="01">Les quotidiennes sont courtes : une seule session suffit.</Rule>
              <Rule index="02">Les hebdomadaires demandent plusieurs sessions et paient 2 ou 3 boosters.</Rule>
              <Rule index="03">La progression se remet à zéro à minuit, et le lundi à minuit.</Rule>
              <Rule index="04">Les missions arrivent toutes seules : la progression est calculée depuis vos statistiques.</Rule>
            </ul>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function MissionRow({
  scope,
  template,
  period,
  state,
  onClaim,
}: {
  scope: MissionScope;
  template: MissionTemplate;
  period: MissionPeriodState;
  state: GameState;
  onClaim: (scope: MissionScope, mission: MissionTemplate) => void;
}) {
  const value = missionValue(period, template, state.stats);
  const done = value >= template.target;
  const claimed = missionClaimed(period, template);
  const Icon = claimed ? Check : done ? Gift : scope === 'daily' ? CalendarDays : CalendarRange;

  return (
    <article
      className={cx(
        'rounded-xl border p-3.5 transition',
        claimed
          ? 'border-[#47d16c]/20 bg-[#47d16c]/[0.035]'
          : done
            ? 'border-[#ffcc4d]/25 bg-[#ffcc4d]/[0.045]'
            : 'border-white/[0.06] bg-white/[0.02]',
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
              {template.title}
            </h3>
            <span
              className={cx(
                'shrink-0 font-mono text-[8px] uppercase tracking-[0.12em]',
                claimed ? 'text-[#86e79e]' : done ? 'text-[#ffcc4d]' : 'text-[#5f6774]',
              )}
            >
              {claimed ? 'Récupérée' : done ? 'Prête' : scope === 'daily' ? 'Du jour' : 'De la semaine'}
            </span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-[#8b93a1]">{template.description}</p>
          <div className="mt-2.5 flex items-center gap-2">
            <ProgressBar value={value / template.target} tone={done ? 'gold' : 'red'} className="flex-1" />
            <span className={cx('num shrink-0 text-[10px]', done ? 'text-[#86e79e]' : 'text-white/55')}>
              {formatNumber(Math.min(template.target, value))}/{formatNumber(template.target)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
            <span
              className={cx(
                'inline-flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em]',
                claimed ? 'text-[#86e79e]' : done ? 'text-[#ffcc4d]' : 'text-[#6f7887]',
              )}
            >
              <Gift className="h-3 w-3" /> {rewardLabel(template.reward)}
            </span>
            {claimed ? (
              <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#47d16c]/75">Bonus reçu</span>
            ) : done ? (
              <Button
                variant="gold"
                size="sm"
                className="px-2.5 text-[11px]"
                onClick={() => onClaim(scope, template)}
                aria-label={`Récupérer ${rewardLabel(template.reward)} pour ${template.title}`}
              >
                <Gift className="h-3 w-3" /> Récupérer
              </Button>
            ) : (
              <span className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#565e6b]">En cours</span>
            )}
          </div>
        </div>
      </div>
    </article>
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
