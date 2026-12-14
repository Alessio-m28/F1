import type { MissionMetric } from '../services/gameTypes';

/**
 * Weekend Grand Prix: a three-stage event that runs from Monday to Sunday and
 * resets itself every week. Each stage watches one saved counter, so progress
 * never has to be written by hand: the same actions feed missions and the GP.
 */

export type WeekendStageId = 'essais' | 'sprint' | 'course';

export type WeekendReward =
  | { kind: 'credits'; credits: number }
  | { kind: 'pack'; packs: number }
  | { kind: 'card' };

export interface WeekendStageDef {
  id: WeekendStageId;
  /** "Manche 1", "Manche 2", "Manche 3". */
  round: string;
  name: string;
  goal: string;
  metric: MissionMetric;
  target: number;
  unit: string;
  /** Points added to the leaderboard when the stage is finished. */
  points: number;
  reward: WeekendReward;
  color: string;
  hint: string;
}

export const WEEKEND_STAGES: WeekendStageDef[] = [
  {
    id: 'essais',
    round: 'Manche 1',
    name: 'Essais libres',
    goal: 'Ouvrez 2 boosters',
    metric: 'packsOpened',
    target: 2,
    unit: 'boosters',
    points: 20,
    reward: { kind: 'credits', credits: 3000 },
    color: '#8dbcff',
    hint: 'Le Classique compte, comme l’ULTRA et les boosters bonus.',
  },
  {
    id: 'sprint',
    round: 'Manche 2',
    name: 'Sprint',
    goal: 'Vendez 2 cartes au marché',
    metric: 'sales',
    target: 2,
    unit: 'ventes',
    points: 35,
    reward: { kind: 'pack', packs: 1 },
    color: '#ffcc4d',
    hint: 'Une carte vendue à un collectionneur compte.',
  },
  {
    id: 'course',
    round: 'Manche 3',
    name: 'Course',
    goal: 'Dépensez 5 000 F1C',
    metric: 'creditsSpent',
    target: 5000,
    unit: 'F1C',
    points: 60,
    reward: { kind: 'card' },
    color: '#e10600',
    hint: 'Achats au marché, enchères et boosters ULTRA comptent.',
  },
];

export const WEEKEND_STAGE_BY_ID = new Map(WEEKEND_STAGES.map((stage) => [stage.id, stage]));

export const WEEKEND_MAX_POINTS = WEEKEND_STAGES.reduce((total, stage) => total + stage.points, 0);
