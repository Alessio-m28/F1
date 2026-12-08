import type { PaddockActivityInput } from './paddock';

type Listener = (activity: PaddockActivityInput) => void;

const listeners = new Set<Listener>();

/**
 * Small local event bus used by game screens to broadcast a newly earned card
 * without importing the Paddock UI. The Paddock provider owns the actual
 * connection; when nobody listens, publishing is a harmless no-op.
 */
export function publishPaddockActivity(activity: PaddockActivityInput): void {
  for (const listener of listeners) {
    try {
      listener(activity);
    } catch {
      /* a broken listener must never break the game */
    }
  }
}

export function subscribePaddockActivity(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
