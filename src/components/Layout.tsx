import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { Link, NavLink, useLocation, useNavigate, useOutlet } from 'react-router-dom';
import {
  ArrowLeftRight,
  Award,
  Flag,
  Gavel,
  Gift,
  History,
  Home,
  Image as ImageIcon,
  Layers,
  Laugh,
  LayoutGrid,
  LineChart,
  Package,
  Radio,
  Search,
  Settings,
  ShoppingBag,
  Target,
  Timer,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { APP_VERSION } from '../data/changelog';
import { PACK_TIMER } from '../data/packs';
import { msUntilNextPack } from '../services/packs';
import { unclaimedCount } from '../services/achievements';
import { claimableMissions } from '../services/missions';
import { claimableAdventCount } from '../services/advent';
import { claimableWeekendCount } from '../services/weekend';
import { useGame, useNow } from '../hooks/useGame';
import { usePrefs } from '../hooks/prefs';
import { useAchievementWatch } from '../hooks/useAchievements';
import { formatCredits, formatDuration } from '../utils/format';
import { AnimatedNumber, DUR, EASE, SPRING, routeVariants } from './motion';
import { NotificationCenter } from './NotificationCenter';
import { GameMark } from './GameMark';
import { CreditIcon } from './CreditIcon';
import { ProgressBar, cx } from './ui';

const ROUTE_ACCENT: Record<string, string> = {
  collection: '#3d8bff',
  market: '#47d16c',
  auctions: '#ffcc4d',
  trading: '#b06bff',
  friends: '#4ce0d2',
  packs: '#e10600',
  paddock: '#ff7a3d',
  stats: '#8dbcff',
  catalog: '#c8ced8',
  achievements: '#ffcc4d',
  missions: '#ffd166',
  advent: '#ffd166',
  weekend: '#ff2d20',
};

/* Page camera moves live in the shared motion system (routeVariants). */
const KNOWN_SECTIONS = new Set([
  'home',
  'collection',
  'market',
  'auctions',
  'trading',
  'friends',
  'packs',
  'card',
  'hall',
  'catalog',
  'achievements',
  'missions',
  'advent',
  'weekend',
]);

const NAV = [
  { to: '/', label: 'Accueil', icon: Home, end: true },
  { to: '/packs', label: 'Boosters', icon: Package },
  { to: '/collection', label: 'Ma Collection', icon: Layers },
  { to: '/catalog', label: 'Catalogue', icon: LayoutGrid },
  { to: '/market', label: 'Marché', icon: ShoppingBag },
  { to: '/auctions', label: 'Enchères', icon: Gavel },
  { to: '/trading', label: 'Échanges', icon: ArrowLeftRight },
  { to: '/friends', label: 'Amis', icon: Users },
  { to: '/paddock', label: 'Paddock', icon: Radio },
  { to: '/stats', label: 'Statistiques', icon: LineChart },
  { to: '/achievements', label: 'Succès', icon: Award },
  { to: '/missions', label: 'Missions', icon: Target },
  { to: '/weekend', label: 'Grand Prix du week-end', icon: Flag },
  { to: '/advent', label: 'Calendrier de l’avent', icon: Gift },
  { to: '/hall', label: 'Panthéon', icon: Trophy },
  { to: '/memes', label: 'Collection Meme', icon: Laugh },
  { to: '/changelog', label: 'Nouveautés', icon: History },
  { to: '/settings', label: 'Paramètres', icon: Settings },
];

const MOBILE_NAV = [
  { to: '/', label: 'Accueil', icon: Home, end: true },
  { to: '/collection', label: 'Cartes', icon: Layers },
  { to: '/packs', label: 'Jouer', icon: Package, primary: true },
  { to: '/market', label: 'Marché', icon: ShoppingBag },
  { label: 'Plus', icon: LayoutGrid, more: true },
];

const MORE_NAV = [
  { to: '/auctions', label: 'Enchères', icon: Gavel },
  { to: '/trading', label: 'Échanges', icon: ArrowLeftRight },
  { to: '/friends', label: 'Amis', icon: Users },
  { to: '/paddock', label: 'Paddock', icon: Radio },
  { to: '/stats', label: 'Stats', icon: LineChart },
  { to: '/achievements', label: 'Succès', icon: Award },
  { to: '/missions', label: 'Missions', icon: Target },
  { to: '/weekend', label: 'Grand Prix', icon: Flag },
  { to: '/advent', label: 'Calendrier', icon: Gift },
  { to: '/hall', label: 'Panthéon', icon: Trophy },
  { to: '/memes', label: 'Memes', icon: Laugh },
  { to: '/catalog', label: 'Catalogue', icon: LayoutGrid },
  { to: '/changelog', label: 'Nouveautés', icon: History },
  { to: '/settings', label: 'Réglages', icon: Settings },
  { to: '/credits', label: 'Crédits', icon: ImageIcon },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="focus-ring group flex items-center gap-2.5 rounded-lg" aria-label="F1 LEGENDS — accueil">
      <span className="brand-badge relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg">
        <GameMark className="relative h-6 w-6" />
        <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent opacity-0 transition group-hover:opacity-100" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="brand-word display block text-[15px] uppercase">F1 Legends</span>
          <span className="brand-rule mt-[3px] block h-[2px] w-full rounded-full" />
          <span className="mt-1 hidden whitespace-nowrap font-mono text-[7.5px] uppercase tracking-[0.24em] text-[#6f7887] sm:block">
            Collection de cartes
          </span>
        </span>
      )}
    </Link>
  );
}

