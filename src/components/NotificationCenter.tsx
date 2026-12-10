import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Coins, Package, Smartphone, Sparkles, Tag } from 'lucide-react';
import { useGame } from '../hooks/useGame';
import { gameStore } from '../services/game';
import { unreadNotifications } from '../services/notifications';
import {
  devicePermission,
  enableDeviceNotifications,
  showDeviceNotification,
  type DevicePermission,
} from '../services/deviceNotifications';
import type { AppNotification } from '../services/gameTypes';
import { timeAgo } from '../utils/format';
import { cx } from './ui';

const KIND_ICON = {
  update: Sparkles,
  'packs-full': Package,
  'market-watch': Tag,
  sale: Coins,
} as const;

/**
 * In-app notification centre. Messages are part of the save (no server, no
 * push), opened from the header bell and marked read as they are consulted.
 */
export function NotificationCenter() {
  const { state } = useGame();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [permission, setPermission] = useState<DevicePermission>(() => devicePermission());
  const rootRef = useRef<HTMLDivElement>(null);
  const seenRef = useRef<Set<string> | null>(null);
  const unread = unreadNotifications(state);

  // First snapshot is the baseline: saved messages never replay on reload.
  // Every message created after that also goes to the phone's notification tray.
  useEffect(() => {
    if (seenRef.current === null) {
      seenRef.current = new Set(state.notifications.map((entry) => entry.id));
      return;
    }
    const seen = seenRef.current;
    const fresh = state.notifications.filter((entry) => !seen.has(entry.id) && !entry.read);
    for (const entry of state.notifications) seen.add(entry.id);
    if (fresh.length === 0 || devicePermission() !== 'granted') return;
    for (const entry of fresh.slice(0, 3)) {
      void showDeviceNotification({
        title: entry.title,
        body: entry.body,
        tag: entry.id,
        url:
          entry.kind === 'update'
            ? 'changelog'
            : entry.kind === 'sale'
              ? 'market'
              : entry.kind === 'market-watch' && entry.cardId
                ? `card/${entry.cardId}`
                : 'packs',
      });
    }
  }, [state.notifications]);

  const activateDevice = async () => {
    const result = await enableDeviceNotifications();
    setPermission(result);
    if (result === 'granted') {
      // A first message proves the setup works right away.
      void showDeviceNotification({
        title: 'Notifications activées',
        body: 'F1 LEGENDS vous prévient ici pour les mises à jour, la réserve pleine, les ventes de vos cartes et les cartes surveillées.',
        tag: 'device-ready',
      });
    }
  };

  useEffect(() => {
    if (!open) return;
    // The browser permission can change in the settings while the game stays open.
    setPermission(devicePermission());
    const onPointer = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openNotification = (notification: AppNotification) => {
    if (!notification.read) gameStore.markNotificationRead(notification.id);
    setOpen(false);
    if (notification.kind === 'update') {
      navigate('/changelog');
      return;
    }
    if (notification.kind === 'market-watch' && notification.cardId) {
      navigate(`/card/${notification.cardId}`);
      return;
    }
    if (notification.kind === 'sale') {
      navigate('/market');
      return;
    }
    navigate('/packs');
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label={unread > 0 ? `Notifications, ${unread} non lue${unread > 1 ? 's' : ''}` : 'Notifications'}
        aria-expanded={open}
        aria-haspopup="dialog"
        className={cx(
          'focus-ring relative flex h-8 w-8 items-center justify-center rounded-lg border transition',
          open
            ? 'border-[#ffcc4d]/40 bg-[#ffcc4d]/10 text-[#ffe0a3]'
            : 'border-white/[0.07] bg-white/[0.03] text-[#c3c9d6] hover:text-white',
        )}
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full border border-[#0b0e14] bg-[#ffcc4d] px-1 font-mono text-[8px] font-bold leading-none text-[#1c1400]">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.99 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Notifications"
            className="absolute right-0 top-full z-[80] mt-2 w-[min(360px,calc(100vw-1.5rem))] overflow-hidden rounded-xl border border-white/10 bg-[#0b0e14] shadow-[0_24px_70px_-12px_rgba(0,0,0,0.9)]"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] px-3.5 py-3">
              <div>
                <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#6f7887]">Centre de messages</p>
                <p className="display mt-0.5 text-[15px] uppercase leading-none text-white">Notifications</p>
              </div>
              <button
                type="button"
                onClick={() => gameStore.markAllNotificationsRead()}
                disabled={unread === 0}
                className="focus-ring inline-flex h-7 items-center gap-1 rounded-md px-2 font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#8b93a1] transition hover:bg-white/[0.05] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckCheck className="h-3 w-3" /> Tout lire
              </button>
            </div>

            {state.notifications.length === 0 ? (
              <div className="px-4 py-9 text-center">
                <Bell className="mx-auto h-5 w-5 text-[#3f4653]" />
                <p className="mt-2 text-[12px] text-[#8b93a1]">Aucune notification pour le moment.</p>
                <p className="mt-1 text-[10.5px] text-[#5f6774]">
                  Les mises à jour, la réserve de boosters, les ventes de vos cartes et les alertes du marché apparaîtront ici.
                </p>
              </div>
            ) : (
              <div className="max-h-[min(58vh,400px)] divide-y divide-white/[0.05] overflow-y-auto">
                {state.notifications.map((notification) => {
                  const Icon = KIND_ICON[notification.kind];
                  return (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => openNotification(notification)}
                      className={cx(
                        'flex w-full items-start gap-3 px-3.5 py-3 text-left transition hover:bg-white/[0.045]',
                        !notification.read && 'bg-[#ffcc4d]/[0.045]',
                      )}
                    >
                      <span
                        className={cx(
                          'mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border',
                          notification.kind === 'update'
                            ? 'border-[#3d8bff]/25 bg-[#3d8bff]/10 text-[#8dbcff]'
                            : notification.kind === 'sale'
                              ? 'border-[#47d16c]/25 bg-[#47d16c]/10 text-[#9ff0b8]'
                              : 'border-[#ffcc4d]/25 bg-[#ffcc4d]/10 text-[#ffcc4d]',
                        )}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-start justify-between gap-2">
                          <span
                            className={cx(
                              'text-[12px] font-medium leading-snug',
                              notification.read ? 'text-[#aab2c0]' : 'text-white',
                            )}
                          >
                            {notification.title}
                          </span>
                          {!notification.read && (
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#ffcc4d]" aria-label="Non lue" />
                          )}
                        </span>
                        <span className="mt-1 line-clamp-3 block text-[11px] leading-snug text-[#8b93a1]">
                          {notification.body}
                        </span>
                        <span className="mt-1.5 block font-mono text-[8px] uppercase tracking-[0.1em] text-[#5f6774]">
                          {timeAgo(notification.at)}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="border-t border-white/[0.06] px-3.5 py-2.5">
              {permission === 'granted' ? (
                <p className="flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.12em] text-[#47d16c]">
                  <Smartphone className="h-3 w-3 shrink-0" /> Notifications du téléphone activées
                </p>
              ) : permission === 'denied' ? (
                <p className="font-mono text-[8px] uppercase leading-relaxed tracking-[0.12em] text-[#8b93a1]">
                  Notifications bloquées : autorisez-les dans votre navigateur
                </p>
              ) : permission === 'unsupported' ? (
                <p className="font-mono text-[8px] uppercase leading-relaxed tracking-[0.12em] text-[#5f6774]">
                  Ce navigateur ne gère pas les notifications du téléphone
                </p>
              ) : (
                <button
                  type="button"
                  onClick={() => void activateDevice()}
                  className="focus-ring flex w-full items-center justify-center gap-2 rounded-lg border border-[#47d16c]/30 bg-[#47d16c]/10 px-3 py-2 text-[11px] font-medium text-[#9ff0b8] transition hover:bg-[#47d16c]/15"
                >
                  <Smartphone className="h-3.5 w-3.5" /> Recevoir sur mon téléphone
                </button>
              )}
            </div>

            <p className="border-t border-white/[0.06] px-3.5 py-2 font-mono text-[8px] uppercase tracking-[0.12em] text-[#4f5764]">
              Conservées dans votre sauvegarde locale
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
