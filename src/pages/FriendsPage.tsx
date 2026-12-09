import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeftRight, Check, Copy, Gift, PackageOpen, Search, ShieldCheck, Trash2, UserPlus, Users } from 'lucide-react';
import { CARD_BY_ID } from '../data/catalog';
import type { CardDef } from '../data/types';
import { PageHeader } from '../components/Layout';
import { CardVisual } from '../components/CardVisual';
import { Badge, Button, EmptyState, Field, Modal, Panel, Segmented, btnClass, inputClass, useToast, cx } from '../components/ui';
import { useGame, useNow } from '../hooks/useGame';
import { usePaddockContext } from '../hooks/paddockContext';
import { buildMarketContext } from '../services/economy';
import { gameStore } from '../services/game';
import { FRIEND_GIFT_MAX_CARDS, decodeFriendGift, type FriendGift } from '../services/giftCodes';
import { committedCardUids } from '../services/world';
import type { Collectors, FriendLink } from '../services/gameTypes';
import type { PaddockProfile } from '../services/paddock';
import {
  FRIEND_PRESENCE,
  FRIEND_TRADE_RATIO,
  STANDARD_TRADE_RATIO,
  collectorShowcase,
  collectorTitle,
  collectorUniqueCards,
  collectorValue,
  friendCode,
  friendPresence,
  isRealFriend,
  normalizeFriendCode,
  type FriendPresence,
} from '../services/friends';
import { formatCredits, formatNumber } from '../utils/format';

type Tab = 'friends' | 'discover';

interface CollectorView {
  collector: Collectors;
  since?: number;
  presence: FriendPresence;
  title: string;
  cards: CardDef[];
  showcase: CardDef[];
  value: number;
}

const PRESENCE_ORDER: Record<FriendPresence, number> = { online: 0, away: 1, offline: 2 };

interface RealFriendView {
  link: FriendLink;
  player: PaddockProfile | null;
  presence: FriendPresence;
}

function makeView(
  collector: Collectors,
  ctx: ReturnType<typeof buildMarketContext>,
  now: number,
  since?: number,
): CollectorView {
  return {
    collector,
    since,
    presence: friendPresence(collector.id, now),
    title: collectorTitle(collector),
    cards: collectorUniqueCards(collector),
    showcase: collectorShowcase(collector),
    value: collectorValue(collector, ctx),
  };
}