function PackPill() {
  const { state } = useGame();
  useNow(1000);
  const ms = msUntilNextPack(state.packs);
  return (
    <Link
      to="/packs"
      className="focus-ring group flex h-9 items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 transition hover:bg-white/[0.06] sm:h-8"
      title="Boosters disponibles et prochaine ouverture"
    >
      <span className="relative flex h-6 w-6 items-center justify-center">
        <Package className={cx('h-4 w-4', state.packs.available > 0 ? 'text-[#ffcc4d]' : 'text-[#6f7887]')} />
        {state.packs.available > 0 && (
          <span className="absolute -right-1 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-racing px-[3px] font-mono text-[8px] font-bold text-white">
            {state.packs.available}
          </span>
        )}
      </span>
      <span className="num hidden text-[11px] text-white sm:block">
        {state.packs.available}/{PACK_TIMER.maxAvailable}
      </span>
      <span className="hidden items-center gap-1 font-mono text-[10px] text-[#8b93a1] md:flex">
        <Timer className="h-3 w-3" />
        {ms === null ? 'PLEIN' : formatDuration(ms)}
      </span>
    </Link>
  );
}

function WalletPill() {
  const { state } = useGame();
  return (
    <div
      className="flex h-9 items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 sm:h-8"
      title="Votre portefeuille F1 Credits"
    >
      <CreditIcon className="h-4 w-4" />
      <AnimatedNumber
        value={state.credits}
        format={(next) => formatCredits(next)}
        className="num text-[12px] font-semibold text-white"
      />
    </div>
  );
}

