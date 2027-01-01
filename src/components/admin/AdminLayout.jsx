import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  UserCheck,
  Briefcase,
  Users,
  Grid,
  ArrowUpDown,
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
} from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { ADMIN_MODULES, ROLE_META, canAccessModule } from './adminPermissions';
import { CommandPalette } from './CommandPalette';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { TOKENS } from '../../tokens';
import apnocityLogo from '../../assets/apnocity-logo.png';
import sangliHeritage from '../../assets/sangli-heritage.jpg';

const MODULE_ICONS = {
  dashboard: LayoutDashboard,
  approvals: UserCheck,
  ads: Briefcase,
  providers: Users,
  categories: Grid,
  'card-order': ArrowUpDown,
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
    return (
      <div className="admin-app min-h-screen bg-[#f7f4f7] text-[#3d0e31] flex items-center justify-center font-medium">
        Checking admin session...
      </div>
    );
  }
  if (!adminUser) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const newPaidCount = db.providers.filter((p) => p.status === 'active' && !p.adminReviewed).length;
  const pendingAdsCount = db.jobAds.filter((a) => a.status === 'pending_approval').length;

  const currentModule =
    ADMIN_MODULES.find((m) =>
      m.path === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(m.path)
    ) || ADMIN_MODULES[0];

  const hasAccess = canAccessModule(adminUser.role, currentModule.key);
  const roleInfo = ROLE_META[adminUser.role] || ROLE_META.super_admin;
  const allowedModules = ADMIN_MODULES.filter((m) => m.roles.includes(adminUser.role));

  const renderBadge = (key, compact, isActive) => {
    const count = key === 'approvals' ? newPaidCount : key === 'ads' ? pendingAdsCount : 0;
    if (!count) return null;
    if (compact) {
      return (
        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#ee6244] ring-2 ring-[#efeaf0]" />
      );
    }
    return (
      <span
        className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
          isActive
            ? 'bg-[#ee6244] text-white'
            : 'bg-[#f8e4e6] border border-[#e8cbd0] text-[#7a1f3d]'
        }`}
      >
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
        className={`relative flex flex-col h-full admin-sidebar-surface overflow-hidden transition-[width] duration-200 ease-out ${
          isMobile ? 'w-[min(280px,84vw)] rounded-r-[24px] shadow-2xl' : isMini ? 'w-[76px]' : 'w-[258px]'
        }`}
      >
        {/* Subtle bottom heritage bridge watermark */}
        {!isMini && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-[58px] inset-x-0 h-32 overflow-hidden opacity-45"
          >
            <img
              src={sangliHeritage}
              alt=""
              className="w-full h-full object-cover object-bottom mix-blend-multiply"
              style={{
                maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 15%, rgba(0,0,0,0.35) 65%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 15%, rgba(0,0,0,0.35) 65%, transparent 100%)',
              }}
            />
          </div>
        )}

        {/* Edge Collapse Toggle on Desktop */}
        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex fixed z-30 w-6 h-6 rounded-full bg-white border border-[#dfd6e1] text-[#3d0e31] hover:bg-[#3d0e31] hover:text-white hover:border-[#3d0e31] items-center justify-center shadow-sm transition-all duration-200"
            style={{ top: '26px', left: isMini ? '64px' : '246px' }}
          >
            {collapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
          </button>
        )}

        {/* Brand Header */}
        <div
          className={`relative z-10 px-4 pt-5 pb-3.5 flex items-center shrink-0 ${
            isMini ? 'justify-center' : 'justify-between'
          }`}
        >
          <Link to="/admin" className="flex items-center gap-2.5 min-w-0">
            <img
              src={apnocityLogo}
              alt="apnocity"
              className="w-9 h-9 rounded-[11px] object-cover shrink-0 shadow-[0_6px_16px_-6px_rgba(238,98,68,0.45)]"
            />
            {!isMini && (
              <div className="min-w-0">
                <p className="font-editorial font-bold text-[19px] leading-tight text-[#2e0a24] truncate whitespace-nowrap">
                  Apnocity
                </p>
                <p className="text-[9.5px] font-semibold tracking-[0.14em] uppercase text-[#6e5c6c] truncate whitespace-nowrap mt-0.5">
                  Admin Portal
                </p>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1.5 rounded-lg text-[#3d0e31] hover:bg-[#e5dce7]"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Quick Command Search Bar */}
        <div className="relative z-10 px-3.5 pb-2 shrink-0">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className={`w-full flex items-center ${
              isMini ? 'justify-center px-0 py-2.5' : 'justify-between px-3 py-2'
            } rounded-xl bg-white/80 hover:bg-white border border-[#ded4e0] text-xs text-[#6e5d6c] shadow-[0_1px_2px_rgba(46,10,36,0.03)] transition-colors`}
            title="Search modules, providers & ads (Ctrl+K)"
          >
            <span className="flex items-center gap-2 whitespace-nowrap">
              <Search className="w-3.5 h-3.5 text-[#5b4858] shrink-0" />
              {!isMini && <span>Quick search...</span>}
            </span>
            {!isMini && (
              <kbd className="px-1.5 py-0.5 rounded bg-[#f1ebf2] border border-[#e2d8e4] text-[10px] font-sans font-semibold text-[#5b4858]">
                ⌘K
              </kbd>
            )}
          </button>
        </div>

        {/* Navigation List */}
        <nav
          className="relative z-10 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain thin-scroll px-3.5 py-2 space-y-4"
          aria-label="Admin modules"
        >
          {groups.map((grp) => {
            const mods = allowedModules.filter((m) => m.group === grp);
            if (!mods.length) return null;
            return (
              <div key={grp} className="space-y-1">
                {!isMini && (
                  <p className="px-2.5 pb-1 text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#6d5d6b] whitespace-nowrap">
                    {GROUP_LABELS[grp]}
                  </p>
                )}
                <div className="space-y-0.5">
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
                            isMini ? 'justify-center px-2 py-2.5' : 'gap-3 px-3 py-2.5'
                          } rounded-xl text-[13px] transition-all duration-150 ${
                            isActive
                              ? 'admin-nav-active font-semibold'
                              : 'text-[#311f2e] font-medium hover:bg-white/65 hover:text-[#2e0a24]'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <Icon
                              className={`w-[17px] h-[17px] shrink-0 ${isActive ? 'text-white' : 'text-[#4a3647]'}`}
                              strokeWidth={isActive ? 2 : 1.75}
                              aria-hidden="true"
                            />
                            {!isMini && <span className="truncate whitespace-nowrap">{mod.label}</span>}
                            {renderBadge(mod.key, isMini, isActive)}
                          </>
                        )}
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Profile */}
        <div className="relative z-10 px-3.5 py-3 border-t border-[#dfd6e1] bg-[#ede7ee]/85 backdrop-blur-sm shrink-0">
          <div
            className={`flex items-center ${
              isMini ? 'flex-col gap-2' : 'justify-between gap-2'
            } px-1 py-0.5`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#3d0e31] text-white text-xs font-bold flex items-center justify-center shrink-0 shadow-sm">
                {initials}
              </div>
              {!isMini && (
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#2e0a24] truncate whitespace-nowrap">{adminUser.name}</p>
                  <p className="text-[10.5px] text-[#6d5d6b] truncate whitespace-nowrap">{roleInfo.label}</p>
                </div>
              )}
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!isMini && (
                <Link
                  to="/"
                  title="Back to Landing Page"
                  className="p-1.5 rounded-lg text-[#564353] hover:text-[#2e0a24] hover:bg-white/75 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={logoutAdmin}
                title="Sign Out"
                className="p-1.5 rounded-lg text-[#d94d32] hover:bg-[#f9e6e4] transition-colors"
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
    <div className="admin-app relative min-h-screen lg:h-screen lg:overflow-hidden text-[#2b1e28] overflow-x-hidden">
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Main Layout */}
      <div className="relative z-10 flex min-h-screen lg:h-full">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block shrink-0 h-full">{renderSidebarInner(false)}</aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex overflow-hidden overscroll-contain" role="presentation">
            <div
              className="fixed inset-0 bg-[#2e0a24]/35 backdrop-blur-[2px] touch-none"
              onClick={() => setSidebarOpen(false)}
            />
            <div
              ref={mobileDrawerRef}
              className="relative z-10 h-full overflow-hidden overscroll-contain"
              role="dialog"
              aria-modal="true"
              aria-label="Admin navigation"
            >
              {renderSidebarInner(true)}
            </div>
          </div>
        )}

        {/* Right Main Open Canvas */}
        <div className="flex-1 min-w-0 flex flex-col lg:h-full overflow-x-clip lg:overflow-hidden relative">
          {/* Heritage Bridge Header Watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute top-0 right-0 w-[68%] sm:w-[58%] lg:w-[56%] max-w-[780px] h-[145px] sm:h-[160px] overflow-hidden opacity-55"
          >
            <img
              src={sangliHeritage}
              alt=""
              className="w-full h-full object-cover object-[center_42%] mix-blend-multiply"
              style={{
                maskImage: 'linear-gradient(to left, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0.3) 78%, transparent 100%)',
                WebkitMaskImage: 'linear-gradient(to left, rgba(0,0,0,0.95) 45%, rgba(0,0,0,0.3) 78%, transparent 100%)',
              }}
            />
          </div>

          <header className="relative z-20 shrink-0 px-4 sm:px-7 lg:px-8 pt-4 sm:pt-5 pb-3.5 sm:pb-4 border-b border-[#e5dce6]/80 flex flex-wrap items-start sm:items-end justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0 flex-1">
              <button
                type="button"
                ref={mobileMenuButtonRef}
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden mt-1 p-2 rounded-xl bg-white border border-[#dfd6e1] text-[#3d0e31] shadow-sm shrink-0"
                aria-label="Open admin menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <div className="hidden sm:flex items-center gap-3 mb-0.5">
                  <span className="text-[10px] font-semibold tracking-[0.16em] uppercase text-[#6f5d6d] whitespace-nowrap">
                    Apnocity / Admin Portal
                  </span>
                  <span aria-hidden="true" className="h-px w-24 lg:w-36 bg-[#dfd5e1]" />
                </div>
                <h1 className="font-editorial font-extrabold text-[28px] sm:text-[40px] lg:text-[44px] leading-[1.06] tracking-[-0.02em] text-[#2e0a24] truncate">
                  {currentModule.label}
                </h1>
                <p className="text-[11.5px] sm:text-[13px] text-[#5e4d5c] font-medium truncate hidden sm:block mt-1">
                  Sangli Region &bull; Admin Approval Before Ads Go Live &bull; Full Visibility
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 self-center sm:self-start sm:mt-1">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold shadow-[0_1px_2px_rgba(46,10,36,0.04)] ${
                  dbStatus === 'connected'
                    ? 'bg-[#e3efe0] border-[#c4dfc0] text-[#245320]'
                    : dbStatus === 'error'
                    ? 'bg-[#f9e6e8] border-[#eac7cc] text-[#9b2236]'
                    : 'bg-[#fbeee6] border-[#edd0bc] text-[#8c471b]'
                }`}
                title={dbError || 'Firebase Cloud Firestore (mycity-89136)'}
                role="status"
                aria-label={dbStatus === 'connected' ? 'Firestore connected' : dbStatus === 'error' ? 'Firestore error' : 'Firestore connecting'}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    dbStatus === 'connected'
                      ? 'bg-[#2f7d24]'
                      : dbStatus === 'error'
                      ? 'bg-[#c0392b]'
                      : 'bg-[#e07a34] animate-pulse'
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
              <span className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/90 border border-[#ded5e0] text-xs font-medium text-[#3b2938] shadow-[0_1px_2px_rgba(46,10,36,0.04)]">
                <Calendar className="w-3.5 h-3.5 text-[#4e384a]" />
                <span>{currentMonth}</span>
              </span>
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 rounded-full bg-[#3d0e31] hover:bg-[#521642] text-white text-xs font-semibold shadow-[0_4px_12px_-4px_rgba(61,14,49,0.5)] transition-colors whitespace-nowrap"
              >
                <span className="hidden sm:inline">View Site</span>
                <span className="inline sm:hidden">Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </header>

          <main className="relative z-10 flex-1 overflow-y-auto thin-scroll px-4 sm:px-7 lg:px-8 py-4 sm:py-5">
            {(dbError || writeError) && (
              <div
                role="alert"
                className="mb-4 px-4 py-3 rounded-2xl bg-[#f9e6e8] border border-[#e8c3c9] text-xs text-[#8f1f33] flex items-center justify-between gap-3"
              >
                <span>
                  <strong>Firestore Notice:</strong> {writeError || dbError}
                </span>
                {writeError && (
                  <button
                    type="button"
                    onClick={clearWriteError}
                    className="px-2.5 py-1 rounded-lg bg-[#8f1f33] hover:bg-[#731829] text-white font-semibold shrink-0"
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
                initial={reducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              >
                <Outlet />
              </motion.div>
            ) : (
              <div className="max-w-md mx-auto mt-12 glass-card rounded-[22px] p-8 text-center space-y-3 border-[#e6c8ce]">
                <div className="w-12 h-12 rounded-2xl bg-[#f9e6e8] text-[#9b2236] flex items-center justify-center mx-auto">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="font-editorial font-bold text-xl text-[#2e0a24]">Access Restricted</h2>
                <p className="text-sm text-[#5c4a59]">
                  Your current role (<strong>{roleInfo.label}</strong>) does not have permission to access{' '}
                  <strong>{currentModule.label}</strong>.
                </p>
                <Link
                  to="/admin"
                  className="inline-block mt-2 px-5 py-2.5 rounded-full bg-[#3d0e31] hover:bg-[#521642] text-white text-xs font-bold"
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
