import { useMyCityStore } from '../../data/store';

export function AdminUsersModule() {
  const { db } = useMyCityStore();

  return (
    <div className="glass-card rounded-[22px] p-5 space-y-3">
      <h2 className="font-heading font-bold text-base text-white">Security &amp; Action Audit Log</h2>
      <div className="divide-y divide-white/[0.08] max-h-[70vh] overflow-y-auto thin-scroll text-xs">
        {db.auditLogs.length === 0 ? (
          <p className="py-6 text-center text-slate-400">No audit activity recorded yet.</p>
        ) : (
          db.auditLogs.map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold text-slate-200">{log.action}</span>
                <span className="ml-2 text-slate-400">by {log.actorEmail}</span>
              </div>
              <span className="text-[11px] text-slate-500">{new Date(log.timestamp).toLocaleString('en-IN')}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
