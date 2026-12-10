import { hashString, seededRandom } from '../utils/format';
import type {
  GameState,
  MissionMetric,
  MissionPeriodState,
  MissionScope,
  MissionState,
  PlayerStats,
} from './gameTypes';

/**
 * Daily and weekly missions.
 *
 * Missions are pure views over the saved player counters: each period stores
 * the counter values captured when it started, and progress is the difference.
 * A save import therefore never rewrites progress, and the missions roll over
 * on local midnight (daily) or Monday midnight (weekly).
 */

export interface MissionTemplate {
  id: string;
  scope: MissionScope;
  title: string;
  description: string;
  metric: MissionMetric;
  target: number;
  /** Bonus boosters given when the mission is claimed. */
  reward: number;
  /** Short unit shown next to the progress, e.g. `boosters`. */
  unit: string;
}

export const DAILY_MISSION_COUNT = 3;
export const WEEKLY_MISSION_COUNT = 3;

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

/**
 * Daily missions stay short: one short session covers them. Weekly missions
 * ask for several sessions and pay two or three bonus boosters.
 */
export const MISSION_TEMPLATES: MissionTemplate[] = [
  {
    id: 'daily-open-3',
    scope: 'daily',
    title: 'Trois au stand',
    description: 'Ouvrez 3 boosters.',
    metric: 'packsOpened',
    target: 3,
    reward: 1,
    unit: 'boosters',
  },
  {
    id: 'daily-cards-15',
    scope: 'daily',
    title: 'Moisson du jour',
    description: 'Obtenez 15 cartes.',
    metric: 'cardsObtained',
    target: 15,
    reward: 1,
    unit: 'cartes',
  },
  {
    id: 'daily-sales-2',
    scope: 'daily',
    title: 'Au marché',
    description: 'Vendez 2 cartes.',
    metric: 'sales',
    target: 2,
    reward: 1,
    unit: 'ventes',
  },
  {
    id: 'daily-buys-2',
    scope: 'daily',
    title: 'Bons achats',
    description: 'Achetez 2 cartes sur le marché.',
    metric: 'purchases',
    target: 2,
    reward: 1,
    unit: 'achats',
  },
  {
    id: 'daily-bid-1',
    scope: 'daily',
    title: 'Offre sur la table',
    description: 'Placez 1 offre dans une enchère.',
    metric: 'bidsPlaced',
    target: 1,
    reward: 1,
    unit: 'offres',
  },
  {
    id: 'daily-earn-1500',
    scope: 'daily',
    title: 'Caisse du jour',
    description: 'Gagnez 1 500 F1C.',
    metric: 'creditsEarned',
    target: 1500,
    reward: 1,
    unit: 'F1C',
  },
  {
    id: 'weekly-open-25',
    scope: 'weekly',
    title: 'Marathon du stand',
    description: 'Ouvrez 25 boosters.',
    metric: 'packsOpened',
    target: 25,
    reward: 3,
    unit: 'boosters',
  },
  {
    id: 'weekly-cards-100',
    scope: 'weekly',
    title: 'Cent cartes',
    description: 'Obtenez 100 cartes.',
    metric: 'cardsObtained',
    target: 100,
    reward: 3,
    unit: 'cartes',
  },
  {
    id: 'weekly-sales-15',
    scope: 'weekly',
    title: 'Marché florissant',
    description: 'Vendez 15 cartes.',
    metric: 'sales',
    target: 15,
    reward: 2,
    unit: 'ventes',
  },
  {
    id: 'weekly-buys-15',
    scope: 'weekly',
    title: 'Gros client',
    description: 'Achetez 15 cartes sur le marché.',
    metric: 'purchases',
    target: 15,
    reward: 2,
    unit: 'achats',
  },
  {
    id: 'weekly-trades-5',
    scope: 'weekly',
    title: 'Négociateur',
    description: 'Finalisez 5 échanges.',
    metric: 'tradesCompleted',
    target: 5,
    reward: 3,
    unit: 'échanges',
  },
  {
    id: 'weekly-auctions-3',
    scope: 'weekly',
    title: 'Chasseur de lots',
    description: 'Remportez 3 enchères.',
    metric: 'auctionsWon',
    target: 3,
    reward: 3,
    unit: 'enchères',
  },
  {
    id: 'weekly-earn-25000',
    scope: 'weekly',
    title: 'Grosse caisse',
    description: 'Gagnez 25 000 F1C.',
    metric: 'creditsEarned',
    target: 25000,
    reward: 3,
    unit: 'F1C',
  },
  {
    id: 'weekly-spend-20000',
    scope: 'weekly',
    title: 'Dépense de la semaine',
    description: 'Dépensez 20 000 F1C.',
    metric: 'creditsSpent',
    target: 20000,
    reward: 2,
    unit: 'F1C',
  },
];

export const MISSION_BY_ID = new Map(MISSION_TEMPLATES.map((mission) => [mission.id, mission]));

const pad = (value: number): string => String(value).padStart(2, '0');

