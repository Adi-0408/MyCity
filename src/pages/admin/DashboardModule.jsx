import { Link } from 'react-router-dom';
import {
  UserCheck,
  Briefcase,
  Users,
  IndianRupee,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useMyCityStore } from '../../data/store';
import {
  getProviderAnswers,
  resolveProviderCategory,
  resolveProviderTown,
} from '../../components/admin/providerLookup';
import { canAccessModule } from '../../components/admin/adminPermissions';
import { GradientBarChart, AnimatedDonutRing } from '../../components/admin/AdminCharts';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';

export function DashboardModule() {
  const { db, adminUser } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();

  const newPaidProviders = db.providers.filter((p) => p.status === 'active' && !p.adminReviewed);
  const activeProviders = db.providers.filter((p) => p.status === 'active');
  const liveAds = db.jobAds.filter((a) => a.status === 'live');
  const inspectedCount = db.providers.filter((p) => p.adminReviewed).length;
  const inspectedPct = db.providers.length ? Math.round((inspectedCount / db.providers.length) * 100) : 100;

  const netRevenue = db.payments
    .filter((p) => p.status === 'paid')
    .reduce((acc, p) => acc + Number(p.total || 0), 0);

  const kpis = [
    {
      label: 'Collected Revenue',
      value: `₹${netRevenue.toLocaleString('en-IN')}`,
      delta: '+18%',
      deltaGood: true,
      icon: IndianRupee,
      badgeBg: 'bg-rose-500/20 text-rose-300 border-rose-400/30',
      to: canAccessModule(adminUser.role, 'payments') ? '/admin/payments' : null,
    },
    {
      label: 'New Paid Submissions',
      value: newPaidProviders.length,
      delta: 'Live now',
      deltaGood: true,
      icon: UserCheck,
      badgeBg: 'bg-violet-500/20 text-violet-300 border-violet-400/30',
      to: canAccessModule(adminUser.role, 'approvals') ? '/admin/approvals' : null,
    },
    {
      label: 'Live Service Pros',
      value: activeProviders.length,
      delta: `${db.categories.filter((c) => c.status === 'published').length} cats`,
      deltaGood: true,
      icon: Users,
      badgeBg: 'bg-amber-500/20 text-amber-300 border-amber-400/30',
      to: canAccessModule(adminUser.role, 'providers') ? '/admin/providers' : null,
    },
    {
      label: 'Live Job Ads',
      value: liveAds.length,
      delta: 'Instant',
      deltaGood: true,
      icon: Briefcase,
      badgeBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/30',
      to: canAccessModule(adminUser.role, 'ads') ? '/admin/ads' : null,
    },
  ];

  // Category activity chart data
  const chartData = db.categories
    .filter((c) => c.type !== 'job_ad')
    .map((cat) => {
      const count = db.providers.filter((p) => p.categoryId === cat.id).length;
      const rev = db.providers
        .filter((p) => p.categoryId === cat.id && p.paymentStatus === 'paid')
        .reduce((sum, p) => sum + (p.subscriptionAmount || 199), 0);
      return {
        label: cat.nameEn,
        value: Math.max(rev, count * 199, 120),
        valueLabel: `${count} pro(s) • ₹${rev}`,
      };
    });

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top 4 Frosted KPI Bento Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {kpis.map((card, idx) => {
          const Icon = card.icon;
          const body = (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.22, delay: reducedMotion ? 0 : Math.min(idx * 0.025, 0.08), ease: [0.22, 1, 0.36, 1] }}
              className="h-full glass-card rounded-[16px] sm:rounded-[20px] p-3.5 sm:p-5 hover:border-white/20 transition-colors flex flex-col justify-between gap-2.5 sm:gap-4"
            >
              <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                <div className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full border flex items-center justify-center shrink-0 ${card.badgeBg}`}>
                  <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                </div>
                <span className="text-[11px] sm:text-xs font-medium text-slate-300 leading-tight truncate">{card.label}</span>
              </div>

              <div className="flex items-baseline justify-between gap-1.5 sm:gap-2">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                  <span className="font-heading font-extrabold text-xl sm:text-3xl text-white">{card.value}</span>
                  <span className="text-[10px] sm:text-[11px] font-bold text-emerald-400">{card.delta}</span>
                </div>
                {card.to && <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 shrink-0" />}
              </div>
            </motion.div>
          );
          return card.to ? (
            <Link key={card.label} to={card.to}>
              {body}
            </Link>
          ) : (
            <div key={card.label}>{body}</div>
          );
        })}
      </div>

      {/* Center Bento Row: Gradient Bar Chart (2/3) + Animated Circular Ring Gauge (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-8">
          <GradientBarChart
            data={chartData}
            title="Paid Subscription Intake by Category"
            badgeText={db.providers.length ? 'Live Category Intake' : 'Ready for Live Pros'}
          />
        </div>
        <div className="lg:col-span-4 flex">
          <div className="w-full">
            <AnimatedDonutRing
              title="Submissions Inspected"
              percentage={inspectedPct}
              subtitle={`${inspectedCount} of ${db.providers.length} reviewed`}
              footerNote="All paid providers go live immediately; post-live checks stay logged."
            />
          </div>
        </div>
      </div>

      {/* Bottom Row: Who Paid & What They Added + Audit Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-7 glass-card rounded-[20px] sm:rounded-[22px] p-4 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-heading font-bold text-base text-white">
              Who Paid &amp; What They Added (Live Now)
            </h2>
            {canAccessModule(adminUser.role, 'approvals') && (
              <Link to="/admin/approvals" className="text-xs font-bold text-[#FBBF24] hover:underline">
                Inspect Details →
              </Link>
            )}
          </div>

          <div className="divide-y divide-white/10">
            {activeProviders.length === 0 ? (
              <p className="py-6 text-xs text-slate-400">
                No live service providers yet. Paid subscriptions from the mobile app will appear here automatically.
              </p>
            ) : (
              activeProviders.slice(0, 5).map((prov) => {
                const { categoryLabel } = resolveProviderCategory(db.categories, prov);
                const { townLabel } = resolveProviderTown(db.locations, prov);
                const addedSummary = Object.entries(getProviderAnswers(prov))
                  .filter(([k]) => k !== 'aadhaar_card')
                  .slice(0, 2)
                  .map(([k, v]) => `${k}: ${v}`)
                  .join(' • ');
                return (
                  <div key={prov.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-semibold text-sm text-white">
                        {prov.name}{' '}
                        <span className="text-xs text-slate-400">
                          ({categoryLabel} • {townLabel})
                        </span>
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Paid ₹{prov.subscriptionAmount || 199} ({prov.subscriptionPlanName || 'Monthly'}) • Added:{' '}
                        {addedSummary || prov.address}
                      </p>
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        prov.adminReviewed
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/25'
                          : 'bg-[#B45309]/20 text-[#FDE68A] border border-[#B45309]/35'
                      }`}
                    >
                      {prov.adminReviewed ? 'Live • Inspected' : 'Live • New Paid'}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 glass-card rounded-[20px] sm:rounded-[22px] p-4 sm:p-6 flex flex-col space-y-3">
          <h2 className="font-heading font-bold text-base text-white">Recent Platform &amp; Audit Feed</h2>
          <div className="space-y-2.5 text-xs">
            {db.auditLogs.length === 0 ? (
              <p className="py-6 text-slate-400">No platform audit activity recorded yet.</p>
            ) : (
              db.auditLogs.slice(0, 4).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-start gap-2.5"
                >
                  <ShieldAlert className="w-4 h-4 text-[#FBBF24] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-slate-200 leading-snug">{log.action}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{log.actorEmail}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
