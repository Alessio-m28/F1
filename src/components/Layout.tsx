import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  Coins,
  Gavel,
  Home,
  Layers,
  Laugh,
  LineChart,
  Menu,
  Package,
  Search,
  Settings,
  ShoppingBag,
  Timer,
  Trophy,
  X,
} from 'lucide-react';
import { PACK_TIMER } from '../data/packs';
import { msUntilNextPack } from '../services/packs';
import { useGame, useNow } from '../hooks/useGame';
import { formatCredits, formatDuration } from '../utils/format';
import { cx } from './ui';

const NAV = [
  { to: '/', label: 'Accueil', icon: Home, end: true },
  { to: '/packs', label: 'Boosters', icon: Package },
  { to: '/collection', label: 'Ma Collection', icon: Layers },
  { to: '/market', label: 'Marché', icon: ShoppingBag },
  { to: '/auctions', label: 'Enchères', icon: Gavel },
  { to: '/trading', label: 'Échanges', icon: ArrowLeftRight },
  { to: '/stats', label: 'Statistiques', icon: LineChart },
  { to: '/hall', label: 'Panthéon', icon: Trophy },
  { to: '/memes', label: 'Collection Meme', icon: Laugh },
  { to: '/settings', label: 'Paramètres', icon: Settings },
];

