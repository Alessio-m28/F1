import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Package, Sparkles } from 'lucide-react';
import { useGame } from '../hooks/useGame';
import { gameStore } from '../services/game';
import { unreadNotifications } from '../services/notifications';
import type { AppNotification } from '../services/gameTypes';
import { timeAgo } from '../utils/format';
import { cx } from './ui';

const KIND_ICON = {
  update: Sparkles,
  'packs-full': Package,
} as const;

/**
 * In-app notification centre. Messages are part of the save (no server, no
 * push), opened from the header bell and marked read as they are consulted.
 */
export function NotificationCenter() {
  const { state } = useGame();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const unread = unreadNotifications(state);

  useEffect(() => {
    if (!open) return;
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
    navigate(notification.kind === 'update' ? '/changelog' : '/packs');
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
                  Les mises à jour et la réserve de boosters apparaîtront ici.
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

            <p className="border-t border-white/[0.06] px-3.5 py-2 font-mono text-[8px] uppercase tracking-[0.12em] text-[#4f5764]">
              Conservées dans votre sauvegarde locale
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
