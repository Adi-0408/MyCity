import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  UserCheck,
  Briefcase,
  Users,
  Grid,
  MapPin,
  UserCircle,
  IndianRupee,
  BarChart3,
  Shield,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Lock,
  ChevronLeft,
  ChevronRight,
  Search,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { ADMIN_MODULES, ROLE_META, canAccessModule } from './adminPermissions';
import { CommandPalette } from './CommandPalette';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { TOKENS } from '../../tokens';
import apnocityLogo from '../../assets/apnocity-logo.png';

const MODULE_ICONS = {
  dashboard: LayoutDashboard,
  approvals: UserCheck,
  ads: Briefcase,
  providers: Users,
  categories: Grid,
  locations: MapPin,
  customers: UserCircle,
  payments: IndianRupee,
  reports: BarChart3,
  users: Shield,
};

const GROUP_LABELS = {
  daily: 'Core Operations',
  ops: 'Directory & Users',
  setup: 'Platform Setup',
  finance: 'Finance & Analytics',
};

export function AdminLayout() {
  const { db, dbStatus, dbError, writeError, clearWriteError, adminUser, authReady, logoutAdmin } = useMyCityStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const mobileMenuButtonRef = useRef(null);
  const mobileDrawerRef = useRef(null);
  const reducedMotion = usePrefersReducedMotion();
  const location = useLocation();
  const currentMonth = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric' }).format(new Date());

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (!sidebarOpen) return;
    const drawer = mobileDrawerRef.current;
    const html = document.documentElement;
    const body = document.body;
    const scrollY = window.scrollY;
    const previousHtmlOverflow = html.style.overflow;
    const previousHtmlOverscroll = html.style.overscrollBehavior;
    const previousBodyOverflow = body.style.overflow;
    const previousBodyPosition = body.style.position;
    const previousBodyTop = body.style.top;
    const previousBodyLeft = body.style.left;
    const previousBodyRight = body.style.right;
    const previousBodyWidth = body.style.width;
    const previousBodyOverscroll = body.style.overscrollBehavior;

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    body.style.overscrollBehavior = 'none';

    drawer?.querySelector('button, a')?.focus();
    const onDrawerKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false);
        return;
      }
      if (event.key !== 'Tab' || !drawer) return;
      const items = [...drawer.querySelectorAll('a[href], button:not([disabled])')];
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', onDrawerKeyDown);
    return () => {
      html.style.overflow = previousHtmlOverflow;
      html.style.overscrollBehavior = previousHtmlOverscroll;
      body.style.overflow = previousBodyOverflow;
      body.style.position = previousBodyPosition;
      body.style.top = previousBodyTop;
      body.style.left = previousBodyLeft;
      body.style.right = previousBodyRight;
      body.style.width = previousBodyWidth;
      body.style.overscrollBehavior = previousBodyOverscroll;
      window.scrollTo(0, scrollY);
      document.removeEventListener('keydown', onDrawerKeyDown);
      mobileMenuButtonRef.current?.focus();
    };
  }, [sidebarOpen]);

  if (!authReady) {
    return <div className="admin-app min-h-screen bg-[#0B051A] text-slate-300 flex items-center justify-center">Checking admin session...</div>;
  }
  if (!adminUser) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const newPaidCount = db.providers.filter((p) => p.status === 'active' && !p.adminReviewed).length;
  const liveAdsUnreviewed = db.jobAds.filter((a) => a.status === 'live' && a.adminReviewed === false).length;

  const currentModule =
    ADMIN_MODULES.find((m) =>
      m.path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(m.path)
    ) || ADMIN_MODULES[0];

  const hasAccess = canAccessModule(adminUser.role, currentModule.key);
  const roleInfo = ROLE_META[adminUser.role] || ROLE_META.super_admin;
  const allowedModules = ADMIN_MODULES.filter((m) => m.roles.includes(adminUser.role));

  const renderBadge = (key, compact) => {
    const count = key === 'approvals' ? newPaidCount : key === 'ads' ? liveAdsUnreviewed : 0;
    if (!count) return null;
    if (compact) {
      return (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#9333EA] ring-2 ring-[#12082B]" />
      );
    }
    return (
      <span className="ml-auto px-2 py-0.5 rounded-full bg-[#9333EA]/20 border border-[#9333EA]/40 text-[#F5D0FE] text-[10px] font-bold shrink-0">
        {count}
      </span>
    );
  };

  const groups = ['daily', 'ops', 'setup', 'finance'];

  const renderSidebarInner = (isMobile = false) => {
    const isMini = !isMobile && collapsed;
    const initials = adminUser.name
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

    return (
      <div
        className={`relative flex flex-col h-full glass-panel rounded-[20px] sm:rounded-[24px] transition-[width] duration-200 ease-out ${
          isMobile ? 'w-[min(280px,84vw)]' : isMini ? 'w-[76px]' : 'w-[268px]'
        }`}
      >
        {/* Edge Collapse Toggle on Desktop */}
        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex absolute -right-3.5 top-6 z-30 w-7 h-7 rounded-full bg-[#1E293B] border border-white/20 text-white hover:bg-[#9333EA] hover:border-[#9333EA] items-center justify-center shadow-lg transition-colors"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        )}

        {/* Brand Header */}
        <div
          className={`h-[68px] px-4 border-b border-white/10 flex items-center shrink-0 ${
            isMini ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
            <img
              src={apnocityLogo}
              alt="apnocity"
              className="w-9 h-9 rounded-[11px] object-cover shrink-0 shadow-[0_6px_20px_-6px_rgba(217,70,239,0.55)] ring-1 ring-white/15"
            />
            {!isMini && (
              <div className="min-w-0">
                <p className="font-heading font-bold text-sm text-white truncate whitespace-nowrap">
                  Apno
                  <span className="bg-gradient-to-r from-[#FF9E00] via-[#FF2E93] to-[#A855F7] bg-clip-text text-transparent">
                    city
                  </span>
                </p>
                <p className="text-[10px] text-purple-200/70 truncate whitespace-nowrap">Admin Portal</p>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Quick Command Search Bar */}
        <div className="px-3 pt-3 shrink-0">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className={`w-full flex items-center ${
              isMini ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'
            } rounded-xl bg-white/[0.05] hover:bg-white/[0.09] border border-white/10 text-xs text-slate-400 transition-colors`}
            title="Search modules, providers & ads (Ctrl+K)"
          >
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Search className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              {!isMini && <span>Quick search...</span>}
            </span>
            {!isMini && (
              <kbd className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] font-mono text-slate-300">⌘K</kbd>
            )}
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 overflow-y-auto overflow-x-hidden overscroll-contain thin-scroll p-3 space-y-3.5" aria-label="Admin modules">
          {groups.map((grp) => {
            const mods = allowedModules.filter((m) => m.group === grp);
            if (!mods.length) return null;
            return (
              <div key={grp} className="space-y-1">
                {!isMini && (
                  <p className="px-2.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                    {GROUP_LABELS[grp]}
                  </p>
                )}
                {mods.map((mod) => {
                  const Icon = MODULE_ICONS[mod.key] || LayoutDashboard;
                  return (
                    <NavLink
                      key={mod.key}
                      to={mod.path}
                      end={mod.path === '/admin'}
                      onClick={() => setSidebarOpen(false)}
                      title={isMini ? mod.label : undefined}
                      className={({ isActive }) =>
                        `relative flex items-center ${
                          isMini ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2'
                        } rounded-xl text-sm font-medium transition-colors ${
                          isActive
                            ? 'coral-pill-glow text-white'
                            : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      {!isMini && <span className="truncate whitespace-nowrap">{mod.label}</span>}
                      {renderBadge(mod.key, isMini)}
                    </NavLink>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Bottom Profile */}
        <div className="p-3 border-t border-white/10 space-y-2.5 shrink-0">

          <div
            className={`flex items-center ${
              isMini ? 'flex-col gap-2' : 'justify-between gap-2'
            } px-1 py-0.5`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full coral-pill-glow text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials}
              </div>
              {!isMini && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate whitespace-nowrap">{adminUser.name}</p>
                  <p className="text-[10px] text-slate-400 truncate whitespace-nowrap">{roleInfo.label}</p>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!isMini && (
                <Link
                  to="/"
                  title="Back to Landing Page"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={logoutAdmin}
                title="Sign Out"
                className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="admin-app relative min-h-screen lg:h-screen lg:overflow-hidden bg-[#0B051A] text-slate-100 overflow-x-hidden">
      {/* Ambient Frosted Glass Backdrop */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden">
        <div
          className="absolute -top-40 -left-40 w-[560px] h-[560px] rounded-full opacity-35 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #4C1D95 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-32 -right-24 w-[580px] h-[580px] rounded-full opacity-35 blur-[130px]"
          style={{ background: 'radial-gradient(circle, #9333EA 0%, #E11D84 45%, transparent 75%)' }}
        />
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[700px] h-[340px] rounded-full opacity-15 blur-[140px]"
          style={{ background: 'radial-gradient(circle, #0EA5E9 0%, transparent 70%)' }}
        />
      </div>

      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Main Floating Layout aligned flush top & bottom on desktop */}
      <div className="relative z-10 max-w-[1600px] mx-auto p-2 sm:p-4 lg:p-5 flex gap-4 sm:gap-5 min-h-screen lg:h-full">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block shrink-0 h-full">{renderSidebarInner(false)}</aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex p-2.5 sm:p-3 overflow-hidden overscroll-contain" role="presentation">
            <div className="fixed inset-0 bg-black/75 backdrop-blur-sm touch-none" onClick={() => setSidebarOpen(false)} />
            <div ref={mobileDrawerRef} className="relative z-10 h-full overflow-hidden overscroll-contain" role="dialog" aria-modal="true" aria-label="Admin navigation">{renderSidebarInner(true)}</div>
          </div>
        )}

        {/* Right Main Frosted Panel */}
        <div className="flex-1 min-w-0 glass-panel rounded-[20px] sm:rounded-[24px] flex flex-col lg:h-full overflow-x-clip lg:overflow-hidden">
          <header className="sticky top-0 z-20 lg:static shrink-0 min-h-[60px] sm:min-h-[72px] px-3 sm:px-6 border-b border-white/10 bg-[#150A30]/95 backdrop-blur-md lg:bg-white/[0.02] lg:backdrop-blur-none flex items-center justify-between gap-2 sm:gap-3 py-2 rounded-t-[20px] lg:rounded-t-none">
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
              <button
                type="button"
                ref={mobileMenuButtonRef}
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-white/10 border border-white/15 text-white shrink-0"
                aria-label="Open admin menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-heading font-bold text-base sm:text-xl text-white truncate">
                  {currentModule.label}
                </h1>
                <p className="text-[11px] text-slate-400 truncate hidden sm:block">
                  Sangli Region • Instant Live After Payment • Full Admin Visibility
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border text-xs font-semibold ${
                  dbStatus === 'connected'
                    ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-300'
                    : dbStatus === 'error'
                    ? 'bg-rose-500/15 border-rose-400/30 text-rose-300'
                    : 'bg-amber-500/10 border-amber-400/25 text-amber-200'
                }`}
                title={dbError || 'Firebase Cloud Firestore (mycity-89136)'}
                role="status"
                aria-label={dbStatus === 'connected' ? 'Firestore connected' : dbStatus === 'error' ? 'Firestore error' : 'Firestore connecting'}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    dbStatus === 'connected'
                      ? 'bg-emerald-400'
                      : dbStatus === 'error'
                      ? 'bg-rose-400'
                      : 'bg-amber-400 animate-pulse'
                  }`}
                />
                <span className="hidden sm:inline">
                  {dbStatus === 'connected'
                    ? 'Firestore Live'
                    : dbStatus === 'seeding'
                    ? 'Seeding DB...'
                    : dbStatus === 'error'
                    ? 'DB Error'
                    : 'Connecting...'}
                </span>
              </span>
              <span className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] border border-white/10 text-xs text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-[#FFB800]" />
                <span>{currentMonth}</span>
              </span>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-4 py-1.5 rounded-full coral-pill-glow text-white text-xs font-bold hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <span className="hidden sm:inline">View Site</span>
                <span className="inline sm:hidden">Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto thin-scroll p-3 sm:p-6 lg:p-7">
            {(dbError || writeError) && (
              <div
                role="alert"
                className="mb-4 px-4 py-3 rounded-2xl bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200 flex items-center justify-between gap-3"
              >
                <span>
                  <strong>Firestore Notice:</strong> {writeError || dbError}
                </span>
                {writeError && (
                  <button
                    type="button"
                    onClick={clearWriteError}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold shrink-0"
                  >
                    Dismiss
                  </button>
                )}
              </div>
            )}
            {hasAccess ? (
              <motion.div
                key={location.pathname}
                className="admin-module"
                initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: TOKENS.motion.quick, ease: TOKENS.motion.ease }}
              >
                <Outlet />
              </motion.div>
            ) : (
              <div className="max-w-md mx-auto mt-12 glass-card rounded-[22px] p-8 text-center space-y-3 border-rose-500/30">
                <div className="w-12 h-12 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="font-heading font-bold text-lg text-white">Access Restricted</h2>
                <p className="text-sm text-slate-300">
                  Your current role (<strong>{roleInfo.label}</strong>) does not have permission to access{' '}
                  <strong>{currentModule.label}</strong>.
                </p>
                <Link
                  to="/admin"
                  className="inline-block mt-2 px-5 py-2.5 rounded-full coral-pill-glow text-white text-xs font-bold"
                >
                  Return to Dashboard
                </Link>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
