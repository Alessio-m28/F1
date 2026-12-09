import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DataConnection, Peer as PeerInstance } from 'peerjs';
import { useGame } from './useGame';
import {
  PADDOCK_HOST_ID,
  PADDOCK_MAX_GUESTS,
  buildPaddockProfile,
  cleanPaddockText,
  sanitizePaddockProfile,
  type PaddockActivityInput,
  type PaddockClientMessage,
  type PaddockHostMessage,
  type PaddockProfile,
  type PaddockRole,
  type PaddockSnapshot,
  type PaddockStatus,
} from '../services/paddock';
import { PaddockRoom, sanitizeActivityInput, sanitizeMessageText } from '../services/paddockRoom';

export interface PaddockApi {
  snapshot: PaddockSnapshot | null;
  status: PaddockStatus;
  role: PaddockRole;
  error: string | null;
  selfId: string;
  sendMessage: (text: string, replyToId?: string) => boolean;
  setTyping: (typing: boolean) => void;
  publishActivity: (activity: PaddockActivityInput) => void;
  retry: () => void;
}

const PEER_OPTIONS = {
  debug: 0,
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:global.stun.twilio.com:3478' },
    ],
  },
};

function parseClientMessage(raw: unknown): PaddockClientMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  switch (data.type) {
    case 'hello':
      return { type: 'hello', profile: data.profile as PaddockProfile };
    case 'profile':
      return { type: 'profile', profile: data.profile as PaddockProfile };
    case 'chat':
      return typeof data.text === 'string'
        ? {
            type: 'chat',
            text: data.text,
            replyToId: typeof data.replyToId === 'string' ? data.replyToId.slice(0, 64) : undefined,
          }
        : null;
    case 'typing':
      return typeof data.typing === 'boolean' ? { type: 'typing', typing: data.typing } : null;
    case 'activity':
      return { type: 'activity', activity: data.activity as PaddockActivityInput };
    case 'ping':
      return { type: 'ping' };
    default:
      return null;
  }
}

function parseHostMessage(raw: unknown): PaddockHostMessage | null {
  if (!raw || typeof raw !== 'object') return null;
  const data = raw as Record<string, unknown>;
  switch (data.type) {
    case 'welcome':
      if (typeof data.youId !== 'string' || !isSnapshot(data.snapshot)) return null;
      return { type: 'welcome', youId: data.youId, snapshot: data.snapshot };
    case 'snapshot':
      return isSnapshot(data.snapshot) ? { type: 'snapshot', snapshot: data.snapshot } : null;
    case 'full':
      return { type: 'full' };
    case 'pong':
      return { type: 'pong' };
    default:
      return null;
  }
}

