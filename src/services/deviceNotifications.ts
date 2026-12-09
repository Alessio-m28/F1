/**
 * Phone notifications.
 *
 * Messages are displayed by the service worker (public/sw.js), so they land in
 * the operating system tray like a native app. The game has no push server: a
 * message is shown at the moment the game creates it, with the tab open or in
 * the background. On iOS the site must first be added to the home screen.
 */

export type DevicePermission = 'unsupported' | 'default' | 'granted' | 'denied';

const BASE = import.meta.env.BASE_URL;
const ICON = `${BASE}icons/icon-192.png`;

export function devicePermission(): DevicePermission {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission;
}

async function activeRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null;
  try {
    return await Promise.race([
      navigator.serviceWorker.ready,
      new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 3500)),
    ]);
  } catch {
    return null;
  }
}

/**
 * Ask the browser for permission. Call it from a click or tap: browsers reject
 * permission prompts that have no user gesture behind them.
 */
export async function enableDeviceNotifications(): Promise<DevicePermission> {
  if (devicePermission() === 'unsupported') return 'unsupported';
  try {
    if (Notification.permission === 'denied') return 'denied';
    if (Notification.permission === 'default') {
      const result = await Notification.requestPermission();
      if (result !== 'granted') return result;
    }
    await activeRegistration();
    return 'granted';
  } catch {
    return devicePermission();
  }
}

export interface DeviceNotificationInput {
  title: string;
  body: string;
  /** Same tag replaces the previous message instead of stacking a duplicate. */
  tag?: string;
  /** In-app path opened when the notification is tapped, e.g. `packs`. */
  url?: string;
}

export async function showDeviceNotification(input: DeviceNotificationInput): Promise<boolean> {
  if (devicePermission() !== 'granted') return false;
  const options: NotificationOptions = {
    body: input.body,
    icon: ICON,
    badge: ICON,
    tag: input.tag,
    // Hash routing: the service worker must open `#/packs`, not `/packs`.
    data: { url: input.url ? `${BASE}#/${input.url.replace(/^\/+/, '')}` : BASE },
  };
  try {
    const registration = await activeRegistration();
    if (registration) {
      await registration.showNotification(input.title, options);
      return true;
    }
    new Notification(input.title, options);
    return true;
  } catch {
    return false;
  }
}
