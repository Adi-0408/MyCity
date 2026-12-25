import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  LogIn,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Search,
  Wrench,
} from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { localizeCityText } from '@/i18n/localizeHelpers';
import { logProviderCall, subscribeCallsByRole } from '@/data/repositories/bookingRepo';
import { fetchProvidersByUser } from '@/data/repositories/providerRepo';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
import { formatDateTime } from '@/lib/dateUtils';
import { getServiceDisplayName } from '@/lib/searchFilterUtils';
import type { BookingRecord, ProviderRecord } from '@/types/models';
import { EmptyState } from '@/components/app/EmptyState';
import { cn } from '@/components/app/cn';

export function CallsPage() {
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const services = useAppStore((s) => s.services);
  const locations = useAppStore((s) => s.locations);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const copy = getAppCopy(lang);

  const [tab, setTab] = useState<'outgoing' | 'incoming'>('outgoing');
  const [outgoingCalls, setOutgoingCalls] = useState<BookingRecord[]>([]);
  const [incomingCalls, setIncomingCalls] = useState<BookingRecord[]>([]);
  const [loadingOutgoing, setLoadingOutgoing] = useState(true);
  const [loadingIncoming, setLoadingIncoming] = useState(false);
  const [myProviders, setMyProviders] = useState<ProviderRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const isProvider = userProfile?.role === 'service' || myProviders.length > 0;

  // Detect whether signed-in user owns any provider listing (even before role refresh)
  useEffect(() => {
    if (!authUser) {
      setMyProviders([]);
      return;
    }
    let active = true;
    fetchProvidersByUser(authUser.uid)
      .then((list) => {
        if (active) setMyProviders(list);
      })
      .catch(() => {
        if (active) setMyProviders([]);
      });
    return () => {
      active = false;
    };
  }, [authUser, userProfile?.role]);

  // Subscribe to outgoing calls (every call this user made to a provider)
  useEffect(() => {
    if (!authUser) {
      setOutgoingCalls([]);
      setLoadingOutgoing(false);
      return;
    }
    setLoadingOutgoing(true);
    const unsub = subscribeCallsByRole(
      'customer',
      authUser.uid,
      (list) => {
        setOutgoingCalls(list);
        setLoadingOutgoing(false);
      },
      () => {
        setOutgoingCalls([]);
        setLoadingOutgoing(false);
      }
    );
    return () => unsub();
  }, [authUser]);

  // Subscribe to incoming calls for service providers (every customer call to this provider)
  useEffect(() => {
    if (!authUser || !isProvider) {
      setIncomingCalls([]);
      setLoadingIncoming(false);
      return;
    }
    setLoadingIncoming(true);
    const unsub = subscribeCallsByRole(
      'provider',
      authUser.uid,
      (list) => {
        setIncomingCalls(list);
        setLoadingIncoming(false);
      },
      () => {
        setIncomingCalls([]);
        setLoadingIncoming(false);
      }
    );
    return () => unsub();
  }, [authUser, isProvider]);

  const activeCalls = tab === 'incoming' && isProvider ? incomingCalls : outgoingCalls;
  const activeLoading = tab === 'incoming' && isProvider ? loadingIncoming : loadingOutgoing;

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeCalls;
    return activeCalls.filter((call) => {
      const hay = [
        call.providerName,
        call.customerName,
        call.providerPhone,
        call.customerPhone,
        call.categoryName,
        call.city,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [activeCalls, searchQuery]);

  const resolveCategoryLabel = (call: BookingRecord) => {
    const matched = services.find((s) => s.id === call.categoryId);
    return matched ? getServiceDisplayName(matched, lang) : call.categoryName;
  };

  const handleDial = (call: BookingRecord, isIncomingTab: boolean) => {
    const targetPhone = isIncomingTab ? call.customerPhone : call.providerPhone;
    if (!targetPhone) return;

    // When a customer calls a provider again, log a fresh outgoing call record
    if (!isIncomingTab && authUser) {
      const caller =
        userProfile || {
          uid: authUser.uid,
          name: authUser.displayName || authUser.email?.split('@')[0] || 'Customer',
          email: authUser.email || '',
          role: 'customer' as const,
          city: selectedCity === 'All Cities' ? '' : selectedCity,
          phone: authUser.phoneNumber || '',
          address: '',
          favoriteProviders: [],
          favoriteAds: [],
        };
      const stubProvider: ProviderRecord = {
        id: call.providerId,
        userId: call.providerUid,
        categoryId: call.categoryId,
        categoryName: call.categoryName,
        name: call.providerName,
        phone: call.providerPhone,
      };
      void logProviderCall(stubProvider, caller, call.city || selectedCity).catch(() => {});
    }

    openPhoneDialer(targetPhone);
  };

  if (!authUser) {
    return (
      <div className="max-w-lg mx-auto py-8">
        <EmptyState
          icon={<PhoneCall className="w-6 h-6" />}
          title={copy.calls.title}
          description={copy.calls.signInPrompt}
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
      {/* Header Banner */}
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-6 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h1 className="app-editorial font-bold text-2xl text-white flex items-center gap-2.5">
              <PhoneCall className="w-5 h-5 text-[#f06343]" />
              <span>{copy.calls.title}</span>
            </h1>
            <p className="text-xs sm:text-sm text-white/80">{copy.calls.subtitle}</p>
          </div>
          <span className="px-3 py-1 rounded-full bg-white/15 border border-white/15 text-xs font-bold text-white tabular-nums">
            {activeCalls.length} {copy.calls.callsCountSuffix}
          </span>
        </div>

        {/* Customer / Provider Tabs */}
        {isProvider && (
          <div className="inline-flex flex-wrap p-1 rounded-full bg-white/12 border border-white/15 gap-1">
            <button
              type="button"
              onClick={() => setTab('outgoing')}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all',
                tab === 'outgoing'
                  ? 'bg-[#f06343] text-white shadow'
                  : 'text-white/80 hover:text-white'
              )}
            >
              <PhoneOutgoing className="w-3.5 h-3.5" />
              <span>{copy.calls.myCalls}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-black/20 text-[10px] tabular-nums">
                {outgoingCalls.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setTab('incoming')}
              className={cn(
                'inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold transition-all',
                tab === 'incoming'
                  ? 'bg-[#10B981] text-white shadow'
                  : 'text-white/80 hover:text-white'
              )}
            >
              <PhoneIncoming className="w-3.5 h-3.5" />
              <span>{copy.calls.incomingCalls}</span>
              <span className="px-1.5 py-0.5 rounded-full bg-black/20 text-[10px] tabular-nums">
                {incomingCalls.length}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Instant Client-Side Search */}
      {activeCalls.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--app-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.calls.searchPlaceholder}
            className="app-input w-full min-h-[42px] pl-10 pr-4 text-sm"
          />
        </div>
      )}

      {/* List */}
      {activeLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="app-card h-28 animate-pulse bg-[var(--app-soft)]" />
          ))}
        </div>
      ) : filteredCalls.length === 0 ? (
        <EmptyState
          icon={
            tab === 'incoming' && isProvider ? (
              <PhoneIncoming className="w-6 h-6" />
            ) : (
              <PhoneOutgoing className="w-6 h-6" />
            )
          }
          title={
            tab === 'incoming' && isProvider
              ? copy.calls.noIncomingTitle
              : copy.calls.noOutgoingTitle
          }
          description={
            tab === 'incoming' && isProvider
              ? copy.calls.noIncomingBody
              : copy.calls.noOutgoingBody
          }
          action={
            tab === 'outgoing' ? (
              <Link
                to="/app"
                className="app-coral-btn px-5 py-2.5 rounded-full text-xs font-bold"
              >
                {copy.common.exploreServices}
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredCalls.map((call) => {
            const isIncomingTab = tab === 'incoming' && isProvider;
            const otherName = isIncomingTab
              ? call.customerName || copy.common.localArea
              : call.providerName || copy.common.localProvider;
            const otherPhone = isIncomingTab ? call.customerPhone : call.providerPhone;
            const categoryLabel = resolveCategoryLabel(call);
            const cityLabel = call.city ? localizeCityText(call.city, locations, lang) : '';
            const timestampText = formatDateTime(call.createdAt, lang) || call.scheduledDate;

            return (
              <article
                key={call.id}
                className="app-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-[#ee6244]/45 transition-all"
              >
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  <span
                    className={cn(
                      'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border',
                      isIncomingTab
                        ? 'bg-[var(--app-sage-bg)] border-[var(--app-sage-border)] text-[var(--app-sage)]'
                        : 'bg-[#fbeee6] dark:bg-[#f06343]/15 border-[#edd0bc] dark:border-[#f06343]/35 text-[#8c3d19] dark:text-[#ffb49f]'
                    )}
                  >
                    {isIncomingTab ? (
                      <PhoneIncoming className="w-5 h-5" />
                    ) : (
                      <PhoneOutgoing className="w-5 h-5" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-heading font-bold text-sm sm:text-[15px] text-[var(--app-heading)] truncate">
                        {otherName}
                      </h2>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wide',
                          isIncomingTab
                            ? 'bg-[var(--app-sage-bg)] border-[var(--app-sage-border)] text-[var(--app-sage)]'
                            : 'bg-[#fbeee6] dark:bg-[#f06343]/15 border-[#edd0bc] dark:border-[#f06343]/35 text-[#8c3d19] dark:text-[#ffb49f]'
                        )}
                      >
                        {isIncomingTab ? copy.calls.incomingBadge : copy.calls.outgoingBadge}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--app-muted)]">
                      {categoryLabel && (
                        <span className="inline-flex items-center gap-1">
                          <Wrench className="w-3 h-3 text-[#ee6244]" />
                          {categoryLabel}
                        </span>
                      )}
                      {cityLabel && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#ee6244]" />
                          {cityLabel}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-semibold text-[var(--app-heading)] tabular-nums">
                        {otherPhone || copy.calls.phoneUnavailable}
                      </span>
                      {timestampText && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-[var(--app-muted)]">
                          <Clock className="w-3 h-3 shrink-0" />
                          {timestampText}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {otherPhone && (
                  <div className="flex items-center gap-2 sm:shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDial(call, isIncomingTab)}
                      className="app-plum-btn flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{isIncomingTab ? copy.calls.callBack : copy.calls.callAgain}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openWhatsAppChat(otherPhone)}
                      aria-label={copy.common.whatsapp}
                      className="w-9 h-9 rounded-full bg-[#10B981] hover:bg-[#059669] text-white flex items-center justify-center shrink-0 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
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
