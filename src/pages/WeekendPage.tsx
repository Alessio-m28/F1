import { Flag, Gift, Package, Sparkles, Timer, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/Layout';
import { Badge, Button, Panel, ProgressBar, btnClass, cx, useToast } from '../components/ui';
import { WEEKEND_STAGES, WEEKEND_MAX_POINTS, type WeekendStageDef } from '../data/weekend';
import { useGame, useNow } from '../hooks/useGame';
import { gameStore } from '../services/game';
import {
  claimableWeekendCount,
  stageClaimed,
  stageDone,
  stageValue,
  weekendCard,
  weekendCircuit,
  weekendEnd,
  weekendPlayerPosition,
  weekendPoints,
  weekendRanking,
  weekendRewardLabel,
} from '../services/weekend';
import { formatCredits, formatDuration } from '../utils/format';

/**
 * Weekend Grand Prix: three stages, one circuit and a local leaderboard.
 * Everything is derived from the saved counters, so the page never stores a
 * second progress value that could drift.
 */
export default function WeekendPage() {
  const { state } = useGame();
  const { push } = useToast();
  const now = useNow(1000);

  const circuit = weekendCircuit(now);
  const ranking = weekendRanking(state, now);
  const points = weekendPoints(state);
  const position = weekendPlayerPosition(state, now);
  const ready = claimableWeekendCount(state);
  const closing = Math.max(0, weekendEnd(now) - now);
  const card = weekendCard(now);
  const claimedCount = WEEKEND_STAGES.filter((stage) => stageClaimed(state, stage)).length;

  const claim = (stage: WeekendStageDef) => {
    const result = gameStore.claimWeekendStage(stage.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Récupération impossible', description: result.error });
      return;
    }
    const won = result.data;
    const description =
      won && won.credits > 0
        ? `+${formatCredits(won.credits)}.`
        : won && won.bonusPacks > 0
          ? `+${won.bonusPacks} booster${won.bonusPacks > 1 ? 's' : ''} bonus, à ouvrir dans la page Boosters.`
          : won?.card
            ? `${won.card.name}, finition Signature, ajoutée à votre collection.`
            : 'Récompense ajoutée.';
    push({ tone: 'success', title: `Manche terminée : ${stage.name}`, description });
  };

  return (
    <div>
      <PageHeader
        eyebrow="Événement de la semaine"
        title="Grand Prix du week-end"
        description={`${circuit.name}, ${circuit.country}. Trois manches, un classement et trois récompenses. Le Grand Prix change de circuit chaque lundi.`}
        actions={
          <>
            <Badge tone="red">
              <Timer className="mr-1 h-3 w-3" /> Fin dans {formatDuration(closing)}
            </Badge>
            {ready > 0 && <Badge tone="gold">{ready} manche{ready > 1 ? 's' : ''} à récupérer</Badge>}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          <Panel className="relative overflow-hidden">
            <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-racing opacity-[0.12] blur-3xl" />
            <div className="relative grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_150px]">
              <div className="min-w-0">
                <p className="font-mono text-[8.5px] uppercase tracking-[0.2em] text-racing">Circuit de la semaine</p>
                <h2 className="display mt-1.5 text-[26px] uppercase leading-none text-white sm:text-[32px]">
                  {circuit.name}
                </h2>
                <p className="mt-1.5 text-[12px] text-muted">
                  {circuit.city} · {circuit.lengthKm.toString().replace('.', ',')} km · {circuit.turns} virages
                </p>
                <div className="mt-4 grid max-w-md grid-cols-3 gap-2">
                  <Stat label="Points GP" value={`${points} / ${WEEKEND_MAX_POINTS}`} />
                  <Stat label="Classement" value={position ? `P${position}` : '—'} />
                  <Stat label="Manches" value={`${claimedCount} / ${WEEKEND_STAGES.length}`} />
                </div>
              </div>
              <div className="mx-auto w-[132px] text-white/85 sm:w-full">
                <TrackSilhouette layout={circuit.layout} />
              </div>
            </div>
          </Panel>

          <div className="grid gap-3">
            {WEEKEND_STAGES.map((stage) => {
              const value = stageValue(state, stage);
              const done = stageDone(state, stage);
              const claimed = stageClaimed(state, stage);
              const progress = value / stage.target;
              return (
                <article
                  key={stage.id}
                  className={cx(
                    'rounded-2xl border bg-[#090c12] p-4 transition-colors sm:p-5',
                    claimed ? 'border-white/10' : done ? 'border-[#ffd166]/35' : 'border-white/[0.08]',
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[8.5px] uppercase tracking-[0.18em]" style={{ color: stage.color }}>
                        {stage.round}
                      </p>
                      <h3 className="display mt-1 text-[20px] uppercase leading-none text-white">{stage.name}</h3>
                      <p className="mt-1.5 text-[12px] text-muted">{stage.goal}.</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <Badge tone="neutral">{stage.points} pts</Badge>
                      <Badge tone={stage.reward.kind === 'card' ? 'red' : stage.reward.kind === 'pack' ? 'gold' : 'blue'}>
                        {weekendRewardLabel(stage)}
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center gap-3">
                    <ProgressBar value={Math.min(1, progress)} className="flex-1" />
                    <span className="num shrink-0 font-mono text-[10.5px] text-white">
                      {value.toLocaleString('fr-FR')}
                      <span className="text-[#6f7887]"> / {stage.target.toLocaleString('fr-FR')}</span>
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[10.5px] text-[#6f7887]">{stage.hint}</p>
                    {claimed ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-[#47d16c]">
                        <Trophy className="h-3.5 w-3.5" /> Récupérée
                      </span>
                    ) : (
                      <Button
                        variant={done ? 'primary' : 'secondary'}
                        size="sm"
                        disabled={!done}
                        onClick={() => claim(stage)}
                      >
                        {done ? <Gift className="h-3.5 w-3.5" /> : <Flag className="h-3.5 w-3.5" />}
                        {done ? 'Récupérer' : 'En course'}
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <Panel
            title={
              <span className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-[#ffcc4d]" /> Classement
              </span>
            }
            subtitle={`Vous êtes ${position}${position === 1 ? 'er' : 'e'} avec ${points} points.`}
          >
            <div className="space-y-1">
              {ranking.map((row) => (
                <div
                  key={row.id}
                  className={cx(
                    'flex items-center gap-2.5 rounded-lg px-2 py-1.5',
                    row.isPlayer ? 'border border-racing/35 bg-racing/[0.09]' : 'border border-transparent',
                  )}
                >
                  <span
                    className={cx(
                      'num w-5 shrink-0 font-mono text-[10px]',
                      row.position === 1 ? 'text-[#ffd166]' : row.position <= 3 ? 'text-white' : 'text-[#6f7887]',
                    )}
                  >
                    {row.position}
                  </span>
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: row.color }} />
                  <span className={cx('min-w-0 flex-1 truncate text-[11.5px]', row.isPlayer ? 'text-white' : 'text-[#c3c9d6]')}>
                    {row.isPlayer ? `${row.name} (vous)` : row.name}
                  </span>
                  <span className="num shrink-0 font-mono text-[10.5px] text-white">{row.points}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            title={
              <span className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#8dbcff]" /> Comment jouer
              </span>
            }
          >
            <ul className="space-y-2 text-[11.5px] leading-relaxed text-muted">
              <li>Chaque manche suit une action du jeu : boosters, ventes, achats.</li>
              <li>Les points montent avec la progression, même avant la fin d’une manche.</li>
              <li>Terminez une manche, puis appuyez sur Récupérer pour toucher sa récompense.</li>
              <li>La manche 3 offre une carte exclusive, toujours avec la finition Signature.</li>
              <li>Le lundi, un nouveau circuit et de nouvelles manches remplacent ceux de la semaine.</li>
            </ul>
            <div className="mt-3 rounded-lg border border-white/[0.07] bg-white/[0.02] p-2.5">
              <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">Carte de la semaine</p>
              <p className="mt-0.5 text-[12px] text-white">{card.name}</p>
              <p className="text-[10.5px] text-[#8b93a1]">Finition Signature · manche 3</p>
            </div>
            <Link to="/packs" className={cx(btnClass('secondary', 'sm'), 'mt-3 inline-flex w-full justify-center')}>
              <Package className="h-3.5 w-3.5" /> Ouvrir un booster
            </Link>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] px-2.5 py-2">
      <p className="font-mono text-[7.5px] uppercase tracking-[0.14em] text-[#5f6774]">{label}</p>
      <p className="num mt-0.5 truncate text-[13px] font-medium text-white">{value}</p>
    </div>
  );
}

function TrackSilhouette({ layout }: { layout: string }) {
  return (
    <svg viewBox="0 0 100 100" className="h-auto w-full" aria-label="Tracé du circuit" role="img">
      <path d={layout} fill="none" stroke="#e10600" strokeWidth="6" strokeLinejoin="round" opacity="0.22" />
      <path d={layout} fill="none" stroke="#f1f5fb" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" opacity="0.9" />
    </svg>
  );
}
