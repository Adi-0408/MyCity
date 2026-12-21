import { Download, PhoneCall, MessageCircle } from 'lucide-react';
import { useMyCityStore } from '../../data/store';
import { GradientBarChart, AnimatedDonutRing } from '../../components/admin/AdminCharts';

export function ReportsModule() {
  const { db } = useMyCityStore();

  const paidPayments = db.payments.filter((p) => p.status === 'paid');
  const totalPaid = paidPayments.reduce((s, p) => s + Number(p.total ?? p.amount ?? 0), 0);
  const totalGst = paidPayments.reduce((s, p) => s + Number(p.gst ?? 0), 0);
  const subSharePct = totalPaid
    ? Math.round(
        (paidPayments
          .filter((p) => p.purpose === 'subscription')
          .reduce((s, p) => s + Number(p.total ?? p.amount ?? 0), 0) /
          totalPaid) *
          100
      )
    : 0;

  const chartData = db.locations
    .filter((l) => l.showInTownTabs)
    .slice(0, 7)
    .map((loc) => {
      const provCount = db.providers.filter((p) => p.townId === loc.id).length;
      const callCount = db.callLogs.filter((c) => c.townName === loc.nameEn).length;
      return {
        label: loc.nameEn,
        value: Math.max(provCount * 2 + callCount * 3, 1),
        valueLabel: `${provCount} pros • ${callCount} calls`,
      };
    });

  const exportCsv = () => {
    const headers = ['Customer', 'Provider/Company', 'Category', 'Town', 'Channel', 'Duration(sec)', 'Timestamp'];
    const rows = db.callLogs.map((c) => [
      c.customerName,
      c.providerName,
      c.categoryName,
      c.townName,
      c.actionType,
      c.durationSec,
      c.timestamp,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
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
          <p className="font-heading font-extrabold text-2xl text-[#FBBF24] mt-1">₹{totalGst.toLocaleString('en-IN')}</p>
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
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Provider / Employer</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Town</th>
                <th className="py-3 px-4 font-semibold">Channel</th>
                <th className="py-3 px-4 font-semibold">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08]">
              {db.callLogs.map((log) => (
                <tr key={log.id} className="hover:bg-white/[0.03]">
                  <td className="py-3 px-4 font-medium text-slate-200">{log.customerName}</td>
                  <td className="py-3 px-4 font-semibold text-white">{log.providerName}</td>
                  <td className="py-3 px-4 text-xs text-slate-300">{log.categoryName}</td>
                  <td className="py-3 px-4 text-xs text-slate-300">{log.townName}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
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
                  <td className="py-3 px-4 text-xs text-slate-300">
                    {log.durationSec ? `${Math.floor(log.durationSec / 60)}m ${log.durationSec % 60}s` : 'Direct link'}
                  </td>
                </tr>
              ))}
              {db.callLogs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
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