export default function FriendsPage() {
  const { state } = useGame();
  const { push } = useToast();
  const now = useNow(30_000);
  const [tab, setTab] = useState<Tab>('friends');
  const [query, setQuery] = useState('');
  const [profileId, setProfileId] = useState<string | null>(null);
  const [friendInput, setFriendInput] = useState('');
  const [copied, setCopied] = useState(false);
  const ctx = useMemo(() => buildMarketContext(state), [state]);
  const paddock = usePaddockContext();
  const myCode = useMemo(() => friendCode(state.playerId, state.createdAt), [state.playerId, state.createdAt]);
  const committed = useMemo(() => committedCardUids(state), [state]);
  const realFriendLinks = useMemo(() => state.friends.filter(isRealFriend), [state.friends]);
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftFor, setGiftFor] = useState<string | undefined>(undefined);
  const [giftCode, setGiftCode] = useState<{ code: string; to: string } | null>(null);
  const [receivedCode, setReceivedCode] = useState('');
  const [claim, setClaim] = useState<{ gift: FriendGift; code: string } | null>(null);

  // The paddock is the only live channel in a static app: opening it here lets
  // a typed pseudo resolve to the real player behind it and keeps presence true.
  // It starts after the first paint so PeerJS never competes with the page.
  useEffect(() => {
    const timer = window.setTimeout(() => paddock.activate(), 900);
    return () => window.clearTimeout(timer);
  }, [paddock.activate]);

  const realViews = useMemo<RealFriendView[]>(() => {
    const players = paddock.snapshot?.players ?? [];
    return state.friends.filter(isRealFriend).map((link) => {
      const player =
        players.find(
          (candidate) => candidate.kind === 'player' && candidate.code === link.code && candidate.code !== myCode,
        ) ?? null;
      const presence: FriendPresence = player ? (player.status === 'away' ? 'away' : 'online') : 'offline';
      return { link, player, presence };
    });
  }, [state.friends, paddock.snapshot, myCode]);

  const friendViews = useMemo(() => {
    const views = state.friends.flatMap((friend) => {
      const collector = state.collectors.find((candidate) => candidate.id === friend.collectorId);
      return collector ? [makeView(collector, ctx, now, friend.since)] : [];
    });
    return views.sort(
      (a, b) =>
        PRESENCE_ORDER[a.presence] - PRESENCE_ORDER[b.presence] ||
        a.collector.name.localeCompare(b.collector.name, 'fr'),
    );
  }, [state.friends, state.collectors, ctx, now]);

  const friendIds = useMemo(() => new Set(friendViews.map((view) => view.collector.id)), [friendViews]);

  const discoverViews = useMemo(
    () =>
      state.collectors
        .filter((collector) => !friendIds.has(collector.id))
        .map((collector) => makeView(collector, ctx, now))
        .sort(
          (a, b) =>
            PRESENCE_ORDER[a.presence] - PRESENCE_ORDER[b.presence] ||
            a.collector.name.localeCompare(b.collector.name, 'fr'),
        ),
    [state.collectors, friendIds, ctx, now],
  );

  const profileView = profileId
    ? [...friendViews, ...discoverViews].find((view) => view.collector.id === profileId) ?? null
    : null;

  const onlineCount = friendViews.filter((view) => view.presence === 'online').length;
  const discoverableCards = useMemo(
    () => new Set(friendViews.flatMap((view) => view.cards.map((card) => card.id))).size,
    [friendViews],
  );
  const friendTrades = useMemo(
    () => state.trades.filter((trade) => friendIds.has(trade.partnerId) && trade.status === 'settled').length,
    [state.trades, friendIds],
  );

  const normalizedQuery = query.trim().toLowerCase();
  const matchesQuery = (view: CollectorView) =>
    !normalizedQuery ||
    `${view.collector.name} ${view.collector.motto} ${view.title}`.toLowerCase().includes(normalizedQuery);

  const shownFriends = friendViews.filter(matchesQuery);
  const shownDiscover = discoverViews.filter(matchesQuery);

  const addFriend = (collector: Collectors) => {
    const result = gameStore.addFriend(collector.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Ajout impossible', description: result.error });
      return;
    }
    push({
      tone: 'success',
      title: 'Ami ajouté',
      description: `${collector.name} rejoint votre cercle. Vos échanges avec cette personne sont désormais facilités.`,
    });
  };

  const removeFriend = (collector: Collectors) => {
    const result = gameStore.removeFriend(collector.id);
    if (!result.ok) {
      push({ tone: 'error', title: 'Retrait impossible', description: result.error });
      return;
    }
    setProfileId(null);
    push({
      tone: 'info',
      title: 'Ami retiré',
      description: `${collector.name} ne fait plus partie de votre cercle.`,
    });
  };

  const submitFriend = (event: React.FormEvent) => {
    event.preventDefault();
    const raw = friendInput.trim();
    if (!raw) return;
    const parsed = normalizeFriendCode(raw);
    const live =
      paddock.snapshot?.players.find(
        (player) =>
          player.kind === 'player' &&
          player.code !== myCode &&
          ((parsed !== null && player.code === parsed) || player.name.toLowerCase() === raw.toLowerCase()),
      ) ?? null;
    const code = parsed ?? live?.code ?? null;
    if (!code) {
      push({
        tone: 'error',
        title: 'Joueur introuvable',
        description: 'Ce pseudo n’est pas connecté au paddock. Demandez son identifiant F1-XXXXXX pour l’ajouter hors ligne.',
      });
      return;
    }
    if (code === myCode) {
      push({ tone: 'error', title: 'C’est votre propre identifiant', description: 'Partagez-le pour que quelqu’un vous ajoute.' });
      return;
    }
    const result = gameStore.addFriendByCode(code, live?.name ?? code);
    if (!result.ok) {
      push({ tone: 'error', title: 'Ajout impossible', description: result.error });
      return;
    }
    setFriendInput('');
    push({
      tone: 'success',
      title: 'Joueur ajouté',
      description: `${live?.name ?? code} rejoint votre cercle. Sa présence est suivie dans le paddock.`,
    });
  };

  const copyMyId = async () => {
    try {
      await navigator.clipboard.writeText(myCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
      push({ tone: 'success', title: 'Identifiant copié', description: `${myCode} — partagez-le pour qu’on vous ajoute.` });
    } catch {
      push({ tone: 'info', title: 'Votre identifiant', description: myCode });
    }
  };

  const removeRealFriend = (link: FriendLink) => {
    const result = gameStore.removeFriendLink(link.collectorId);
    if (!result.ok) {
      push({ tone: 'error', title: 'Retrait impossible', description: result.error });
      return;
    }
    push({ tone: 'info', title: 'Contact retiré', description: `${link.name ?? link.code} ne fait plus partie de votre cercle.` });
  };

  const realOnline = realViews.filter((view) => view.presence === 'online').length;

  const openGift = (code?: string) => {
    setGiftFor(code);
    setGiftOpen(true);
  };

  const submitReceivedCode = (event: React.FormEvent) => {
    event.preventDefault();
    const gift = decodeFriendGift(receivedCode);
    if (!gift) {
      push({
        tone: 'error',
        title: 'Code illisible',
        description: 'Collez le code F1GIFT complet, sans le modifier.',
      });
      return;
    }
    if (gift.from === myCode) {
      push({ tone: 'error', title: 'Code personnel', description: 'Ce code vient de votre propre sauvegarde.' });
      return;
    }
    setClaim({ gift, code: receivedCode });
  };

  const confirmGiftClaim = () => {
    if (!claim) return;
    const result = gameStore.claimFriendGift(claim.code);
    if (!result.ok || !result.data) {
      push({ tone: 'error', title: 'Réception impossible', description: result.error });
    } else {
      push({
        tone: 'success',
        title: 'Échange reçu',
        description: `${result.data.cards} carte(s) et ${formatCredits(result.data.credits)} de ${result.data.from}.`,
      });
      setReceivedCode('');
    }
    setClaim(null);
  };

  return (
    <div>
      <PageHeader
        eyebrow="Cercle privé"
        title="Vos amis du paddock"
        description="Ajoutez de vrais joueurs avec leur pseudo ou leur identifiant, suivez leur présence en direct, et composez votre cercle avec les collectionneurs historiques du jeu."
        actions={
          <Button
            variant={tab === 'discover' ? 'secondary' : 'primary'}
            onClick={() => {
              setTab(tab === 'discover' ? 'friends' : 'discover');
              setQuery('');
            }}
          >
            {tab === 'discover' ? <Users className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
            {tab === 'discover' ? 'Voir mes amis' : 'Découvrir des amis'}
          </Button>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <FriendMetric label="Amis" value={formatNumber(friendViews.length + realViews.length)} />
        <FriendMetric
          label="En ligne"
          value={formatNumber(onlineCount + realOnline)}
          tone={onlineCount + realOnline > 0 ? 'online' : undefined}
        />
        <FriendMetric label="Cartes à découvrir" value={formatNumber(discoverableCards)} />
        <FriendMetric label="Échanges conclus" value={formatNumber(friendTrades)} />
      </div>

      <Panel
        className="mb-4"
        title="Joueurs réels"
        subtitle="Ajout par pseudo ou identifiant · présence lue dans le paddock"
        action={<Badge tone={paddock.status === 'live' ? 'green' : 'neutral'}>{paddock.status === 'live' ? 'Paddock connecté' : 'Paddock hors ligne'}</Badge>}
      >
        <div className="grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">Votre identifiant</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="num text-[17px] font-semibold tracking-[0.06em] text-white">{myCode}</span>
              <button
                type="button"
                onClick={copyMyId}
                className="focus-ring inline-flex h-7 items-center gap-1 rounded-md border border-white/10 px-2 font-mono text-[9px] uppercase tracking-[0.1em] text-[#8b93a1] transition hover:border-white/20 hover:text-white"
              >
                <Copy className="h-3 w-3" /> {copied ? 'Copié' : 'Copier'}
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              Pseudo : <span className="text-white">{state.playerName}</span>. Votre code ne change pas : il suit votre
              sauvegarde, sans compte ni serveur.
            </p>
          </div>

          <form onSubmit={submitFriend} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <label htmlFor="friend-code" className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">
              Ajouter un joueur
            </label>
            <div className="mt-1 flex gap-2">
              <input
                id="friend-code"
                value={friendInput}
                onChange={(event) => setFriendInput(event.target.value)}
                placeholder="F1-XXXXXX ou pseudo du paddock"
                className={cx(inputClass, 'h-10 min-w-0 flex-1')}
                autoComplete="off"
                spellCheck={false}
              />
              <Button type="submit" variant="primary" className="h-10 shrink-0" disabled={!friendInput.trim()}>
                <UserPlus className="h-4 w-4" /> Ajouter
              </Button>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#6f7887]">
              Un pseudo n’est reconnu que si la personne est dans le paddock en ce moment ; son identifiant, lui,
              fonctionne même hors ligne et sera activé à sa prochaine connexion.
            </p>
          </form>
        </div>

        {realViews.length > 0 && (
          <div className="mt-3 space-y-2">
            {realViews.map(({ link, player, presence }) => {
              const meta = FRIEND_PRESENCE[presence];
              const name = player?.name ?? link.name ?? link.code ?? 'Joueur';
              return (
                <div
                  key={link.collectorId}
                  className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-3 py-2.5"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border font-mono text-[12px] font-bold"
                      style={{ borderColor: `${meta.color}66`, background: `${meta.color}1a`, color: meta.color }}
                      aria-hidden
                    >
                      {name.slice(0, 1).toUpperCase()}
                      <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#090b10]" style={{ background: meta.color }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-white">{name}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate font-mono text-[9px] uppercase tracking-[0.1em]">
                        <span className="shrink-0" style={{ color: meta.color }}>{meta.label}</span>
                        <span className="truncate text-[#565e6b]">{link.code}</span>
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openGift(link.code)}
                        className="focus-ring rounded-md border border-[#4ce0d2]/25 bg-[#4ce0d2]/[0.06] p-1.5 text-[#7ce9df] transition hover:border-[#4ce0d2]/50 hover:text-white"
                        aria-label={`Envoyer un échange à ${name}`}
                      >
                        <Gift className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeRealFriend(link)}
                        className="focus-ring rounded-md border border-white/[0.08] p-1.5 text-[#8b93a1] transition hover:border-[#ff8b82]/40 hover:text-[#ff8b82]"
                        aria-label={`Retirer ${name} de mes amis`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-4 border-t border-white/[0.05] pt-2 pl-12">
                    {player ? (
                      <>
                        <div>
                          <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#565e6b]">Cartes </span>
                          <span className="num text-[11.5px] text-white">{formatNumber(player.uniqueCount)}</span>
                        </div>
                        <div className="min-w-0">
                          <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#565e6b]">Collection </span>
                          <span className="num text-[11.5px] text-white">{formatCredits(player.collectionValue, true)}</span>
                        </div>
                      </>
                    ) : (
                      <p className="text-[10.5px] text-[#6f7887]">En attente de connexion</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {realViews.length === 0 && (
          <p className="mt-3 rounded-lg border border-dashed border-white/[0.08] px-3 py-2.5 text-[11px] text-[#6f7887]">
            Aucun joueur réel pour l’instant. Ouvrez le paddock avec un ami, ou collez son identifiant ci-dessus.
          </p>
        )}
      </Panel>

      <Panel
        className="mb-4"
        title="Échange par code"
        subtitle="Entre deux vraies sauvegardes, sans serveur"
      >
        <div className="grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
          <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-white">
              <Gift className="h-3.5 w-3.5 text-[#4ce0d2]" /> Envoyer des cartes
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Choisissez des cartes et des crédits. Ils quittent votre collection et deviennent un code à remettre à
              votre ami. Pour un échange, votre ami vous renvoie son propre code.
            </p>
            <Button
              variant="primary"
              className="mt-2.5 h-9"
              onClick={() => openGift()}
              disabled={realFriendLinks.length === 0}
            >
              <Gift className="h-4 w-4" /> Créer un code
            </Button>
            {realFriendLinks.length === 0 && (
              <p className="mt-1.5 text-[10.5px] text-[#6f7887]">Ajoutez d’abord un identifiant F1-XXXXXX ci-dessus.</p>
            )}
          </div>

          <form onSubmit={submitReceivedCode} className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
            <label htmlFor="gift-code" className="flex items-center gap-1.5 text-[11.5px] font-medium text-white">
              <PackageOpen className="h-3.5 w-3.5 text-[#86e79e]" /> Recevoir un code
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="gift-code"
                value={receivedCode}
                onChange={(event) => setReceivedCode(event.target.value)}
                placeholder="F1GIFT.…"
                className={cx(inputClass, 'h-10 min-w-0 flex-1 font-mono text-[11px]')}
                autoComplete="off"
                spellCheck={false}
              />
              <Button type="submit" variant="primary" className="h-10 shrink-0" disabled={!receivedCode.trim()}>
                Recevoir
              </Button>
            </div>
            <p className="mt-1.5 text-[10.5px] leading-relaxed text-[#6f7887]">
              Collez ici le code reçu. Votre ami perd les cartes au moment où il crée le code ; vérifiez son nom avant
              de confirmer.
            </p>
          </form>
        </div>
      </Panel>

      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <Segmented
          value={tab}
          onChange={(next) => {
            setTab(next);
            setQuery('');
          }}
          options={[
            { value: 'friends', label: `Mes amis (${friendViews.length + realViews.length})` },
            { value: 'discover', label: `Découvrir (${discoverViews.length})` },
          ]}
        />
        <div className="relative w-full sm:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={tab === 'friends' ? 'Rechercher un ami…' : 'Rechercher un collectionneur…'}
            className={cx(inputClass, 'pl-9')}
            aria-label={tab === 'friends' ? 'Rechercher un ami' : 'Rechercher un collectionneur'}
          />
        </div>
      </div>

      {tab === 'friends' ? (
        friendViews.length === 0 ? (
          <Panel>
            {realViews.length > 0 ? (
              <EmptyState
                icon={<Users className="h-6 w-6" />}
                title="Vos amis réels sont listés plus haut"
                description="Les joueurs ajoutés par identifiant apparaissent dans la carte « Joueurs réels ». Ajoutez aussi des collectionneurs du paddock pour suivre leurs vitrines."
                action={
                  <Button
                    variant="primary"
                    onClick={() => {
                      setTab('discover');
                      setQuery('');
                    }}
                  >
                    <UserPlus className="h-4 w-4" /> Découvrir les collectionneurs
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={<Users className="h-6 w-6" />}
                title="Votre cercle est encore vide"
                description="Ajoutez un vrai joueur avec son identifiant F1-XXXXXX, ou choisissez un collectionneur du paddock pour suivre sa vitrine."
                action={
                  <Button
                    variant="primary"
                    onClick={() => {
                      setTab('discover');
                      setQuery('');
                    }}
                  >
                    <UserPlus className="h-4 w-4" /> Découvrir les collectionneurs
                  </Button>
                }
              />
            )}
          </Panel>
        ) : shownFriends.length === 0 ? (
          <Panel>
            <EmptyState
              icon={<Search className="h-6 w-6" />}
              title="Aucun ami ne correspond"
              description="Essayez un autre nom ou une autre devise de collectionneur."
              action={<Button onClick={() => setQuery('')}>Effacer la recherche</Button>}
            />
          </Panel>
        ) : (
          <div className="stagger-in grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {shownFriends.map((view) => (
              <CollectorCard
                key={view.collector.id}
                view={view}
                isFriend
                onProfile={() => setProfileId(view.collector.id)}
              />
            ))}
          </div>
        )
      ) : discoverViews.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Check className="h-6 w-6" />}
            title="Tout le paddock est dans votre cercle"
            description="Vous avez ajouté tous les collectionneurs disponibles. Vos seuils d’échange sont activés pour chacun d’eux."
            action={
              <Button
                onClick={() => {
                  setTab('friends');
                  setQuery('');
                }}
              >
                Revoir mes amis
              </Button>
            }
          />
        </Panel>
      ) : shownDiscover.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Search className="h-6 w-6" />}
            title="Aucun collectionneur trouvé"
            description="Essayez un autre nom ou une autre devise de collectionneur."
            action={<Button onClick={() => setQuery('')}>Effacer la recherche</Button>}
          />
        </Panel>
      ) : (
        <div className="stagger-in grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shownDiscover.map((view) => (
            <CollectorCard
              key={view.collector.id}
              view={view}
              onProfile={() => setProfileId(view.collector.id)}
              onAdd={() => addFriend(view.collector)}
            />
          ))}
        </div>
      )}

      <Panel
        className="mt-4"
        title="Comment fonctionne votre cercle"
        subtitle="Une relation locale, enregistrée avec votre collection"
      >
        <div className="grid gap-3 text-[11.5px] leading-relaxed text-muted sm:grid-cols-3">
          <div>
            <p className="mb-1 flex items-center gap-1.5 font-medium text-white">
              <UserPlus className="h-3.5 w-3.5 text-[#4ce0d2]" /> Ajouter et retirer
            </p>
            Un ami rejoint immédiatement votre cercle et devient visible dans cet onglet. Le retrait est tout aussi
            immédiat : aucune carte ni aucun crédit n’est engagé par une amitié.
          </div>
          <div>
            <p className="mb-1 flex items-center gap-1.5 font-medium text-white">
              <ArrowLeftRight className="h-3.5 w-3.5 text-[#8dbcff]" /> Seuil privilégié
            </p>
            Un ami accepte vos propositions d’échange dès {Math.round(FRIEND_TRADE_RATIO * 100)} % de la valeur
            demandée, contre {Math.round(STANDARD_TRADE_RATIO * 100)} % pour les autres collectionneurs.
          </div>
          <div>
            <p className="mb-1 flex items-center gap-1.5 font-medium text-white">
              <ShieldCheck className="h-3.5 w-3.5 text-[#86e79e]" /> Sans faux compte
            </p>
            Les joueurs réels sont reconnus par leur identifiant : la présence vient du paddock pair-à-pair, rien n’est
            stocké sur un serveur. Les collectionneurs historiques restent simulés et libellés comme tels.
          </div>
        </div>
      </Panel>

      <CollectorProfileModal
        key={profileView?.collector.id ?? 'closed'}
        view={profileView}
        onClose={() => setProfileId(null)}
        onAdd={() => profileView && addFriend(profileView.collector)}
        onRemove={() => profileView && removeFriend(profileView.collector)}
      />

      {giftOpen && (
        <FriendGiftModal
          initialCode={giftFor}
          committed={committed}
          onClose={() => setGiftOpen(false)}
          onCreated={(code, to) => {
            setGiftOpen(false);
            setGiftCode({ code, to });
          }}
        />
      )}

      {giftCode && <FriendGiftCodeModal code={giftCode.code} to={giftCode.to} onClose={() => setGiftCode(null)} />}

      {claim && (
        <FriendGiftClaimModal
          gift={claim.gift}
          onClose={() => setClaim(null)}
          onConfirm={confirmGiftClaim}
        />
      )}
    </div>
  );
}

