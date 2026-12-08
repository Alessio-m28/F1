import { APP_VERSION, CHANGELOG } from '../data/changelog';
import { PACK_TIMER } from '../data/packs';
import { uid } from '../utils/format';
import type { AppNotification, GameState } from './gameTypes';

/**
 * Local notification triggers.
 *
 * The game has no server: saves live in each player's browser. A "broadcast"
 * therefore happens when a save is loaded or mutated — every returning player
 * gets the update notice on their first launch after a release, and the
 * 20/20 reserve notice the moment the timer fills. Messages are stored in the
 * save so they survive a reload and can be read from the bell.
 */

const MAX_NOTIFICATIONS = 40;

function push(state: GameState, notification: AppNotification): void {
  state.notifications = [notification, ...state.notifications].slice(0, MAX_NOTIFICATIONS);
}

/**
 * Adds the pending update / full-reserve messages. Returns the original state
 * when there is nothing to do so the store can skip a render and a save.
 */
export function withNotifications(state: GameState, now = Date.now()): GameState {
  const versionChanged = state.lastVersion !== APP_VERSION;
  const full = state.packs.available >= PACK_TIMER.maxAvailable;
  const needsFullNotice = full && state.packsFullNotified !== true;
  const needsFlagReset = !full && state.packsFullNotified === true;
  if (!versionChanged && !needsFullNotice && !needsFlagReset) return state;

  const next: GameState = { ...state, notifications: [...state.notifications] };

  if (versionChanged) {
    const alreadyNotified = state.notifications.some(
      (entry) => entry.kind === 'update' && entry.version === APP_VERSION,
    );
    if (!alreadyNotified) {
      const latest = CHANGELOG[0];
      push(next, {
        id: uid('ntf'),
        kind: 'update',
        title: `Mise à jour ${APP_VERSION} publiée`,
        body: latest ? `${latest.title} — ${latest.summary}` : 'Une nouvelle version du jeu est disponible.',
        at: now,
        read: false,
        version: APP_VERSION,
      });
    }
    next.lastVersion = APP_VERSION;
  }

  if (needsFullNotice) {
    push(next, {
      id: uid('ntf'),
      kind: 'packs-full',
      title: 'Réserve de boosters pleine',
      body: `Vos ${PACK_TIMER.maxAvailable} boosters gratuits sont disponibles. Ouvrez-en un pour relancer le compteur.`,
      at: now,
      read: false,
    });
    next.packsFullNotified = true;
  } else if (needsFlagReset) {
    next.packsFullNotified = false;
  }

  return next;
}

export function unreadNotifications(state: GameState): number {
  return state.notifications.reduce((total, entry) => total + (entry.read ? 0 : 1), 0);
}
