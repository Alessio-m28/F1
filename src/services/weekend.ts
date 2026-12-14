import { CATALOG } from '../data/catalog';
import { circuits } from '../data/circuits';
import type { CardDef, Circuit } from '../data/types';
import { WEEKEND_STAGES, type WeekendStageDef } from '../data/weekend';
import { hashString, seededRandom } from '../utils/format';
import type { GameState, MissionMetric, PlayerStats, WeekendState } from './gameTypes';
import { nextResetAt, weeklyKey } from './missions';

/**
 * Weekend Grand Prix.
 *
 * The event is a pure view over the saved player counters, like missions: each
 * week stores the counter values at its start, and a stage advances with the
 * difference. It rolls over on Monday at local midnight, and the circuit and
 * the rivals' scores come from the week key, so the same week always plays out
 * the same way on every device.
 */

export const WEEKEND_MS = 7 * 24 * 3600_000;

const METRICS: MissionMetric[] = [
  'packsOpened',
  'cardsObtained',
  'sales',
  'purchases',
  'tradesCompleted',
  'auctionsWon',
  'bidsPlaced',
  'creditsEarned',
  'creditsSpent',
];

/** `GP-W-2026-12-07`: the Monday of the week. */
export function weekendKey(now = Date.now()): string {
  return `GP-${weeklyKey(now)}`;
}

export function weekendStart(now = Date.now()): number {
  return nextResetAt('weekly', now) - WEEKEND_MS;
}

export function weekendEnd(now = Date.now()): number {
  return nextResetAt('weekly', now);
}

/** Circuit of the week, drawn from the catalogue with the week seed. */
export function weekendCircuit(now = Date.now()): Circuit {
  const rng = seededRandom(hashString(`gp-circuit:${weekendKey(now)}`));
  return circuits[Math.floor(rng() * circuits.length)];
}

/** The card offered by the last stage: a Signature finish on a top rarity. */
export function weekendCard(now = Date.now()): CardDef {
  const pool = CATALOG.filter(
    (card) =>
      card.category !== 'meme' &&
      (card.rarity === 'iconic' || card.rarity === 'mythic' || card.rarity === 'legendary'),
  );
  const rng = seededRandom(hashString(`gp-card:${weekendKey(now)}`));
  return pool[Math.floor(rng() * pool.length)] ?? CATALOG[0];
}

function baselineFor(stats: PlayerStats): Record<MissionMetric, number> {
  const baseline = {} as Record<MissionMetric, number>;
  for (const metric of METRICS) baseline[metric] = Math.max(0, Math.floor(stats[metric] ?? 0));
  return baseline;
}

export function createWeekend(stats: PlayerStats, now = Date.now()): WeekendState {
  return { key: weekendKey(now), startedAt: now, baseline: baselineFor(stats), claimed: [] };
}

/** Progress of one stage, clamped to its target. */
export function stageValue(state: GameState, stage: WeekendStageDef): number {
  const start = state.weekend.baseline[stage.metric] ?? 0;
  const current = Math.max(0, Math.floor(state.stats[stage.metric] ?? 0));
  return Math.max(0, Math.min(stage.target, current - start));
}

export function stageDone(state: GameState, stage: WeekendStageDef): boolean {
  return stageValue(state, stage) >= stage.target;
}

export function stageClaimed(state: GameState, stage: WeekendStageDef): boolean {
  return state.weekend.claimed.includes(stage.id);
}

export function stageReady(state: GameState, stage: WeekendStageDef): boolean {
  return stageDone(state, stage) && !stageClaimed(state, stage);
}

/** GP points: each stage pays in proportion to its progress. */
export function weekendPoints(state: GameState): number {
  return WEEKEND_STAGES.reduce((total, stage) => {
    const ratio = stageValue(state, stage) / stage.target;
    return total + Math.round(stage.points * Math.min(1, Math.max(0, ratio)));
  }, 0);
}

export function claimableWeekendCount(state: GameState): number {
  return WEEKEND_STAGES.filter((stage) => stageReady(state, stage)).length;
}

export interface WeekendRankEntry {
  id: string;
  name: string;
  color: string;
  points: number;
  position: number;
  isPlayer: boolean;
}

/**
 * Local leaderboard: the player against the ten collectors of the world.
 * A rival's score is fixed for the week and grows as the week goes on, so a
 * player who races early sees a moving target instead of a final table.
 */
export function weekendRanking(state: GameState, now = Date.now()): WeekendRankEntry[] {
  const start = weekendStart(now);
  const elapsed = Math.min(1, Math.max(0, (now - start) / WEEKEND_MS));
  const pace = 0.3 + 0.7 * elapsed;
  const rng = seededRandom(hashString(`gp-rivals:${weekendKey(now)}`));
  const rows = state.collectors.slice(0, 10).map((collector) => {
    const ceiling = 30 + Math.floor(rng() * 84);
    return {
      id: collector.id,
      name: collector.name,
      color: collector.color,
      points: Math.round(ceiling * pace),
      isPlayer: false,
    };
  });
  rows.push({
    id: state.playerId,
    name: state.playerName || 'Vous',
    color: '#e10600',
    points: weekendPoints(state),
    isPlayer: true,
  });
  rows.sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  return rows.map((row, index) => ({ ...row, position: index + 1 }));
}

export function weekendPlayerPosition(state: GameState, now = Date.now()): number {
  return weekendRanking(state, now).find((row) => row.isPlayer)?.position ?? 0;
}

/** Wording of a stage reward, e.g. `3 000 F1C`. */
export function weekendRewardLabel(stage: WeekendStageDef): string {
  if (stage.reward.kind === 'credits') {
    return `${stage.reward.credits.toLocaleString('fr-FR')} F1C`;
  }
  if (stage.reward.kind === 'pack') {
    return `${stage.reward.packs} booster${stage.reward.packs > 1 ? 's' : ''} bonus`;
  }
  return 'Carte exclusive, finition Signature';
}

/** Rebuild an imported save. A save from another week starts fresh. */
export function sanitizeWeekend(input: unknown, stats: PlayerStats, now = Date.now()): WeekendState {
  const raw = (input ?? {}) as Partial<WeekendState>;
  const key = weekendKey(now);
  if (raw.key !== key) return createWeekend(stats, now);
  const baseline = {} as Record<MissionMetric, number>;
  for (const metric of METRICS) {
    const value = Number(raw.baseline?.[metric]);
    baseline[metric] = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
  }
  const allowed = new Set<string>(WEEKEND_STAGES.map((stage) => stage.id));
  const claimed = (Array.isArray(raw.claimed) ? raw.claimed : []).filter(
    (id): id is string => typeof id === 'string' && allowed.has(id),
  );
  return {
    key,
    startedAt: Number.isFinite(raw.startedAt) ? Number(raw.startedAt) : now,
    baseline,
    claimed: Array.from(new Set(claimed)),
  };
}

/** Rolls the event over on Monday, and returns the same state otherwise. */
export function withWeekend(state: GameState, now = Date.now()): GameState {
  if (state.weekend?.key === weekendKey(now)) return state;
  return { ...state, weekend: createWeekend(state.stats, now) };
}
