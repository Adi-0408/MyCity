import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Phone, LogIn, Check, X, Navigation, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { subscribeBookingsByRole, updateBookingStatus } from '@/data/repositories/bookingRepo';
import { openPhoneDialer } from '@/lib/contactLauncher';
import { formatShortDate } from '@/lib/dateUtils';
import { getBookingStatusLabel, getSlotLabel } from '@/i18n/localizeHelpers';
import type { BookingRecord, BookingStatus } from '@/types/models';
import { EmptyState } from '@/components/app/EmptyState';
import { cn } from '@/components/app/cn';

const STATUS_STYLE: Record<string, string> = {
  requested: 'bg-[#fbeee6] border-[#edd0bc] text-[#8c3d19]',
  accepted: 'bg-[var(--app-sage-bg)] border-[var(--app-sage-border)] text-[var(--app-sage)]',
  rejected: 'bg-[var(--app-danger-bg)] border-[var(--app-danger-border)] text-[var(--app-danger)]',
  called: 'bg-[#ece6f5] border-[#d3c7e5] text-[#4c2d73]',
  on_the_way: 'bg-[#e8f1f8] border-[#c8dced] text-[#275882]',
  completed: 'bg-[var(--app-sage-bg)] border-[var(--app-sage-border)] text-[var(--app-sage)]',
  cancelled: 'bg-[var(--app-tint)] border-[var(--app-border)] text-[var(--app-muted)]',
};