function FriendMetric({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'online';
}) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
      <p className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-[#6f7887]">{label}</p>
      <p className={cx('num mt-1 flex items-center gap-1.5 text-[15px]', tone === 'online' ? 'text-[#86e79e]' : 'text-white')}>
        {tone === 'online' && <span className="h-1.5 w-1.5 rounded-full bg-[#47d16c]" />}
        {value}
      </p>
    </div>
  );
}

function CollectorAvatar({ view, size = 'md' }: { view: CollectorView; size?: 'md' | 'lg' }) {
  const dimensions = size === 'lg' ? 'h-12 w-12 text-[17px]' : 'h-10 w-10 text-[14px]';
  const meta = FRIEND_PRESENCE[view.presence];
  return (
    <span
      className={cx('relative flex shrink-0 items-center justify-center rounded-xl font-mono font-bold', dimensions)}
      style={{
        background: `${view.collector.color}24`,
        border: `1px solid ${view.collector.color}66`,
        color: view.collector.color,
      }}
      aria-hidden
    >
      {view.collector.name.slice(0, 1).toUpperCase()}
      <span
        className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#090b10]"
        style={{ background: meta.color }}
      />
    </span>
  );
}

function CollectorCard({
  view,
  isFriend = false,
  onProfile,
  onAdd,
}: {
  view: CollectorView;
  isFriend?: boolean;
  onProfile: () => void;
  onAdd?: () => void;
}) {
  const meta = FRIEND_PRESENCE[view.presence];
  return (
    <article className="glass flex flex-col overflow-hidden rounded-xl">
      <div className="flex-1 p-4">
        <div className="flex items-start gap-3">
          <CollectorAvatar view={view} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-[13px] font-semibold text-white">{view.collector.name}</p>
              {isFriend && <Badge tone="green">AMI</Badge>}
            </div>
            <p className="mt-0.5 truncate text-[10.5px] text-[#8b93a1]">{view.title}</p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
              <span style={{ color: meta.color }}>{meta.label}</span>
              <span className="text-[#565e6b]">· simulé</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onProfile}
            className="focus-ring rounded-md px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.1em] text-[#6f7887] transition hover:bg-white/[0.06] hover:text-white"
            aria-label={`Voir le profil de ${view.collector.name}`}
          >
            Profil
          </button>
        </div>

        <p className="mt-3 min-h-[2.4em] text-[11px] italic leading-relaxed text-[#7f8795]">
          « {view.collector.motto} »
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-3">
          <div>
            <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#565e6b]">Cartes</p>
            <p className="num mt-0.5 text-[12px] text-white">{formatNumber(view.collector.inventory.length)}</p>
          </div>
          <div>
            <p className="font-mono text-[8px] uppercase tracking-[0.12em] text-[#565e6b]">Vitrine</p>
            <p className="num mt-0.5 text-[12px] text-white">{formatCredits(view.value, true)}</p>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-1.5">
          {view.showcase.map((card) => (
            <Link
              key={card.id}
              to={`/card/${card.id}`}
              className="focus-ring block w-[48px] shrink-0 rounded"
              aria-label={`Voir ${card.name}`}
            >
              <CardVisual card={card} size="xs" interactive={false} />
            </Link>
          ))}
          {view.cards.length > view.showcase.length && (
            <span className="ml-0.5 font-mono text-[9px] text-[#5f6774]">+{view.cards.length - view.showcase.length}</span>
          )}
        </div>
      </div>

      <div className="flex gap-2 border-t border-white/[0.06] bg-black/20 p-3">
        <Button variant="secondary" size="sm" full onClick={onProfile}>
          Profil
        </Button>
        {isFriend ? (
          <Link
            to={`/trading?partner=${encodeURIComponent(view.collector.id)}`}
            onPointerEnter={() => void import('./TradingPage')}
            onPointerDown={() => void import('./TradingPage')}
            className={cx(btnClass('primary', 'sm'), 'w-full')}
          >
            <ArrowLeftRight className="h-3.5 w-3.5" /> Échanger
          </Link>
        ) : (
          <Button variant="primary" size="sm" full onClick={onAdd}>
            <UserPlus className="h-3.5 w-3.5" /> Ajouter
          </Button>
        )}
      </div>
    </article>
  );
}

