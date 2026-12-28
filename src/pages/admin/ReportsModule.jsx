import { Download, PhoneCall, MessageCircle, Clock } from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { GradientBarChart, AnimatedDonutRing } from '../../components/admin/AdminCharts';
import { resolveProviderCategory, resolveProviderTown } from '../../components/admin/providerLookup';

function formatCallTime(value) {
  if (!value) return '—';
  let date;
  if (typeof value?.toDate === 'function') {
    date = value.toDate();
  } else if (typeof value?.seconds === 'number') {
    date = new Date(value.seconds * 1000);
  } else {
    date = new Date(value);
  }
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}

export function ReportsModule() {
  const { db } = useMyCityStore();

  const resolveLog = (c) => {
    const provider = db.providers.find((p) => p.id === c.providerId) || null;
    const providerPhone = c.providerPhone || provider?.phone || '';
    const providerName =
      c.providerName ||
      (provider?.shopName || provider?.name || '').trim() ||
      providerPhone ||
      c.providerId ||
      '—';
    const catSource = {
      categoryId: c.categoryId || provider?.categoryId || '',
      categoryNameEn: c.categoryName || provider?.categoryNameEn || '',
      categoryName: c.categoryName || provider?.categoryName || '',
    };
    const { categoryLabel } = resolveProviderCategory(db.categories, catSource);
    const categoryName =
      c.categoryName ||
      (categoryLabel && categoryLabel !== 'Removed Category' ? categoryLabel : c.categoryId || '—');
    const townSource = provider || {};
    const { townLabel } = resolveProviderTown(db.locations, townSource);
    const townName = c.townName || (townLabel !== '—' ? townLabel : '—');
    const rawTime = c.createdAt || c.timestamp || '';
    return {
      id: c.id,
      providerName,
      providerPhone,
      categoryName,
      townName,
      actionType: c.actionType || 'call',
      durationSec: c.durationSec || 0,
      timeLabel: formatCallTime(rawTime),
      rawTime: typeof rawTime?.toDate === 'function' ? rawTime.toDate().toISOString() : String(rawTime || ''),
    };
  };

  const resolvedLogs = (db.callLogs || []).map(resolveLog);

  const allPaymentsMap = new Map();
  [...(db.payments || []), ...(db.registrationPayments || []), ...(db.adPayments || [])].forEach((p) => {
    if (p && p.id) allPaymentsMap.set(p.id, p);
  });
  const paidPayments = Array.from(allPaymentsMap.values()).filter((p) => p.status === 'paid');
  const totalPaid = paidPayments.reduce((s, p) => s + Number(p.total ?? p.amount ?? 0), 0);
  const totalGst = paidPayments.reduce((s, p) => s + Number(p.gst ?? p.gstAmount ?? 0), 0);
  const subSharePct = totalPaid
    ? Math.round(
        (paidPayments
          .filter((p) => p.purpose === 'subscription' || p.purpose === 'registration' || p.type === 'registration')
          .reduce((s, p) => s + Number(p.total ?? p.amount ?? 0), 0) /
          totalPaid) *
          100
      )
    : 0;

  const activeLocations = (db.locations || []).filter((l) => l.active !== false);
  const tabbedLocations = activeLocations.filter((l) => l.showInTownTabs);
  const chartLocations = (tabbedLocations.length > 0 ? tabbedLocations : activeLocations).slice(0, 7);

  const chartData = chartLocations.map((loc) => {
    const locNameLower = String(loc.nameEn || '').trim().toLowerCase();
    const provCount = db.providers.filter((p) => {
      if (p.townId === loc.id || p.districtId === loc.id) return true;
      const pTown = String(p.townNameEn || p.city || '').trim().toLowerCase();
      return Boolean(locNameLower && pTown === locNameLower);
    }).length;
    const callCount = resolvedLogs.filter((c) => {
      const cTown = String(c.townName || '').trim().toLowerCase();
      return Boolean(locNameLower && cTown === locNameLower);
    }).length;
    const score = provCount * 2 + callCount * 3;
    return {
      label: loc.nameEn,
      value: score,
      hasActivity: score > 0,
      shortValueLabel: `${provCount} pro${provCount === 1 ? '' : 's'} • ${callCount} call${callCount === 1 ? '' : 's'}`,
      valueLabel: `${provCount} pro(s) • ${callCount} call(s)`,
    };
  });

  const exportCsv = () => {
    const headers = ['Provider/Company', 'Phone', 'Service', 'Town', 'Channel', 'Timestamp'];
    const rows = resolvedLogs.map((c) => [
      c.providerName,
      c.providerPhone,
      c.categoryName,
      c.townName,
      c.actionType,
      c.timeLabel !== '—' ? c.timeLabel : c.rawTime,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'apnocity-call-logs-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="glass-card rounded-[20px] p-5">
          <p className="text-xs font-semibold text-slate-400">Gross Collected (Incl. GST)</p>
          <p className="font-heading font-extrabold text-2xl text-white mt-1">₹{totalPaid.toLocaleString('en-IN')}</p>
        </div>
        <div className="glass-card rounded-[20px] p-5">
          <p className="text-xs font-semibold text-slate-400">Total GST Collected</p>
          <p className="font-heading font-extrabold text-2xl text-[#FFB800] mt-1">₹{totalGst.toLocaleString('en-IN')}</p>
        </div>
        <div className="glass-card rounded-[20px] p-5">
          <p className="text-xs font-semibold text-slate-400">Logged Customer Contacts</p>
          <p className="font-heading font-extrabold text-2xl text-emerald-400 mt-1">{db.callLogs.length}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8">
          <GradientBarChart
            data={chartData}
            title="Town Demand & Supply Activity"
            subtitle="Active service providers vs. logged customer calls by town"
            emptyText="No active towns found. Add towns in Locations to track activity."
            badgeText="Sangli Region"
          />
        </div>
        <div className="lg:col-span-4 flex">
          <div className="w-full">
            <AnimatedDonutRing
              title="Subscription Revenue Share"
              percentage={subSharePct}
              subtitle="vs Job Ad revenue"
              footerNote="Combined provider plans & business ad collections"
            />
          </div>
        </div>
      </div>

      {/* Call & WhatsApp Logs */}
      <div className="glass-card rounded-[22px] overflow-hidden">
        <div className="px-5 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading font-bold text-base text-white">Call &amp; WhatsApp Interaction Logs</h2>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full coral-pill-glow text-white text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-white/[0.04] text-slate-300 border-b border-white/10">
              <tr>
                <th className="py-3 px-4 font-semibold">Provider / Phone</th>
                <th className="py-3 px-4 font-semibold">Service</th>
                <th className="py-3 px-4 font-semibold">Town</th>
                <th className="py-3 px-4 font-semibold">Channel</th>
                <th className="py-3 px-4 font-semibold">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {resolvedLogs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-white">{log.providerName}</p>
                    {log.providerPhone && log.providerPhone !== log.providerName && (
                      <p className="text-xs text-slate-400 font-mono">{log.providerPhone}</p>
                    )}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300">{log.categoryName}</td>
                  <td className="py-3 px-4 text-xs text-slate-300">{log.townName}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold capitalize ${
                        log.actionType === 'call'
                          ? 'bg-sky-500/20 text-sky-300'
                          : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {log.actionType === 'call' ? (
                        <PhoneCall className="w-3 h-3" />
                      ) : (
                        <MessageCircle className="w-3 h-3" />
                      )}
                      {log.actionType}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-300 whitespace-nowrap">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                      {log.timeLabel}
                    </span>
                  </td>
                </tr>
              ))}
              {resolvedLogs.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-400">
                    No call or WhatsApp interactions logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