/** Local calendar day, e.g. `2026-12-10`. */
export function dailyKey(now: number): string {
  const date = new Date(now);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Monday of the local week, e.g. `W-2026-12-07`. */
export function weeklyKey(now: number): string {
  const date = new Date(now);
  const offset = (date.getDay() + 6) % 7;
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset);
  return `W-${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
}

/** Local midnight that ends the current period. */
export function nextResetAt(scope: MissionScope, now: number): number {
  const date = new Date(now);
  if (scope === 'daily') {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime();
  }
  const offset = (date.getDay() + 6) % 7;
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - offset + 7).getTime();
}

function baselineFor(stats: PlayerStats): Record<MissionMetric, number> {
  const baseline = {} as Record<MissionMetric, number>;
  for (const metric of METRICS) baseline[metric] = Math.max(0, Math.floor(stats[metric] ?? 0));
  return baseline;
}

/** Three different missions per period, picked from the period key itself. */
export function missionTemplatesFor(scope: MissionScope, key: string): MissionTemplate[] {
  const pool = MISSION_TEMPLATES.filter((mission) => mission.scope === scope);
  const rng = seededRandom(hashString(`missions:${scope}:${key}`));
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, scope === 'daily' ? DAILY_MISSION_COUNT : WEEKLY_MISSION_COUNT);
}

export function createPeriod(
  scope: MissionScope,
  stats: PlayerStats,
  now: number,
): MissionPeriodState {
  const key = scope === 'daily' ? dailyKey(now) : weeklyKey(now);
  return {
    key,
    startedAt: now,
    baseline: baselineFor(stats),
    ids: missionTemplatesFor(scope, key).map((mission) => mission.id),
    claimed: [],
  };
}

/** Progress of one mission in `0..target`. */
export function missionValue(period: MissionPeriodState, mission: MissionTemplate, stats: PlayerStats): number {
  const start = period.baseline[mission.metric] ?? 0;
  const current = Math.max(0, Math.floor(stats[mission.metric] ?? 0));
  return Math.max(0, Math.min(mission.target, current - start));
}

export function missionDone(period: MissionPeriodState, mission: MissionTemplate, stats: PlayerStats): boolean {
  return missionValue(period, mission, stats) >= mission.target;
}

export function missionClaimed(period: MissionPeriodState, mission: MissionTemplate): boolean {
  return period.claimed.includes(mission.id);
}

export function periodMissions(period: MissionPeriodState): MissionTemplate[] {
  return period.ids
    .map((id) => MISSION_BY_ID.get(id))
    .filter((mission): mission is MissionTemplate => Boolean(mission));
}

/** Missions of the current period that are done and not claimed yet. */
export function claimableMissions(state: GameState): MissionTemplate[] {
  const result: MissionTemplate[] = [];
  for (const scope of ['daily', 'weekly'] as MissionScope[]) {
    const period = state.missions[scope];
    for (const mission of periodMissions(period)) {
      if (missionClaimed(period, mission)) continue;
      if (missionDone(period, mission, state.stats)) result.push(mission);
    }
  }
  return result;
}

/** Rebuilds the periods whose key changed; returns the same object otherwise. */
export function rollMissions(missions: MissionState, stats: PlayerStats, now: number): MissionState {
  const daily = missions.daily?.key === dailyKey(now) ? missions.daily : createPeriod('daily', stats, now);
  const weekly = missions.weekly?.key === weeklyKey(now) ? missions.weekly : createPeriod('weekly', stats, now);
  if (daily === missions.daily && weekly === missions.weekly) return missions;
  return { ...missions, daily, weekly };
}

export function withMissions(state: GameState, now: number): GameState {
  const missions = rollMissions(state.missions, state.stats, now);
  return missions === state.missions ? state : { ...state, missions };
}

/** Repair an imported save: keep valid periods, rebuild the others. */
export function sanitizeMissions(input: unknown, stats: PlayerStats, now: number): MissionState {
  const raw = (input ?? {}) as Partial<MissionState>;
  const bonusPacks = Number.isFinite(raw.bonusPacks)
    ? Math.max(0, Math.min(999, Math.floor(Number(raw.bonusPacks))))
    : 0;

  const clean = (scope: MissionScope): MissionPeriodState => {
    const expectedKey = scope === 'daily' ? dailyKey(now) : weeklyKey(now);
    const period = raw[scope];
    if (!period || period.key !== expectedKey) return createPeriod(scope, stats, now);
    const ids = periodMissions({
      key: period.key,
      startedAt: 0,
      baseline: baselineFor(stats),
      ids: Array.isArray(period.ids) ? period.ids : [],
      claimed: [],
    })
      .filter((mission) => mission.scope === scope)
      .map((mission) => mission.id);
    const allowed = new Set(ids);
    const baseline = {} as Record<MissionMetric, number>;
    for (const metric of METRICS) {
      const value = Number(period.baseline?.[metric]);
      baseline[metric] = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
    }
    return {
      key: period.key,
      startedAt: Number.isFinite(period.startedAt) ? Number(period.startedAt) : now,
      baseline,
      ids,
      claimed: Array.from(new Set((Array.isArray(period.claimed) ? period.claimed : []).filter((id) => allowed.has(id)))),
    };
  };

  return { bonusPacks, daily: clean('daily'), weekly: clean('weekly') };
}

/** Human wording of a reward, e.g. `2 boosters bonus`. */
export function rewardLabel(reward: number): string {
  return `${reward} booster${reward > 1 ? 's' : ''} bonus`;
}