const MOBILE_NAV = [
  { to: '/', label: 'Accueil', icon: Home, end: true },
  { to: '/packs', label: 'Boosters', icon: Package },
  { to: '/collection', label: 'Collection', icon: Layers },
  { to: '/market', label: 'Marché', icon: ShoppingBag },
  { to: '/auctions', label: 'Enchères', icon: Gavel },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/" className="focus-ring group flex items-center gap-2.5 rounded-lg" aria-label="F1 LEGENDS — accueil">
      <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg bg-gradient-to-br from-[#ff1a10] to-[#8f0400] shadow-[0_8px_24px_-8px_rgba(225,6,0,0.9)]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="currentColor" aria-hidden>
          <path d="M2.2 17.4h19.6l-2.3-4.4h-7.6l-2-2.9H4.6L2.2 17.4zm4.4 2.2a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0zm9.9 0a1.9 1.9 0 1 0 3.8 0 1.9 1.9 0 0 0-3.8 0z" />
        </svg>
        <span className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/25 to-transparent opacity-0 transition group-hover:opacity-100" />
      </span>
      {!compact && (
        <span className="leading-none">
          <span className="display block text-[15px] uppercase tracking-[0.08em] text-white">
            F1 <span className="text-racing">Legends</span>
          </span>
          <span className="mt-1 block font-mono text-[7.5px] uppercase tracking-[0.28em] text-[#6f7887]">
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
      className="focus-ring group flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 transition hover:border-white/20 hover:bg-white/[0.07]"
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
      className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5"
      title="Votre portefeuille F1 Credits"
    >
      <Coins className="h-4 w-4 text-[#ffcc4d]" />
      <span className="num text-[12px] font-semibold text-white">{formatCredits(state.credits)}</span>
    </div>
  );
}

export function Layout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [drawer, setDrawer] = useState(false);
  const [search, setSearch] = useState('');
  const { state } = useGame();

  useEffect(() => {
    setDrawer(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setDrawer(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [drawer]);

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const term = search.trim();
    if (!term) return;
    navigate(`/collection?q=${encodeURIComponent(term)}`);
    setSearch('');
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo />
        <button className="focus-ring rounded-md p-1 text-muted lg:hidden" onClick={() => setDrawer(false)} aria-label="Fermer le menu">
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2">
        <p className="eyebrow px-3 pb-2 pt-3">Jeu</p>
        {NAV.slice(0, 7).map((item) => (
          <SidebarLink key={item.to} {...item} />
        ))}
        <p className="eyebrow px-3 pb-2 pt-5">Univers</p>
        {NAV.slice(7).map((item) => (
          <SidebarLink key={item.to} {...item} />
        ))}
      </nav>

      <div className="border-t border-white/[0.06] p-3">
        <Link
          to="/collection"
          className="block rounded-lg border border-white/[0.07] bg-gradient-to-br from-white/[0.06] to-transparent p-3 transition hover:border-white/15"
        >
          <div className="flex items-center justify-between">
            <span className="eyebrow">Collection</span>
            <span className="num text-[11px] text-white">{state.collection.length}</span>
          </div>
          <p className="mt-1 truncate text-[11px] text-muted">cartes possédées</p>
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-racing to-[#ff7a3d]"
              style={{ width: `${Math.min(100, (state.collection.length / 1000) * 100)}%` }}
            />
          </div>
        </Link>
        <p className="mt-3 px-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-[#565e6b]">
          Données locales · v1.0
        </p>
      </div>
    </div>
  );

  return (
    <div className="app-bg grain min-h-screen">
      <div className="relative z-[2] flex min-h-screen">
        {/* desktop sidebar */}
        <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 border-r border-white/[0.06] bg-[#080a0e]/80 backdrop-blur-xl lg:block">
          {sidebar}
        </aside>

        {/* mobile drawer */}
        {drawer && (
          <div className="fixed inset-0 z-[70] lg:hidden">
            <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setDrawer(false)} />
            <aside className="absolute left-0 top-0 h-full w-[280px] border-r border-white/10 bg-[#080a0e] shadow-2xl">
              {sidebar}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-[50] border-b border-white/[0.06] bg-[#06070a]/80 backdrop-blur-xl">
            <div className="flex h-16 items-center gap-2 px-3 sm:gap-3 sm:px-5">
              <button
                className="focus-ring -ml-1 rounded-lg p-2 text-[#c3c9d6] hover:bg-white/[0.06] lg:hidden"
                onClick={() => setDrawer(true)}
                aria-label="Ouvrir le menu"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="lg:hidden">
                <Logo compact />
              </div>

              <form onSubmit={submitSearch} className="relative ml-1 hidden max-w-xs flex-1 md:block">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6f7887]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher une carte, un pilote…"
                  className="h-9 w-full rounded-lg border border-white/[0.08] bg-white/[0.035] pl-9 pr-3 text-[12px] text-white outline-none transition placeholder:text-[#626a78] focus:border-racing/50 focus:bg-white/[0.06]"
                  aria-label="Rechercher dans la collection"
                />
              </form>

              <div className="ml-auto flex items-center gap-2 sm:gap-2.5">
                <PackPill />
                <WalletPill />
                <Link
                  to="/settings"
                  className="focus-ring hidden h-9 w-9 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-[#c3c9d6] transition hover:text-white sm:flex"
                  aria-label="Paramètres"
                >
                  <Settings className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1560px] flex-1 px-3 pb-28 pt-5 sm:px-5 sm:pt-7 lg:pb-10">
            <Outlet />
          </main>

          <footer className="hidden border-t border-white/[0.05] px-5 py-5 text-[10.5px] text-[#5f6774] lg:block">
            <div className="mx-auto flex max-w-[1560px] flex-wrap items-center justify-between gap-2">
              <p>F1 LEGENDS — jeu de collection non officiel. Données historiques compilées, aucun logo officiel.</p>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.16em]">Sauvegarde locale · IndexedDB</p>
            </div>
          </footer>
        </div>
      </div>

      {/* mobile nav */}
      <nav className="fixed inset-x-0 bottom-0 z-[60] border-t border-white/[0.08] bg-[#070910]/95 backdrop-blur-xl lg:hidden">
        <div className="mx-auto grid max-w-md grid-cols-5 px-1 pb-[max(6px,env(safe-area-inset-bottom))] pt-1.5">
          {MOBILE_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cx(
                  'flex flex-col items-center gap-1 rounded-lg py-1.5 text-[9.5px] transition',
                  isActive ? 'text-white' : 'text-[#6f7887]',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon className={cx('h-[18px] w-[18px]', isActive && 'text-racing')} />
                  <span className={cx(isActive && 'font-medium')}>{item.label}</span>
                  <span className={cx('h-0.5 w-4 rounded-full', isActive ? 'bg-racing' : 'bg-transparent')} />
                </>
              )}
            </NavLink>
          ))}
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
}: {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
}) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cx(
          'focus-ring group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-[12.5px] transition',
          isActive
            ? 'bg-gradient-to-r from-white/[0.09] to-transparent text-white'
            : 'text-[#8b93a1] hover:bg-white/[0.04] hover:text-white',
        )
      }
    >
      {({ isActive }) => (
        <>
          <span
            className={cx(
              'absolute left-0 top-1/2 h-5 w-[2px] -translate-y-1/2 rounded-full transition-opacity',
              isActive ? 'bg-racing opacity-100' : 'opacity-0',
            )}
          />
          <Icon className={cx('h-[16px] w-[16px] transition', isActive ? 'text-racing' : 'group-hover:text-white')} />
          <span className="truncate">{label}</span>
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
  return (
    <div className={cx('mb-5 flex flex-col gap-3 sm:mb-6 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="display text-[26px] leading-none tracking-tight text-white sm:text-[32px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[12.5px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