export function BookingsPage() {
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const isPartner = userProfile?.role === 'service';
  const [tab, setTab] = useState<'customer' | 'provider'>('customer');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [items, setItems] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const STATUS_TABS: Array<'all' | BookingStatus> = [
    'all',
    'requested',
    'accepted',
    'on_the_way',
    'completed',
    'rejected',
    'called',
  ];

  const filteredItems =
    statusFilter === 'all' ? items : items.filter((b) => b.status === statusFilter);

  useEffect(() => {
    if (!authUser) {
      setItems([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const unsub = subscribeBookingsByRole(
      tab,
      authUser.uid,
      (list) => {
        setItems(list);
        setLoading(false);
      },
      () => {
        setItems([]);
        setLoading(false);
      }
    );
    return () => unsub();
  }, [authUser, tab]);

  const changeStatus = async (booking: BookingRecord, status: BookingStatus) => {
    try {
      const note = notesById[booking.id];
      await updateBookingStatus(booking.id, status, note !== undefined ? note : undefined);
      pushToast(`${copy.booking.statusUpdated} ${getBookingStatusLabel(status, lang)}`, 'success');
    } catch {
      pushToast(copy.booking.statusUpdateError, 'error');
    }
  };

  if (!authUser) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <EmptyState
          icon={<CalendarCheck className="w-6 h-6" />}
          title={copy.booking.myBookings}
          description={copy.booking.signInPrompt}
          action={
            <Link
              to="/login"
              className="app-coral-btn inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-bold"
            >
              <LogIn className="w-4 h-4" />
              {copy.nav.login}
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-6 space-y-3">
        <h1 className="app-editorial font-bold text-2xl text-white">{copy.nav.bookings}</h1>
        {isPartner && (
          <div className="inline-flex p-1 rounded-full bg-white/12 border border-white/15">
            {(['customer', 'provider'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={cn(
                  'px-4 py-1.5 rounded-full text-xs font-bold transition-all',
                  tab === t ? 'bg-[#f06343] text-white shadow' : 'text-white/80 hover:text-white'
                )}
              >
                {t === 'customer' ? copy.booking.myBookings : copy.booking.incoming}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Status Filter Tabs (client-side, zero extra reads) */}
      {items.length > 0 && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {STATUS_TABS.map((st) => {
            const count =
              st === 'all' ? items.length : items.filter((b) => b.status === st).length;
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={cn(
                  'shrink-0 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors whitespace-nowrap',
                  active
                    ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                    : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)] hover:bg-[var(--app-tint)]'
                )}
              >
                {st === 'all' ? copy.home.scopeAll : getBookingStatusLabel(st, lang)} ({count})
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="app-card h-32 animate-pulse bg-[var(--app-soft)]" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={<CalendarCheck className="w-6 h-6" />}
          title={copy.booking.emptyTitle}
          description={copy.booking.emptyBody}
          action={
            <Link
              to="/app"
              className="app-coral-btn px-5 py-2.5 rounded-full text-xs font-bold"
            >
              {copy.common.exploreServices}
            </Link>
          }
        />
      ) : (
        <div className="space-y-3.5">
          {filteredItems.map((b) => {
            const pillClass =
              STATUS_STYLE[b.status] ||
              'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]';
            const otherName = tab === 'customer' ? b.providerName : b.customerName;
            const otherPhone = tab === 'customer' ? b.providerPhone : b.customerPhone;

            return (
              <article key={b.id} className="app-card p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                        {otherName}
                      </h3>
                      <span className="text-[11px] font-semibold text-[var(--app-muted)]">
                        • {b.categoryName}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--app-muted)] mt-0.5">
                      {b.scheduledDate} • {getSlotLabel(b.scheduledSlot, lang)}{' '}
                      {b.bookingType === 'call' ? copy.booking.directCallLog : ''}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wider',
                      pillClass
                    )}
                  >
                    {getBookingStatusLabel(b.status, lang)}
                  </span>
                </div>

                {b.issueNote && (
                  <p className="text-xs text-[var(--app-text)] bg-[var(--app-soft)] p-3 rounded-[12px]">
                    {b.issueNote}
                  </p>
                )}

                {b.providerNote && (
                  <p className="text-xs text-[#255320] dark:text-emerald-200 bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] p-3 rounded-[12px]">
                    <strong>{copy.booking.partnerNotePrefix}</strong> {b.providerNote}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    {otherPhone && (
                      <button
                        type="button"
                        onClick={() => openPhoneDialer(otherPhone)}
                        className="app-plum-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold"
                      >
                        <Phone className="w-3.5 h-3.5" /> {copy.common.call}
                      </button>
                    )}
                    <span className="text-[10px] text-[var(--app-muted)]">
                      {formatShortDate(b.createdAt, lang)}
                    </span>
                  </div>

                  {tab === 'customer' && b.status === 'requested' && (
                    <button
                      type="button"
                      onClick={() => void changeStatus(b, 'cancelled')}
                      className="px-3.5 py-2 rounded-full border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] text-[var(--app-danger)] text-xs font-bold"
                    >
                      {copy.booking.cancel}
                    </button>
                  )}
                </div>

                {/* Partner controls */}
                {tab === 'provider' && (b.status === 'requested' || b.status === 'accepted' || b.status === 'on_the_way') && (
                  <div className="pt-2 border-t border-[var(--app-border)] space-y-2.5">
                    <input
                      type="text"
                      value={notesById[b.id] ?? b.providerNote ?? ''}
                      onChange={(e) =>
                        setNotesById((prev) => ({ ...prev, [b.id]: e.target.value }))
                      }
                      placeholder={copy.booking.partnerNotePlaceholder}
                      className="app-input w-full min-h-[38px] px-3 text-xs"
                    />
                    <div className="flex flex-wrap gap-2">
                      {b.status === 'requested' && (
                        <>
                          <button
                            type="button"
                            onClick={() => void changeStatus(b, 'accepted')}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#266b28] hover:bg-[#1f5921] text-white text-xs font-bold"
                          >
                            <Check className="w-3.5 h-3.5" /> {copy.booking.accept}
                          </button>
                          <button
                            type="button"
                            onClick={() => void changeStatus(b, 'rejected')}
                            className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[var(--app-danger-bg)] border border-[var(--app-danger-border)] text-[var(--app-danger)] text-xs font-bold"
                          >
                            <X className="w-3.5 h-3.5" /> {copy.booking.reject}
                          </button>
                        </>
                      )}
                      {b.status === 'accepted' && (
                        <button
                          type="button"
                          onClick={() => void changeStatus(b, 'on_the_way')}
                          className="app-coral-btn inline-flex items-center gap-1 px-4 py-2 rounded-full text-xs font-bold"
                        >
                          <Navigation className="w-3.5 h-3.5" /> {copy.booking.onTheWay}
                        </button>
                      )}
                      {(b.status === 'accepted' || b.status === 'on_the_way') && (
                        <button
                          type="button"
                          onClick={() => void changeStatus(b, 'completed')}
                          className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-[#266b28] text-white text-xs font-bold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> {copy.booking.complete}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
