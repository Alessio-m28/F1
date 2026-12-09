import type { GameState } from './gameTypes';
import type { PaddockProfile } from './paddock';

export function normalizePaddockName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '');
}

/** Bots use the same display names as the simulated collectors. */
export function collectorForPaddockBot(profile: PaddockProfile | undefined, state: GameState) {
  if (!profile) return undefined;
  const target = normalizePaddockName(profile.name);
  return state.collectors.find((collector) => normalizePaddockName(collector.name) === target);
}

export function paddockBotsWithCard(bots: PaddockProfile[], state: GameState, cardId: string) {
  return bots
    .map((bot) => ({ bot, collector: collectorForPaddockBot(bot, state) }))
    .filter(
      (entry): entry is { bot: PaddockProfile; collector: NonNullable<ReturnType<typeof collectorForPaddockBot>> } =>
        Boolean(entry.collector?.inventory.includes(cardId)),
    );
}
