import { CARD_BY_ID } from '../data/catalog';
import { hashString } from '../utils/format';

/**
 * A friend gift is a self-contained claim code. The sender's cards and credits
 * leave the sender's save when the code is made; the recipient adds them when
 * the code is pasted. No server, so the code itself is the transfer.
 */
export interface FriendGift {
  v: 1;
  /** Unique code id, used to refuse a second claim on the same save. */
  id: string;
  /** Sender friend code. */
  from: string;
  /** Sender display name. */
  name: string;
  /** Card ids, duplicates allowed (two copies are two cards). */
  cards: string[];
  credits: number;
  at: number;
}

export const FRIEND_GIFT_MAX_CARDS = 6;
const FRIEND_GIFT_MAX_CREDITS = 10_000_000;
const PREFIX = 'F1GIFT';

function checksum(body: string): string {
  return hashString(`gift:${body}`).toString(36).slice(0, 5).toUpperCase();
}

export function encodeFriendGift(gift: FriendGift): string {
  const body = btoa(unescape(encodeURIComponent(JSON.stringify(gift))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  return `${PREFIX}.${body}.${checksum(body)}`;
}

/** Accepts the code with stray spaces or line breaks from a copy/paste. */
export function decodeFriendGift(raw: string): FriendGift | null {
  const cleaned = raw.trim().replace(/\s+/g, '');
  const parts = cleaned.split('.');
  if (parts.length !== 3 || parts[0].toUpperCase() !== PREFIX) return null;
  const [, body, sum] = parts;
  if (checksum(body) !== sum.toUpperCase()) return null;
  try {
    const json = decodeURIComponent(escape(atob(body.replace(/-/g, '+').replace(/_/g, '/'))));
    const data = JSON.parse(json) as Partial<FriendGift>;
    if (data.v !== 1 || typeof data.id !== 'string' || typeof data.from !== 'string') return null;
    if (!Array.isArray(data.cards) || data.cards.length === 0) return null;
    if (data.cards.length > FRIEND_GIFT_MAX_CARDS) return null;
    if (!data.cards.every((id): id is string => typeof id === 'string' && CARD_BY_ID.has(id))) return null;
    const credits = Math.max(0, Math.min(FRIEND_GIFT_MAX_CREDITS, Math.round(Number(data.credits) || 0)));
    const name = typeof data.name === 'string' ? data.name.slice(0, 24) : data.from;
    const at = Number.isFinite(data.at) ? Number(data.at) : Date.now();
    return {
      v: 1,
      id: data.id.slice(0, 64),
      from: data.from.slice(0, 32),
      name,
      cards: data.cards.slice(0, FRIEND_GIFT_MAX_CARDS),
      credits,
      at,
    };
  } catch {
    return null;
  }
}
