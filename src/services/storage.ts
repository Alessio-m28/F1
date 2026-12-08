import { safeJsonParse } from '../utils/format';
import type { GameState } from './gameTypes';

/**
 * Persistence layer.
 *
 * Primary save lives in IndexedDB (large collection + market history).
 * Preferences live in localStorage. Everything is local to this browser
 * profile: nothing is uploaded, and two devices never see each other's saves.
 */

const DB_NAME = 'f1-legends';
const DB_VERSION = 1;
const STORE = 'save';
const SAVE_KEY = 'game';
const PREF_KEY = 'f1l:prefs';
const BACKUP_FALLBACK_KEY = 'f1l:save-fallback';

/**
 * One connection per page. Reopening the database on every save (250 ms after
 * each action) costs a few milliseconds of main-thread work for nothing, and
 * that cost lands exactly while an animation is running.
 */
let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      dbPromise = null;
      reject(new Error('IndexedDB indisponible sur ce navigateur.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    request.onsuccess = () => {
      const db = request.result;
      // A pending deleteDatabase() must be able to close us, and a cached
      // plan for a database that no longer exists would be stale.
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      dbPromise = null;
      reject(request.error ?? new Error('Ouverture IndexedDB impossible.'));
    };
  });
  return dbPromise;
}

export async function loadSave(): Promise<GameState | null> {
  try {
    const db = await openDb();
    const value = await new Promise<GameState | null>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(SAVE_KEY);
      req.onsuccess = () => resolve((req.result as GameState | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    // The synchronous mirror is written when the page is hidden, so it is at
    // least as recent as the last IndexedDB commit. Prefer it when present.
    const raw = localStorage.getItem(BACKUP_FALLBACK_KEY);
    const mirrored = raw ? safeJsonParse<GameState>(raw) : null;
    if (mirrored) return mirrored;
    return value;
  } catch {
    const raw = localStorage.getItem(BACKUP_FALLBACK_KEY);
    return raw ? safeJsonParse<GameState>(raw) : null;
  }
}

export type StorageMode = 'indexeddb' | 'localstorage' | 'unknown';

let storageMode: StorageMode = 'unknown';

export function getStorageMode(): StorageMode {
  return storageMode;
}

export async function saveGame(state: GameState): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(state, SAVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    storageMode = 'indexeddb';
    localStorage.removeItem(BACKUP_FALLBACK_KEY);
  } catch {
    // Quota errors or private mode: fall back to localStorage so progress is
    // never silently lost. Large collections may exceed the quota; the caller
    // surfaces the error to the user.
    localStorage.setItem(BACKUP_FALLBACK_KEY, JSON.stringify(state));
    storageMode = 'localstorage';
  }
}

/**
 * Synchronous snapshot written when the page is hidden. IndexedDB writes are
 * asynchronous and may not finish before a tab is frozen, so this mirror is
 * what guarantees the very last action survives a close/reopen.
 */
export function saveGameMirror(state: GameState): void {
  try {
    localStorage.setItem(BACKUP_FALLBACK_KEY, JSON.stringify(state));
  } catch {
    /* Quota exceeded: IndexedDB remains the primary store. */
  }
}

export async function clearSave(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(SAVE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* ignore */
  }
  localStorage.removeItem(BACKUP_FALLBACK_KEY);
}

/* ---------------------------------------------------------------- preferences */

export interface Prefs {
  reduceMotion: boolean;
  /** Disables decorative particle fields (boosters, cards, celebrations). */
  reduceParticles: boolean;
  /** Disables full-screen flashes and hard brightness hits. */
  reduceFlash: boolean;
  /** Slows down or removes camera-like push-ins, zooms and parallax. */
  reduceCamera: boolean;
  holoIntensity: number;
  confirmPurchases: boolean;
  showValues: boolean;
  defaultSort: 'recent' | 'value-desc' | 'value-asc' | 'rarity' | 'name';
  collectionView: 'grid' | 'album';
  /** Bumped when a default changes and saved prefs need a one-time upgrade. */
  version?: number;
}

export const DEFAULT_PREFS: Prefs = {
  reduceMotion: false,
  reduceParticles: false,
  reduceFlash: false,
  reduceCamera: false,
  holoIntensity: 1,
  confirmPurchases: true,
  showValues: true,
  defaultSort: 'rarity',
  collectionView: 'grid',
  version: 3,
};

export function loadPrefs(): Prefs {
  const raw = localStorage.getItem(PREF_KEY);
  const parsed = raw ? safeJsonParse<Partial<Prefs>>(raw) : null;
  const merged: Prefs = { ...DEFAULT_PREFS, ...(parsed ?? {}) };
  // v2: the collection now opens on the rarest cards first.
  if ((parsed?.version ?? 1) < 2 && merged.defaultSort === 'recent') merged.defaultSort = 'rarity';
  // v3: the effects toggles arrived. Older saves simply inherit the defaults.
  if ((parsed?.version ?? 1) < 3) {
    merged.reduceParticles = merged.reduceParticles ?? false;
    merged.reduceFlash = merged.reduceFlash ?? false;
    merged.reduceCamera = merged.reduceCamera ?? false;
  }
  merged.version = DEFAULT_PREFS.version;
  return merged;
}

export function savePrefs(prefs: Prefs): void {
  localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
}