function CollectorProfileModal({
  view,
  onClose,
  onAdd,
  onRemove,
}: {
  view: CollectorView | null;
  onClose: () => void;
  onAdd: () => void;
  onRemove: () => void;
}) {
  const [confirmRemove, setConfirmRemove] = useState(false);
  if (!view) return null;

  const isFriend = Boolean(view.since);
  const meta = FRIEND_PRESENCE[view.presence];
  const since = view.since
    ? new Date(view.since).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
    : null;

  return (
    <Modal
      open
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          Profil de {view.collector.name}
          {isFriend && <Badge tone="green">AMI</Badge>}
        </span>
      }
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          <div className="flex items-center gap-2">
            {isFriend && (
              <Button
                variant="danger"
                onClick={() => {
                  if (!confirmRemove) {
                    setConfirmRemove(true);
                    return;
                  }
                  onRemove();
                }}
              >
                {confirmRemove ? 'Confirmer' : 'Retirer'}
              </Button>
            )}
            {isFriend ? (
              <Link
                to={`/trading?partner=${encodeURIComponent(view.collector.id)}`}
                onPointerEnter={() => void import('./TradingPage')}
                onPointerDown={() => void import('./TradingPage')}
                onClick={onClose}
                className={btnClass('primary', 'md')}
              >
                <ArrowLeftRight className="h-4 w-4" /> Échanger
              </Link>
            ) : (
              <Button variant="primary" onClick={onAdd}>
                <UserPlus className="h-4 w-4" /> Ajouter
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="stagger-in space-y-4">
        <div
          className="flex items-center gap-3 rounded-xl border p-3"
          style={{
            borderColor: `${view.collector.color}33`,
            background: `linear-gradient(135deg, ${view.collector.color}12, transparent 65%)`,
          }}
        >
          <CollectorAvatar view={view} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold text-white">{view.collector.name}</p>
            <p className="mt-0.5 text-[11.5px] text-[#8b93a1]">{view.title}</p>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.1em]">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
              <span style={{ color: meta.color }}>{meta.label}</span>
              <span className="text-[#565e6b]">· présence simulée</span>
            </p>
          </div>
        </div>

        <p className="text-[12px] italic leading-relaxed text-[#9aa2af]">« {view.collector.motto} »</p>

        <div className="grid grid-cols-3 gap-2">
          <ProfileStat label="Cartes" value={formatNumber(view.collector.inventory.length)} />
          <ProfileStat label="Uniques" value={formatNumber(view.cards.length)} />
          <ProfileStat label="Vitrine" value={formatCredits(view.value, true)} />
        </div>

        <div
          className={cx(
            'rounded-lg border p-3',
            isFriend ? 'border-[#47d16c]/25 bg-[#47d16c]/[0.05]' : 'border-[#4ce0d2]/20 bg-[#4ce0d2]/[0.04]',
          )}
        >
          <p className="flex items-center gap-1.5 text-[11.5px] font-medium text-white">
            {isFriend ? (
              <ShieldCheck className="h-3.5 w-3.5 text-[#86e79e]" />
            ) : (
              <UserPlus className="h-3.5 w-3.5 text-[#4ce0d2]" />
            )}
            {isFriend ? 'Avantage ami actif' : 'Débloquez le seuil ami'}
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-muted">
            {isFriend
              ? `Vos propositions d’échange sont acceptées dès ${Math.round(FRIEND_TRADE_RATIO * 100)} % de la valeur demandée.`
              : `Ajoutez ${view.collector.name} à votre cercle pour que vos propositions soient acceptées dès ${Math.round(FRIEND_TRADE_RATIO * 100)} % de la valeur demandée.`}
          </p>
          {since && <p className="mt-1 font-mono text-[8.5px] uppercase tracking-[0.1em] text-[#5f6774]">Ami depuis le {since}</p>}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887]">Sa vitrine</p>
            <span className="font-mono text-[9px] text-[#565e6b]">{view.cards.length} cartes uniques</span>
          </div>
          {view.cards.length === 0 ? (
            <p className="rounded-lg border border-dashed border-white/10 px-3 py-5 text-center text-[11px] text-[#6f7887]">
              Aucune carte dans cet inventaire.
            </p>
          ) : (
            <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
              {view.cards.map((card) => (
                <Link key={card.id} to={`/card/${card.id}`} onClick={onClose} className="focus-ring block rounded">
                  <CardVisual card={card} size="xs" interactive={false} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <p className="font-mono text-[8.5px] leading-relaxed text-[#565e6b]">
          Inventaire simulé localement, non synchronisé avec le Paddock. Aucune carte ne quitte votre collection sans confirmation d’échange.
        </p>
      </div>
    </Modal>
  );
}

function ProfileStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-2.5 py-2">
      <p className="font-mono text-[8px] uppercase tracking-[0.1em] text-[#6f7887]">{label}</p>
      <p className="num mt-0.5 truncate text-[12px] text-white">{value}</p>
    </div>
  );
}

function FriendGiftModal({
  initialCode,
  committed,
  onClose,
  onCreated,
}: {
  initialCode?: string;
  committed: Set<string>;
  onClose: () => void;
  onCreated: (code: string, to: string) => void;
}) {
  const { state } = useGame();
  const { push } = useToast();
  const friends = state.friends.filter(isRealFriend);
  const [code, setCode] = useState(initialCode ?? friends[0]?.code ?? '');
  const [uids, setUids] = useState<string[]>([]);
  const [credits, setCredits] = useState(0);
  const available = state.collection.filter((owned) => !committed.has(owned.uid));
  const friend = friends.find((entry) => entry.code === code);
  const cap = Number.isFinite(state.credits) ? state.credits : Number.MAX_SAFE_INTEGER;
  const canCreate = Boolean(friend) && (uids.length > 0 || credits > 0);

  const toggle = (uid: string) => {
    setUids((prev) => {
      if (prev.includes(uid)) return prev.filter((value) => value !== uid);
      if (prev.length >= FRIEND_GIFT_MAX_CARDS) return prev;
      return [...prev, uid];
    });
  };

  const create = () => {
    const result = gameStore.createFriendGift({ friendCode: code, cardUids: uids, credits });
    if (!result.ok || !result.data) {
      push({ tone: 'error', title: 'Code impossible', description: result.error });
      return;
    }
    push({ tone: 'success', title: 'Code créé', description: `À remettre à ${friend?.name ?? code}.` });
    onCreated(result.data.code, friend?.name ?? code);
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Créer un code d’échange"
      size="xl"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <p className="text-[10.5px] text-[#6f7887]">Les cartes et crédits choisis sont retirés dès la création.</p>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Annuler
            </Button>
            <Button variant="primary" onClick={create} disabled={!canCreate}>
              <Gift className="h-4 w-4" /> Créer le code
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Destinataire">
          <select value={code} onChange={(event) => setCode(event.target.value)} className={inputClass}>
            {friends.map((entry) => (
              <option key={entry.code} value={entry.code}>
                {entry.name && entry.name !== entry.code ? `${entry.name} — ${entry.code}` : entry.code ?? 'Contact'}
              </option>
            ))}
          </select>
        </Field>

        <div>
          <p className="mb-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#ff8b82]">
            Vos cartes · {uids.length}/{FRIEND_GIFT_MAX_CARDS}
          </p>
          <div className="max-h-[260px] overflow-y-auto rounded-lg border border-white/[0.06] p-1.5">
            {available.length === 0 ? (
              <p className="p-3 text-[11px] text-muted">Aucune carte disponible à offrir.</p>
            ) : (
              <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6">
                {available.map((owned) => {
                  const card = CARD_BY_ID.get(owned.cardId);
                  if (!card) return null;
                  const selected = uids.includes(owned.uid);
                  return (
                    <button
                      key={owned.uid}
                      type="button"
                      onClick={() => toggle(owned.uid)}
                      className={cx('focus-ring relative rounded-md text-left', selected && 'ring-2 ring-[#4ce0d2]')}
                    >
                      <CardVisual card={card} size="xs" interactive={false} dimmed={!selected} />
                      {selected && (
                        <span className="absolute right-1 top-1 rounded bg-[#0c6b62] p-0.5 text-white">
                          <Check className="h-3 w-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {uids.length >= FRIEND_GIFT_MAX_CARDS && (
            <p className="mt-1.5 text-[10.5px] text-[#6f7887]">{FRIEND_GIFT_MAX_CARDS} cartes maximum par envoi.</p>
          )}
        </div>

        <Field label="Crédits offerts" hint={`Solde : ${formatCredits(state.credits)}`}>
          <input
            type="number"
            min={0}
            max={Number.isFinite(state.credits) ? state.credits : undefined}
            value={credits}
            onChange={(event) =>
              setCredits(Math.max(0, Math.min(cap, Number(event.target.value) || 0)))
            }
            className={inputClass}
          />
        </Field>
      </div>
    </Modal>
  );
}

function FriendGiftCodeModal({ code, to, onClose }: { code: string; to: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* the code stays selectable in the box */
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Code d’échange prêt"
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="ghost" onClick={onClose}>
            Fermer
          </Button>
          <Button variant="primary" onClick={copy}>
            <Copy className="h-4 w-4" /> {copied ? 'Copié' : 'Copier le code'}
          </Button>
        </div>
      }
    >
      <p className="text-[12px] leading-relaxed text-[#b9c1ce]">
        Envoyez ce code à <span className="font-medium text-white">{to}</span>. Il contient les cartes et les crédits.
        Votre ami le colle dans <span className="text-white">Amis → Échange par code → Recevoir</span>.
      </p>
      <textarea
        readOnly
        value={code}
        onFocus={(event) => event.currentTarget.select()}
        className={cx(inputClass, 'mt-3 w-full resize-none font-mono text-[10px] leading-relaxed')}
        style={{ height: 112 }}
      />
      <p className="mt-2 text-[10.5px] leading-relaxed text-[#6f7887]">
        Les cartes et crédits sont déjà retirés de votre collection. Sans ce code, ils ne peuvent pas être récupérés.
        Chaque code ne peut être reçu qu’une fois par sauvegarde.
      </p>
    </Modal>
  );
}

function FriendGiftClaimModal({
  gift,
  onClose,
  onConfirm,
}: {
  gift: FriendGift;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const cards = gift.cards
    .map((id) => CARD_BY_ID.get(id))
    .filter((card): card is NonNullable<typeof card> => Boolean(card));

  return (
    <Modal
      open
      onClose={onClose}
      title="Recevoir un échange"
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between gap-2">
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button variant="primary" onClick={onConfirm}>
            <PackageOpen className="h-4 w-4" /> Recevoir
          </Button>
        </div>
      }
    >
      <p className="text-[12px] text-[#b9c1ce]">
        De <span className="font-medium text-white">{gift.name}</span>{' '}
        <span className="font-mono text-[10px] text-[#6f7887]">{gift.from}</span>
      </p>
      <div className="mt-3 grid grid-cols-4 gap-1.5 sm:grid-cols-6">
        {cards.map((card, index) => (
          <div key={`${card.id}-${index}`}>
            <CardVisual card={card} size="xs" interactive={false} />
          </div>
        ))}
      </div>
      <p className="num mt-3 text-[13px] text-white">
        +{formatCredits(gift.credits)}
      </p>
      <p className="mt-2 text-[10.5px] leading-relaxed text-[#6f7887]">
        Vérifiez que le nom correspond bien à votre ami. La réception est immédiate et ajoute les cartes à votre
        collection.
      </p>
    </Modal>
  );
}