export function Layout() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const reduceMotion = useReducedMotion();
  const { prefs } = usePrefs();
  const motionOff = Boolean(reduceMotion || prefs.reduceMotion);
  const section = pathname.split('/')[1] || 'home';
  const routeVariant = KNOWN_SECTIONS.has(section) ? section : 'default';
  const routeAccent = ROUTE_ACCENT[section] ?? '#e10600';
  const moreActive = MORE_NAV.some((item) => pathname === item.to);
  const [more, setMore] = useState(false);
  const [search, setSearch] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const { state } = useGame();
  const claimableAchievements = unclaimedCount(state);
  const claimableMissionCount = claimableMissions(state).length;
  const adventGiftCount = claimableAdventCount(state);
  const weekendGiftCount = claimableWeekendCount(state);
  useAchievementWatch();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 160, damping: 30, restDelta: 0.001 });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = (() => {
        const el = e.target as HTMLElement | null;
        return Boolean(el && (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable));
      })();
      if ((e.metaKey || e.ctrlKey) && !e.altKey && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = search.trim();
    if (!term) return;
    navigate(`/collection?q=${encodeURIComponent(term)}`);
    setSearch('');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center px-4">
        <Logo />
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 py-2">
        <p className="eyebrow px-3 pb-1.5 pt-2">Jeu</p>
        {NAV.slice(0, 8).map((item) => (
          <SidebarLink
            key={item.to}
            {...item}
            badge={
              item.to === '/achievements'
                ? claimableAchievements
                : item.to === '/missions'
                  ? claimableMissionCount
                  : item.to === '/advent'
                    ? adventGiftCount
                    : item.to === '/weekend'
                      ? weekendGiftCount
                      : undefined
            }
          />
        ))}
        <p className="eyebrow px-3 pb-1.5 pt-4">Univers</p>
        {NAV.slice(8).map((item) => (
          <SidebarLink
            key={item.to}
            {...item}
            badge={
              item.to === '/achievements'
                ? claimableAchievements
                : item.to === '/missions'
                  ? claimableMissionCount
                  : item.to === '/advent'
                    ? adventGiftCount
                    : item.to === '/weekend'
                      ? weekendGiftCount
                      : undefined
            }
          />
        ))}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <Link
          to="/collection"
          className="block rounded-lg border border-white/[0.06] bg-white/[0.025] p-3 transition hover:border-white/12"
        >
          <div className="flex items-center justify-between">
            <span className="eyebrow">Collection</span>
            <AnimatedNumber
              value={state.collection.length}
              format={(next) => Math.round(next).toLocaleString('fr-FR')}
              className="num text-[11px] text-white"
            />
          </div>
          <p className="mt-1 truncate text-[11px] text-muted">cartes possédées</p>
          <ProgressBar value={Math.min(1, state.collection.length / 1000)} className="mt-2" />
        </Link>
        <div className="mt-3 flex items-center justify-between gap-2 px-1">
          <Link
            to="/changelog"
            className="focus-ring rounded font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#6f7887] transition hover:text-white"
          >
            Nouveautés
          </Link>
          <span className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#565e6b]">v{APP_VERSION}</span>
        </div>
        <p className="mt-1 px-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#565e6b]">
          Sauvegarde locale · Paddock P2P
        </p>
      </div>
    </div>
  );

  return (
    <div className="app-bg grain min-h-dvh">
      <AnimatePresence initial={false}>
        <motion.div
          key={`route-${pathname}`}
          className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] origin-left bg-gradient-to-r from-racing via-[#ff684d] to-transparent"
          initial={{ scaleX: 0, opacity: 0.95 }}
          animate={{ scaleX: 1, opacity: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
        />
      </AnimatePresence>
      {!motionOff && (
        <motion.div
          key={`wipe-${pathname}`}
          className="pointer-events-none fixed inset-y-0 z-[45] w-[42vw] -skew-x-12 overflow-hidden"
          style={{
            left: '-58vw',
            background: `linear-gradient(90deg, transparent 0%, ${routeAccent}12 30%, ${routeAccent}38 48%, ${routeAccent}12 66%, transparent 100%)`,
          }}
          initial={{ x: 0, opacity: 0.9 }}
          animate={{ x: '165vw', opacity: 0 }}
          transition={{ duration: 0.68, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="route-timing-tower absolute inset-y-0 left-1/2 w-10 -translate-x-1/2" />
          <span className="route-scanlines absolute inset-0" />
        </motion.div>
      )}
      {!motionOff && (
        <motion.div
          key={`sector-${pathname}`}
          className="pointer-events-none fixed left-1/2 top-[4.25rem] z-[70] hidden -translate-x-1/2 items-center gap-1.5 sm:flex"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: [0, 1, 1, 0], y: 0 }}
          transition={{ duration: 0.8, times: [0, 0.18, 0.62, 1], ease: 'easeOut' }}
          aria-hidden
        >
          <span className="font-mono text-[7.5px] uppercase tracking-[0.24em]" style={{ color: routeAccent }}>
            {section === 'home' ? 'PIT LANE' : section.toUpperCase()}
          </span>
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <motion.span
              key={i}
              className="h-[2px] w-4 rounded-full"
              style={{ background: routeAccent }}
              initial={{ scaleX: 0, opacity: 0.25 }}
              animate={{ scaleX: [0, 1, 1], opacity: [0.25, 1, 0.28] }}
              transition={{ duration: 0.55, delay: i * 0.045, ease: [0.22, 1, 0.36, 1] }}
            />
          ))}
        </motion.div>
      )}
      <div className="relative z-[2] flex min-h-dvh">
        {/* desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-white/[0.05] bg-[#090b10] lg:block">
          {sidebar}
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-[50] border-b border-white/[0.05] bg-[#080a0e]/95 pt-safe">
            <div className="flex h-14 items-center gap-2 px-3 sm:h-16 sm:gap-3 sm:px-5">
              <div className="min-w-0 lg:hidden">
                <Logo />
              </div>

              <form onSubmit={submitSearch} className="relative ml-1 hidden max-w-xs flex-1 md:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher une carte, un pilote…"
                  className="h-9 w-full rounded-lg border border-white/[0.07] bg-white/[0.025] pl-9 pr-12 text-[12px] text-white outline-none transition placeholder:text-[#626a78] hover:border-white/15 focus:border-racing/40 focus:bg-white/[0.04] focus:ring-2 focus:ring-racing/10"
                  aria-label="Rechercher dans la collection"
                  aria-keyshortcuts="/ Control+K Meta+K"
                />
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] leading-none text-[#6f7887]">
                  /
                </kbd>
              </form>

              <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
                <PackPill />
                <WalletPill />
                <NotificationCenter />
                <Link
                  to="/settings"
                  className="focus-ring hidden h-8 w-8 items-center justify-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-[#c3c9d6] transition hover:text-white sm:flex"
                  aria-label="Paramètres"
                >
                  <Settings className="h-4 w-4" />
                </Link>
              </div>
            </div>
            <motion.div
              className="absolute inset-x-0 bottom-[-1px] h-[2px] origin-left bg-gradient-to-r from-racing via-[#ff684d] to-[#ffb4ad]/50"
              style={{ scaleX: motionOff ? scrollYProgress : smoothProgress }}
              aria-hidden
            />
          </header>

          <main className="mx-auto w-full max-w-[1480px] flex-1 px-3 pb-[calc(5.75rem+env(safe-area-inset-bottom))] pt-5 sm:px-6 sm:pt-8 lg:px-8 lg:pb-12">
            {/* One camera language for every route: the old page leaves on an
                accelerating curve, the next one settles in with a shorter
                deceleration. Reduced motion keeps a plain crossfade. */}
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                variants={motionOff ? undefined : routeVariants(routeVariant)}
                initial={motionOff ? { opacity: 0 } : 'hidden'}
                animate={motionOff ? { opacity: 1 } : 'show'}
                exit={motionOff ? { opacity: 0 } : 'exit'}
                transition={{ duration: motionOff ? 0.12 : undefined }}
                style={motionOff || section !== 'auctions' ? undefined : { transformPerspective: 1200 }}
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="hidden border-t border-white/[0.04] px-8 py-4 text-[10px] text-[#5a6270] lg:block">
            <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-2">
              <p>
                F1 LEGENDS — jeu de collection non officiel. Données historiques compilées, logos utilisés pour identifier les écuries.{" "}
                <Link to="/credits" className="underline transition hover:text-white">
                  Crédits photos
                </Link>
                <span className="mx-1.5 text-white/15">·</span>
                <Link to="/changelog" className="underline transition hover:text-white">
                  Nouveautés · v{APP_VERSION}
                </Link>
              </p>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.16em]">Sauvegarde locale · IndexedDB · Paddock P2P</p>
            </div>
          </footer>
        </div>
      </div>

      {/* mobile menu sheet */}
      <AnimatePresence>
        {more && (
          <motion.div
            className="fixed inset-0 z-[75] lg:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <motion.div
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
              onClick={() => setMore(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="sheet-depth absolute inset-x-0 bottom-0 max-h-[88dvh] overflow-y-auto rounded-t-2xl border-t border-white/10 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3"
              initial={{ y: '100%', rotateX: 8, scale: 0.98 }}
              animate={{ y: 0, rotateX: 0, scale: 1 }}
              exit={{ y: '100%', transition: { duration: 0.22, ease: EASE.in } }}
              transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.85 }}
              style={{ transformPerspective: 1200, transformOrigin: '50% 100%' }}
            >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/15" />
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <p className="eyebrow">Menu du jeu</p>
                <h2 className="display mt-1 text-[24px] uppercase leading-none text-white">Tout F1 Legends</h2>
              </div>
              <button
                onClick={() => setMore(false)}
                className="focus-ring flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 text-white/60"
                aria-label="Fermer le menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4 grid grid-cols-3 gap-2 rounded-xl border border-white/[0.07] bg-white/[0.025] p-3">
              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#6f7887]">Crédits</p>
                <AnimatedNumber
                  value={state.credits}
                  format={(next) => formatCredits(next)}
                  className="num mt-1 block truncate text-[14px] text-white"
                />
              </div>
              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#6f7887]">Cartes</p>
                <p className="num mt-1 truncate text-[14px] text-white">{state.collection.length}</p>
              </div>
              <div>
                <p className="font-mono text-[8px] uppercase tracking-[0.14em] text-[#6f7887]">Boosters</p>
                <p className="num mt-1 truncate text-[14px] text-white">{state.packs.available}</p>
              </div>
            </div>

            <motion.div
              className="grid grid-cols-3 gap-2"
              initial="hidden"
              animate="show"
              variants={{ hidden: {}, show: { transition: { staggerChildren: 0.028, delayChildren: 0.08 } } }}
            >
              {MORE_NAV.map((item) => (
                <motion.div
                  key={item.to}
                  variants={{
                    hidden: { opacity: 0, y: 14, scale: 0.94 },
                    show: { opacity: 1, y: 0, scale: 1, transition: { duration: DUR.base, ease: EASE.out } },
                  }}
                >
                  <Link
                    to={item.to}
                    onClick={() => setMore(false)}
                    className="menu-item focus-ring flex min-h-[76px] flex-col items-center justify-center gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-1 text-[10px] text-[#c3c9d6] hover:border-white/15 hover:bg-white/[0.05]"
                  >
                    <span className="relative">
                      <item.icon className="h-5 w-5 text-[#8b93a1]" />
                      {item.to === '/achievements' && claimableAchievements > 0 && (
                        <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-[#ffcc4d] shadow-[0_0_6px_#ffcc4d]" />
                      )}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                </motion.div>
              ))}
            </motion.div>

            <Link
              to="/collection"
              onClick={() => setMore(false)}
              className="mt-3 flex items-center justify-between rounded-xl border border-racing/30 bg-racing/[0.08] px-4 py-3 text-[12px] text-white"
            >
              <span className="flex items-center gap-2"><Layers className="h-4 w-4 text-racing" /> Ouvrir ma collection complète</span>
              <span className="num text-[11px] text-white/50">{state.collection.length}</span>
            </Link>

            <p className="mt-3 text-center font-mono text-[9px] uppercase tracking-[0.14em] text-[#565e6b]">
              Sauvegarde locale · Paddock P2P · v{APP_VERSION}
            </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* mobile nav */}
      <nav className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/[0.07] bg-[#090b10]/96 pb-safe lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 items-end px-1 pt-1.5">
          {MOBILE_NAV.map((item) => {
            if (item.more) {
              return (
                <button
                  key="more"
                  onClick={() => setMore(true)}
                  className={cx(
                    'focus-ring relative flex min-h-[54px] flex-col items-center justify-end gap-1 rounded-lg pb-1.5 text-[9px] transition-colors',
                    moreActive ? 'text-white' : 'text-[#6f7887]',
                  )}
                  aria-label="Ouvrir tout le menu"
                >
                  {moreActive && (
                    <motion.span
                      layoutId="mobile-tab-pill"
                      className="absolute top-0 h-0.5 w-6 rounded-full bg-racing shadow-[0_0_8px_rgba(225,6,0,0.8)]"
                    />
                  )}
                  <span className="relative">
                    <item.icon className={cx('h-[19px] w-[19px]', moreActive && 'text-racing')} />
                    {claimableAchievements > 0 && (
                      <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#ffcc4d] shadow-[0_0_6px_#ffcc4d]" />
                    )}
                  </span>
                  <span className={cx(moreActive && 'font-semibold')}>{item.label}</span>
                </button>
              );
            }
            return (
              <NavLink
                key={item.to}
                to={item.to!}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'focus-ring relative flex min-h-[54px] flex-col items-center justify-end gap-1 rounded-lg pb-1.5 text-[9px] transition-colors',
                    isActive ? 'text-white' : 'text-[#6f7887]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && !item.primary && (
                      <motion.span
                        layoutId="mobile-tab-pill"
                        className="absolute top-0 h-0.5 w-6 rounded-full bg-racing shadow-[0_0_8px_rgba(225,6,0,0.8)]"
                        transition={SPRING.snap}
                      />
                    )}
                    {item.primary ? (
                      <motion.span
                        className={cx(
                          'absolute -top-4 flex h-11 w-11 items-center justify-center rounded-full border-[4px] border-[#090b10] shadow-[0_8px_20px_-8px_rgba(225,6,0,0.9)]',
                          isActive ? 'bg-racing' : 'bg-[#1a1e27]',
                        )}
                        animate={{ scale: isActive ? 1.08 : 1, y: isActive ? -2 : 0 }}
                        whileTap={{ scale: 0.9 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                      >
                        <item.icon className={cx('h-5 w-5', isActive ? 'text-white' : 'text-racing')} />
                      </motion.span>
                    ) : (
                      <motion.span
                        animate={{ scale: isActive ? 1.12 : 1 }}
                        transition={{ type: 'spring', stiffness: 420, damping: 26 }}
                      >
                        <item.icon className={cx('h-[19px] w-[19px]', isActive ? 'text-racing' : 'text-[#6f7887]')} />
                      </motion.span>
                    )}
                    <span className={cx(isActive && 'font-semibold', item.primary && 'mt-6')}>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function SidebarLink({
  to,
  label,
  icon: Icon,
  end,
  badge,
}: {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  /** Small count bubble, used for the claimable achievement primes. */
  badge?: number;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          'focus-ring group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[12.5px] transition',
          isActive
            ? 'bg-gradient-to-r from-white/[0.075] to-white/[0.02] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]'
            : 'text-[#8b93a1] hover:bg-white/[0.03] hover:text-white',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="sidebar-active"
              className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-racing"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            />
          )}
          <Icon
            className={cx(
              'h-[16px] w-[16px] transition duration-200',
              isActive ? 'scale-105 text-white/90' : 'group-hover:scale-105 group-hover:text-white',
            )}
          />
          <span className="truncate">{label}</span>
          {Boolean(badge) && (
            <span className="ml-auto flex h-4 min-w-4 items-center justify-center rounded-full border border-[#ffcc4d]/30 bg-[#ffcc4d]/15 px-1 font-mono text-[8.5px] font-semibold text-[#ffd77a]">
              {badge! > 99 ? '99+' : badge}
            </span>
          )}
        </>
      )}
    </NavLink>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
}) {
  const showEyebrow = Boolean(eyebrow && eyebrow.trim().toLowerCase() !== title.trim().toLowerCase());
  const { pathname } = useLocation();
  const accent = ROUTE_ACCENT[pathname.split('/')[1] || 'home'] ?? '#e10600';
  return (
    <div className={cx('mb-5 flex flex-col gap-3 sm:mb-8 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {showEyebrow && (
          <motion.p
            className="eyebrow mb-2 flex items-center gap-2"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          >
            <motion.span
              className="inline-block h-[2px] rounded-full"
              style={{ background: accent }}
              initial={{ width: 0 }}
              animate={{ width: 18 }}
              transition={{ duration: 0.5, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            />
            {eyebrow}
          </motion.p>
        )}
        <motion.h1
          className="display text-[25px] leading-none tracking-tight text-white sm:text-[33px]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
        >
          {title}
        </motion.h1>
        {description && (
          <motion.p
            className="mt-2 max-w-xl text-[13px] leading-relaxed text-[#8b93a1] sm:mt-2.5"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.09, ease: [0.16, 1, 0.3, 1] }}
          >
            {description}
          </motion.p>
        )}
      </div>
      {actions && (
        <motion.div
          className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.13, ease: [0.16, 1, 0.3, 1] }}
        >
          {actions}
        </motion.div>
      )}
    </div>
  );
}
