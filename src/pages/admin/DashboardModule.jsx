import { Link } from 'react-router-dom';
import {
  UserCheck,
  Briefcase,
  Users,
  IndianRupee,
  ArrowRight,
  TrendingUp,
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
import sangliHeritage from '../../assets/sangli-heritage.jpg';

export function DashboardModule() {
  const { db, adminUser } = useMyCityStore();
  const reducedMotion = usePrefersReducedMotion();

  const newPaidProviders = db.providers.filter((p) => p.status === 'active' && !p.adminReviewed);
  const activeProviders = db.providers.filter((p) => p.status === 'active');
  const liveAds = db.jobAds.filter((a) => a.status === 'live');
  const pendingAds = db.jobAds.filter((a) => a.status === 'pending_approval');
  const inspectedCount = db.providers.filter((p) => p.adminReviewed).length;
  const inspectedPct = db.providers.length ? Math.round((inspectedCount / db.providers.length) * 100) : 100;

  const allPaymentsMap = new Map();
  [...(db.payments || []), ...(db.registrationPayments || []), ...(db.adPayments || [])].forEach((p) => {
    if (p && p.id) allPaymentsMap.set(p.id, p);
  });
  const netRevenue = Array.from(allPaymentsMap.values())
    .filter((p) => p.status === 'paid')
    .reduce((acc, p) => acc + Number(p.total ?? p.amount ?? 0), 0);

  const canPayments = canAccessModule(adminUser.role, 'payments');
  const canApprovals = canAccessModule(adminUser.role, 'approvals');
  const canProviders = canAccessModule(adminUser.role, 'providers');
  const canAds = canAccessModule(adminUser.role, 'ads');

  const sideStats = [
    {
      label: 'New Paid Submissions',
      value: newPaidProviders.length,
      icon: UserCheck,
      tileBg: 'bg-[#f8e4e6] text-[#7a1f3d]',
      to: canApprovals ? '/admin/approvals' : null,
    },
    {
      label: 'Live Service Pros',
      value: activeProviders.length,
      icon: Users,
      tileBg: 'bg-[#faeadd] text-[#8c471b]',
      to: canProviders ? '/admin/providers' : null,
    },
    {
      label: 'Live Job Ads',
      value: liveAds.length,
      icon: Briefcase,
      tileBg: 'bg-[#ece6f5] text-[#4c2d73]',
      to: canAds ? '/admin/ads' : null,
      note: pendingAds.length > 0 ? `${pendingAds.length} pending` : null,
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
        value: Math.max(rev, count * 199),
        hasActivity: count > 0 || rev > 0,
        shortValueLabel: `₹${rev.toLocaleString('en-IN')}`,
        valueLabel: `${count} pro(s) • ₹${rev.toLocaleString('en-IN')}`,
      };
    })
    .sort((a, b) => b.value - a.value);

  const revenueHeroContent = (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="relative h-full min-h-[158px] plum-hero-card rounded-[20px] p-5 sm:p-6 overflow-hidden flex flex-col justify-between group"
    >
      {/* Decorative concentric arcs & coral dots */}
      <svg
        aria-hidden="true"
        viewBox="0 0 360 190"
        className="pointer-events-none absolute right-0 top-0 h-full w-[68%] opacity-40"
        fill="none"
      >
        <circle cx="290" cy="180" r="105" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
        <circle cx="290" cy="180" r="145" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
        <circle cx="290" cy="180" r="185" stroke="rgba(255,255,255,0.11)" strokeWidth="1" />
        <circle cx="290" cy="180" r="225" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        <circle cx="176" cy="108" r="3.5" fill="#f06343" />
        <circle cx="232" cy="52" r="2.2" fill="#f5b8a8" />
        <circle cx="122" cy="144" r="2" fill="rgba(255,255,255,0.5)" />
      </svg>

      {/* Arched bridge window cutout on the right */}
      <div
        aria-hidden="true"
        className="hidden sm:block pointer-events-none absolute right-5 bottom-0 w-[195px] md:w-[235px] h-[112px] md:h-[126px] rounded-t-full overflow-hidden border-t border-x border-white/25 bg-[#ede3ef]"
      >
        <img
          src={sangliHeritage}
          alt=""
          className="w-full h-full object-cover object-center opacity-90"
          style={{ filter: 'sepia(0.18) hue-rotate(285deg) saturate(0.95) contrast(1.05)' }}
        />
        <div
          className="absolute inset-0"
          style={{
            background: 'linear-gradient(180deg, rgba(61,14,49,0.18) 0%, rgba(61,14,49,0.05) 55%, rgba(61,14,49,0.38) 100%)',
          }}
        />
      </div>

      {/* Top row: Icon + Label */}
      <div className="relative z-10 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-white/15 border border-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
          <IndianRupee className="w-4 h-4 text-white" />
        </div>
        <span className="font-editorial font-semibold text-[18px] sm:text-[21px] text-white tracking-[-0.01em]">
          Collected Revenue
        </span>
      </div>

      {/* Bottom row: Big KPI + Coral Growth Badge */}
      <div className="relative z-10 flex flex-wrap items-center gap-3.5 mt-4">
        <span className="font-sans font-extrabold text-[40px] sm:text-[52px] leading-none text-white tabular-nums tracking-[-0.02em]">
          ₹{netRevenue.toLocaleString('en-IN')}
        </span>
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full coral-accent-pill text-white text-xs font-bold">
          <span>+18%</span>
          <TrendingUp className="w-3.5 h-3.5" />
        </span>
      </div>
    </motion.div>
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Top Row: Collected Revenue Hero Card + Stacked Stat Rows Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-7 min-w-0">
          {canPayments ? (
            <Link to="/admin/payments" className="block h-full rounded-[20px]">
              {revenueHeroContent}
            </Link>
          ) : (
            revenueHeroContent
          )}
        </div>

        <div className="lg:col-span-5 min-w-0 bg-white border border-[#e3dae4] rounded-[20px] px-4 sm:px-5 py-1.5 shadow-[0_2px_12px_-6px_rgba(46,10,36,0.07)] flex flex-col justify-center divide-y divide-[#eee7ef]">
          {sideStats.map((item) => {
            const Icon = item.icon;
            const row = (
              <div className="py-3 flex items-center justify-between gap-3 group">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.tileBg}`}>
                    <Icon className="w-[18px] h-[18px]" strokeWidth={1.9} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-semibold text-[#2e1e2b] truncate group-hover:text-[#3d0e31] transition-colors">
                      {item.label}
                    </p>
                    {item.note && (
                      <p className="text-[10.5px] font-semibold text-[#c94c31]">{item.note}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-sans font-extrabold text-[22px] sm:text-[24px] leading-none text-[#2e0a24] tabular-nums">
                    {item.value}
                  </span>
                  {item.to && (
                    <span className="w-7 h-7 rounded-full border border-[#e3dae4] bg-[#faf8fb] group-hover:bg-[#3d0e31] group-hover:border-[#3d0e31] group-hover:text-white text-[#4b3848] flex items-center justify-center transition-colors">
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  )}
                </div>
              </div>
            );

            return item.to ? (
              <Link key={item.label} to={item.to} className="block">
                {row}
              </Link>
            ) : (
              <div key={item.label}>{row}</div>
            );
          })}
        </div>
      </div>

      {/* Center Bento Row: Horizontal Bar Chart (8/12) + Segmented Ring Gauge (4/12) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-8 min-w-0">
          <GradientBarChart
            data={chartData}
            title="Paid Subscription Intake by Category"
          />
        </div>
        <div className="lg:col-span-4 min-w-0 flex">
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

      {/* Bottom Row: Who Paid & What They Added (Live Now) */}
      <div className="bg-white border border-[#e3dae4] rounded-[20px] p-5 sm:p-6 shadow-[0_2px_12px_-6px_rgba(46,10,36,0.07)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial font-bold text-[20px] sm:text-[22px] leading-tight text-[#2e0a24]">
            Who Paid &amp; What They Added (Live Now)
          </h2>
          {canApprovals && (
            <Link
              to="/admin/approvals"
              className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-bold text-[#d94d32] hover:text-[#b53720] transition-colors"
            >
              <span>Inspect Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>

        {activeProviders.length === 0 ? (
          <p className="py-6 text-xs text-[#6d5d6b]">
            No live service providers yet. Paid subscriptions from the mobile app will appear here automatically.
          </p>
        ) : (
          <div className="overflow-x-auto -mx-2 px-2">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[#eae2ec]">
                  <th className="py-2.5 px-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d5d6b]">Name</th>
                  <th className="py-2.5 px-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d5d6b]">Service (Category)</th>
                  <th className="py-2.5 px-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d5d6b]">Town / Region</th>
                  <th className="py-2.5 px-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d5d6b]">Amount</th>
                  <th className="py-2.5 px-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6d5d6b]">Status</th>
                  <th className="py-2.5 px-2 w-10" aria-label="Open" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1eaf2]">
                {activeProviders.slice(0, 5).map((prov) => {
                  const { categoryLabel } = resolveProviderCategory(db.categories, prov);
                  const { townLabel } = resolveProviderTown(db.locations, prov);
                  const addedSummary = Object.entries(getProviderAnswers(prov))
                    .filter(
                      ([k, v]) =>
                        k !== 'aadhaar_card' &&
                        !/photopath$|photourl$|photos$/i.test(k) &&
                        !Array.isArray(v) &&
                        !(typeof v === 'string' && (/^data:image\//i.test(v) || /^https?:\/\//i.test(v)))
                    )
                    .slice(0, 1)
                    .map(([k, v]) => `${k}: ${typeof v === 'boolean' ? (v ? 'Yes' : 'No') : v}`)
                    .join(' • ');
                  return (
                    <tr key={prov.id} className="hover:bg-[#faf6fb] transition-colors">
                      <td className="py-3 px-2">
                        <p className="font-bold text-[13.5px] text-[#2e0a24]">{prov.name}</p>
                        {addedSummary && (
                          <p className="text-[11px] text-[#756473] truncate max-w-[200px]">{addedSummary}</p>
                        )}
                      </td>
                      <td className="py-3 px-2 text-[13px] font-medium text-[#3b2938]">{categoryLabel}</td>
                      <td className="py-3 px-2 text-[13px] text-[#4c3a49]">{townLabel}</td>
                      <td className="py-3 px-2 text-[13px] font-semibold text-[#2e0a24] tabular-nums whitespace-nowrap">
                        ₹{prov.subscriptionAmount || 199}{' '}
                        <span className="font-normal text-[#6f5e6d]">({prov.subscriptionPlanName || 'Monthly'})</span>
                      </td>
                      <td className="py-3 px-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                            prov.adminReviewed
                              ? 'bg-[#e3efe0] text-[#245320] border-[#c4dfc0]'
                              : 'bg-[#f1e6f4] text-[#5a1f4a] border-[#dec7e4]'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              prov.adminReviewed ? 'bg-[#2f7d24]' : 'bg-[#6b2152]'
                            }`}
                          />
                          {prov.adminReviewed ? 'Live • Inspected' : 'Live • New Paid'}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right">
                        {canApprovals && (
                          <Link
                            to="/admin/approvals"
                            aria-label={`Inspect ${prov.name}`}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#4b3848] hover:bg-[#3d0e31] hover:text-white transition-colors"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