function isSnapshot(value: unknown): value is PaddockSnapshot {
  if (!value || typeof value !== 'object') return false;
  const snapshot = value as Partial<PaddockSnapshot>;
  return (
    snapshot.version === 1 &&
    Array.isArray(snapshot.players) &&
    Array.isArray(snapshot.messages) &&
    Array.isArray(snapshot.events) &&
    typeof snapshot.revision === 'number'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object';
}

/**
 * Owns the P2P lifecycle. The first tab claims the public room id; every other
 * tab joins it. When the signalling server or the host is unavailable, the
 * room degrades to a local bot-filled paddock instead of showing an empty page.
 */
export function usePaddock(enabled = true): PaddockApi {
  const { state } = useGame();
  const [snapshot, setSnapshot] = useState<PaddockSnapshot | null>(null);
  const [status, setStatus] = useState<PaddockStatus>('connecting');
  const [role, setRole] = useState<PaddockRole>('none');
  const [error, setError] = useState<string | null>(null);
  const [selfId, setSelfId] = useState('host');
  const [attempt, setAttempt] = useState(0);

  const joinedAtRef = useRef(Date.now());
  const profile = useMemo(
    () => buildPaddockProfile(state, { id: 'you', joinedAt: joinedAtRef.current }),
    [state],
  );
  const profileRef = useRef<PaddockProfile>(profile);
  profileRef.current = profile;

  const roomRef = useRef<PaddockRoom | null>(null);
  const roleRef = useRef<PaddockRole>('none');
  const statusRef = useRef<PaddockStatus>('connecting');
  const guestConnRef = useRef<DataConnection | null>(null);
  const lastTypingSentRef = useRef(0);

  const updateRole = useCallback((next: PaddockRole) => {
    roleRef.current = next;
    setRole(next);
  }, []);
  const updateStatus = useCallback((next: PaddockStatus) => {
    statusRef.current = next;
    setStatus(next);
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;
    let active = true;
    let peer: PeerInstance | null = null;
    let room: PaddockRoom | null = null;
    let guestConn: DataConnection | null = null;
    let hostTimeout: number | null = null;
    let handshakeTimeout: number | null = null;
    let connectTimeout: number | null = null;
    let lastPing = 0;
    let lastHostSignal = Date.now();
    const hostConnections = new Map<DataConnection, string>();
    let settledHost = false;

    const clearTimer = (timer: number | null) => {
      if (timer !== null) window.clearTimeout(timer);
    };

    const closeConnections = () => {
      for (const [connection] of hostConnections) {
        try {
          connection.close();
        } catch {
          /* already gone */
        }
      }
      hostConnections.clear();
      if (guestConn) {
        try {
          guestConn.close();
        } catch {
          /* already gone */
        }
        guestConnRef.current = null;
        guestConn = null;
      }
    };

    const closePeer = () => {
      closeConnections();
      if (peer) {
        try {
          peer.destroy();
        } catch {
          /* already gone */
        }
        peer = null;
      }
      clearTimer(hostTimeout);
      clearTimer(handshakeTimeout);
      clearTimer(connectTimeout);
      hostTimeout = null;
      handshakeTimeout = null;
      connectTimeout = null;
    };

    const broadcast = (next: PaddockSnapshot) => {
      const payload: PaddockHostMessage = { type: 'snapshot', snapshot: next };
      for (const [connection] of hostConnections) {
        if (!connection.open) continue;
        try {
          connection.send(payload);
        } catch {
          /* a dead peer will fire close and be cleaned up */
        }
      }
    };

    const handleRoomSnapshot = (next: PaddockSnapshot) => {
      if (!active) return;
      setSnapshot(next);
      if (roleRef.current === 'host' || roleRef.current === 'local') broadcast(next);
    };

    const createLocalRoom = (message: string) => {
      if (!active) return;
      closePeer();
      const source = profileRef.current;
      if (!room) {
        room = new PaddockRoom(source, handleRoomSnapshot);
        roomRef.current = room;
      }
      updateRole('local');
      updateStatus('local');
      setSelfId('host');
      setError(message);
      setSnapshot(room.snapshot());
    };

    const degradeHost = (message: string) => {
      if (!active) return;
      closePeer();
      updateRole('local');
      updateStatus('local');
      setError(message);
      if (!room) createLocalRoom(message);
    };

    const becomeHost = () => {
      if (!active || !peer) return;
      settledHost = true;
      updateRole('host');
      updateStatus('live');
      setError(null);
      setSelfId('host');
      room = new PaddockRoom(profileRef.current, handleRoomSnapshot);
      roomRef.current = room;
      setSnapshot(room.snapshot());

      peer.on('connection', (connection) => {
        if (!active || !room) return;
        if (hostConnections.size >= PADDOCK_MAX_GUESTS) {
          try {
            connection.send({ type: 'full' } satisfies PaddockHostMessage);
            connection.close();
          } catch {
            /* noop */
          }
          return;
        }
        const guestId = `g-${connection.peer}`;
        hostConnections.set(connection, guestId);

        connection.on('data', (raw) => {
          if (!active || !room) return;
          const message = parseClientMessage(raw);
          if (!message) return;
          switch (message.type) {
            case 'hello': {
              const profile = sanitizePaddockProfile(message.profile, guestId);
              if (!profile) return;
              if (!room.addGuest(profile)) {
                try {
                  connection.send({ type: 'full' } satisfies PaddockHostMessage);
                  connection.close();
                } catch {
                  /* noop */
                }
                return;
              }
              try {
                connection.send({
                  type: 'welcome',
                  youId: guestId,
                  snapshot: room.snapshot(),
                } satisfies PaddockHostMessage);
              } catch {
                /* noop */
              }
              break;
            }
            case 'profile': {
              const profile = sanitizePaddockProfile(message.profile, guestId);
              if (profile) room.updateGuest(profile);
              break;
            }
            case 'chat':
              room.handleGuestChat(guestId, message.text, message.replyToId);
              break;
            case 'typing':
              room.setGuestTyping(guestId, message.typing);
              break;
            case 'activity': {
              const activity = sanitizeActivityInput(message.activity);
              if (activity) room.handleActivity(guestId, activity);
              break;
            }
            case 'ping':
              room.touchGuest(guestId);
              try {
                connection.send({ type: 'pong' } satisfies PaddockHostMessage);
              } catch {
                /* noop */
              }
              break;
          }
        });

        const remove = () => {
          hostConnections.delete(connection);
          room?.removeGuest(guestId);
        };
        connection.on('close', remove);
        connection.on('error', remove);
      });

      peer.on('disconnected', () => {
        if (!active || !peer) return;
        try {
          peer.reconnect();
        } catch {
          degradeHost('Signalisation interrompue. Le salon continue en local avec les bots.');
        }
      });

      peer.on('close', () => {
        if (!active) return;
        degradeHost('Le salon pair-à-pair est fermé. Mode local avec les bots.');
      });

      peer.on('error', (peerError) => {
        if (!active) return;
        const type = peerError.type;
        if (type === 'network' || type === 'server-error' || type === 'socket-error' || type === 'socket-closed') {
          setError('Connexion instable : tentative de reconnexion…');
          try {
            peer?.reconnect();
          } catch {
            degradeHost('Connexion perdue. Le salon continue en local avec les bots.');
          }
          return;
        }
        degradeHost('Le salon pair-à-pair est indisponible. Mode local avec les bots.');
      });
    };

    const fallbackAfterHostAttempt = (message: string) => {
      if (!active) return;
      closePeer();
      createLocalRoom(message);
    };

    let attemptJoin: () => void = () => undefined;

    const attemptHost = () => {
      void import('peerjs')
        .then(({ Peer }) => {
          if (!active) return;
          try {
            peer = new Peer(PADDOCK_HOST_ID, PEER_OPTIONS);
          } catch {
            fallbackAfterHostAttempt('Le salon pair-à-pair est indisponible. Mode local avec les bots.');
            return;
          }
          hostTimeout = window.setTimeout(() => {
            if (!active || settledHost) return;
            fallbackAfterHostAttempt('Le serveur de salon met trop de temps à répondre. Mode local avec des bots.');
          }, 9_000);

          peer.on('open', () => {
            if (!active || settledHost) return;
            clearTimer(hostTimeout);
            hostTimeout = null;
            becomeHost();
          });

          peer.on('error', (peerError) => {
            if (!active || settledHost) return;
            clearTimer(hostTimeout);
            hostTimeout = null;
            const isTaken = peerError.type === 'unavailable-id';
            try {
              peer?.destroy();
            } catch {
              /* noop */
            }
            peer = null;
            if (isTaken) {
              void attemptJoin();
            } else {
              fallbackAfterHostAttempt('Le salon pair-à-pair est indisponible. Mode local avec les bots.');
            }
          });
        })
        .catch(() => {
          if (!active) return;
          fallbackAfterHostAttempt('Impossible de charger le module multijoueur. Mode local avec des bots.');
        });
    };

    const fallbackAfterJoin = (message: string) => {
      if (!active) return;
      closePeer();
      createLocalRoom(message);
    };

    const handleGuestData = (raw: unknown) => {
      if (!active) return;
      const message = parseHostMessage(raw);
      if (!message) return;
      if (message.type === 'full') {
        fallbackAfterJoin('Le salon est complet. Mode local avec des bots.');
        return;
      }
      if (message.type === 'pong') {
        lastHostSignal = Date.now();
        return;
      }
      if (message.type === 'welcome') {
        clearTimer(handshakeTimeout);
        clearTimer(connectTimeout);
        handshakeTimeout = null;
        connectTimeout = null;
        lastHostSignal = Date.now();
        updateRole('guest');
        updateStatus('live');
        setSelfId(message.youId);
        setError(null);
        setSnapshot(message.snapshot);
        return;
      }
      if (message.type === 'snapshot') {
        lastHostSignal = Date.now();
        setSnapshot(message.snapshot);
        if (roleRef.current === 'guest') updateStatus('live');
      }
    };

    attemptJoin = () => {
      void import('peerjs')
        .then(({ Peer }) => {
          if (!active) return;
          try {
            peer = new Peer(PEER_OPTIONS);
          } catch {
            fallbackAfterJoin('Le salon pair-à-pair est indisponible. Mode local avec des bots.');
            return;
          }
          connectTimeout = window.setTimeout(() => {
            if (!active || roleRef.current === 'guest') return;
            fallbackAfterJoin('Impossible de joindre l’hôte. Mode local avec des bots.');
          }, 10_000);

          peer.on('open', () => {
            if (!active || !peer) return;
            const joinPeer = peer;
            try {
              guestConn = joinPeer.connect(PADDOCK_HOST_ID, { reliable: true });
            } catch {
              fallbackAfterJoin('Impossible de joindre l’hôte. Mode local avec des bots.');
              return;
            }
            guestConnRef.current = guestConn;
            guestConn.on('open', () => {
              if (!active || !guestConn) return;
              try {
                guestConn.send({ type: 'hello', profile: profileRef.current } satisfies PaddockClientMessage);
              } catch {
                fallbackAfterJoin('La connexion à l’hôte a échoué. Mode local avec des bots.');
                return;
              }
              handshakeTimeout = window.setTimeout(() => {
                if (!active || roleRef.current === 'guest') return;
                fallbackAfterJoin('L’hôte ne répond pas. Mode local avec des bots.');
              }, 8_000);
            });
            guestConn.on('data', handleGuestData);
            const connection = guestConn;
            connection.on('close', () => {
              if (!active || guestConnRef.current !== connection) return;
              if (roleRef.current === 'guest') {
                fallbackAfterJoin('L’hôte a quitté le salon. Mode local avec des bots.');
              } else {
                fallbackAfterJoin('La connexion à l’hôte a échoué. Mode local avec des bots.');
              }
            });
            connection.on('error', () => {
              if (!active || guestConnRef.current !== connection) return;
              fallbackAfterJoin('Erreur de connexion à l’hôte. Mode local avec des bots.');
            });
          });

          peer.on('error', (peerError) => {
            if (!active || roleRef.current === 'local') return;
            if (roleRef.current === 'guest') {
              fallbackAfterJoin('Connexion pair-à-pair perdue. Mode local avec des bots.');
              return;
            }
            if (peerError.type === 'peer-unavailable') {
              fallbackAfterJoin('Aucun hôte disponible. Mode local avec des bots.');
              return;
            }
            fallbackAfterJoin('Le salon pair-à-pair est indisponible. Mode local avec des bots.');
          });

          peer.on('disconnected', () => {
            if (!active || !peer) return;
            try {
              peer.reconnect();
            } catch {
              fallbackAfterJoin('Connexion pair-à-pair perdue. Mode local avec des bots.');
            }
          });

          peer.on('close', () => {
            if (!active) return;
            if (roleRef.current === 'guest') {
              fallbackAfterJoin('L’hôte a quitté le salon. Mode local avec des bots.');
            }
          });
        })
        .catch(() => {
          if (!active) return;
          fallbackAfterJoin('Impossible de charger le module multijoueur. Mode local avec des bots.');
        });
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') lastHostSignal = Date.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const tickTimer = window.setInterval(() => {
      if (!active) return;
      const now = Date.now();
      if (room && (roleRef.current === 'host' || roleRef.current === 'local')) {
        room.tick(now);
      } else if (roleRef.current === 'guest' && guestConn?.open) {
        if (document.visibilityState === 'visible' && now - lastHostSignal > 25_000) {
          fallbackAfterJoin('L’hôte ne répond plus. Mode local avec des bots.');
          return;
        }
        if (now - lastPing > 20_000) {
          lastPing = now;
          try {
            guestConn.send({ type: 'ping' } satisfies PaddockClientMessage);
          } catch {
            /* the close handler will take over */
          }
        }
      }
    }, 900);

    updateStatus('connecting');
    updateRole('none');
    setError(null);
    setSnapshot(null);
    setSelfId('host');
    attemptHost();

    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      clearTimer(tickTimer);
      closePeer();
      if (roomRef.current === room) roomRef.current = null;
      room = null;
      setSnapshot(null);
    };
  }, [attempt, enabled, updateRole, updateStatus]);

  useEffect(() => {
    if (roleRef.current !== 'host' && roleRef.current !== 'local') {
      if (roleRef.current === 'guest' && guestConnRef.current?.open) {
        try {
          guestConnRef.current.send({ type: 'profile', profile } satisfies PaddockClientMessage);
        } catch {
          /* the close handler will take over */
        }
      }
      return;
    }
    roomRef.current?.updateHostProfile(profile);
  }, [
    profile.name,
    profile.color,
    profile.collectionCount,
    profile.uniqueCount,
    profile.collectionValue,
    profile.favoriteCardId,
  ]);

  const retry = useCallback(() => {
    setAttempt((value) => value + 1);
  }, []);

  const sendMessage = useCallback((rawText: string, replyToId?: string): boolean => {
    const text = sanitizeMessageText(rawText);
    if (!text) return false;
    const replyId = typeof replyToId === 'string' ? replyToId.slice(0, 64) : undefined;
    if (roleRef.current === 'guest') {
      const connection = guestConnRef.current;
      if (!connection?.open) return false;
      try {
        connection.send({ type: 'chat', text, replyToId: replyId } satisfies PaddockClientMessage);
        return true;
      } catch {
        return false;
      }
    }
    const room = roomRef.current;
    if (!room) return false;
    return room.handleHostChat(text, replyId);
  }, []);

  const setTyping = useCallback((typing: boolean) => {
    if (roleRef.current !== 'guest') return;
    const connection = guestConnRef.current;
    if (!connection?.open) return;
    const now = Date.now();
    if (typing && now - lastTypingSentRef.current < 350) return;
    lastTypingSentRef.current = now;
    try {
      connection.send({ type: 'typing', typing } satisfies PaddockClientMessage);
    } catch {
      /* the close handler will take over */
    }
  }, []);

  const publishActivity = useCallback((activity: PaddockActivityInput) => {
    if (roleRef.current === 'guest') {
      const connection = guestConnRef.current;
      if (!connection?.open) return;
      try {
        connection.send({ type: 'activity', activity } satisfies PaddockClientMessage);
      } catch {
        /* the close handler will take over */
      }
      return;
    }
    roomRef.current?.handleActivity('host', activity);
  }, []);

  return {
    snapshot,
    status,
    role,
    error,
    selfId,
    sendMessage,
    setTyping,
    publishActivity,
    retry,
  };
}

export function paddockIsConnected(status: PaddockStatus): boolean {
  return status === 'live' || status === 'local';
}

export function paddockStatusLabel(status: PaddockStatus, role: PaddockRole): string {
  if (status === 'connecting') return 'Connexion…';
  if (status === 'error') return 'Erreur réseau';
  if (status === 'local') return 'Mode local · bots';
  return role === 'host' ? 'En ligne · hôte' : 'En ligne';
}

export function paddockDraftIsValid(text: string): boolean {
  return cleanPaddockText(text).length > 0;
}

export function isPaddockRecord(value: unknown): value is Record<string, unknown> {
  return isRecord(value);
}
