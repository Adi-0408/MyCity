import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, ChevronDown, MapPin, Megaphone, MessageCircle, Phone, Search } from 'lucide-react';
import type { DocumentData, QueryDocumentSnapshot } from 'firebase/firestore';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { fetchLiveJobAds } from '@/data/repositories/adsJobsRepo';
import {
  DEFAULT_FILTERS,
  filterLiveAds,
  getPositionsSummary,
} from '@/lib/searchFilterUtils';
import { isValidImageSrc } from '@/lib/imageUpload';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
import { getLocationDisplayName, localizeCityText } from '@/i18n/localizeHelpers';
import type { JobAdRecord } from '@/types/models';
import { JobAdCard } from '@/components/app/JobAdCard';
import { QuickApplyModal } from '@/components/app/QuickApplyModal';
import { ModalDialog } from '@/components/app/ModalDialog';
import { cn } from '@/components/app/cn';

type JobsTab = 'jobs' | 'business_ads';

const JOB_FIELDS = [
  'Sales & Marketing',
  'Back Office',
  'Telecaller',
  'Delivery & Field',
  'Driver',
  'IT & Software',
  'Videography & Editing',
  'Accounts & Finance',
  'Retail & Showroom',
  'Hotel & Hospitality',
  'Healthcare & Clinic',
  'Teaching & Education',
  'Helper & Labour',
  'Beauty & Salon',
  'Other',
] as const;

function isBusinessAd(ad: JobAdRecord): boolean {
  const jt = String(ad.jobType || '').trim().toLowerCase();
  const company = String(ad.companyName || '').trim().toLowerCase();
  return (
    jt.includes('business') ||
    jt === 'ad' ||
    jt === 'advertisement' ||
    jt === 'banner' ||
    company === 'business ad'
  );
}

export function JobsPage() {
  const lang = useAppStore((s) => s.lang);
  const selectedCity = useAppStore((s) => s.selectedCity);
  const locations = useAppStore((s) => s.locations);
  const cacheAds = useAppStore((s) => s.cacheAds);
  const copy = getAppCopy(lang);

  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const adIdParam = searchParams.get('adId');

  const [activeTab, setActiveTab] = useState<JobsTab>(
    tabParam === 'business_ads' ? 'business_ads' : 'jobs'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedField, setSelectedField] = useState('all');
  const [fieldMenuOpen, setFieldMenuOpen] = useState(false);
  const fieldMenuRef = useRef<HTMLDivElement>(null);
  const [cityFilter, setCityFilter] = useState(selectedCity || 'All Cities');
  const [cityMenuOpen, setCityMenuOpen] = useState(false);
  const cityMenuRef = useRef<HTMLDivElement>(null);

  const [ads, setAds] = useState<JobAdRecord[]>([]);
  const [cursor, setCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [applyAd, setApplyAd] = useState<JobAdRecord | null>(null);
  const [previewAd, setPreviewAd] = useState<JobAdRecord | null>(null);

  useEffect(() => {
    setCityFilter(selectedCity || 'All Cities');
  }, [selectedCity]);

  useEffect(() => {
    if (!fieldMenuOpen && !cityMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (fieldMenuOpen && fieldMenuRef.current && !fieldMenuRef.current.contains(target)) {
        setFieldMenuOpen(false);
      }
      if (cityMenuOpen && cityMenuRef.current && !cityMenuRef.current.contains(target)) {
        setCityMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFieldMenuOpen(false);
        setCityMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [fieldMenuOpen, cityMenuOpen]);

  const load = async (reset = false) => {
    if (reset) setLoading(true);
    else setLoadingMore(true);
    try {
      const res = await fetchLiveJobAds({
        forceRefresh: reset,
        cursor: reset ? null : cursor,
      });
      cacheAds(res.items);
      setAds((prev) => (reset ? res.items : [...prev, ...res.items]));
      setCursor(res.lastDoc);
      setHasMore(res.hasMore);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    void load(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync tab when navigated from Home carousel
  useEffect(() => {
    if (tabParam === 'business_ads' || tabParam === 'jobs') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  // Open the specific ad modal when navigated with ?adId=...
  useEffect(() => {
    if (!adIdParam || loading || ads.length === 0) return;
    const found = ads.find((a) => a.id === adIdParam);
    if (!found) return;
    setActiveTab(isBusinessAd(found) ? 'business_ads' : 'jobs');
    setPreviewAd(found);
  }, [adIdParam, loading, ads]);

  const closePreviewModal = () => {
    setPreviewAd(null);
    if (adIdParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('adId');
      setSearchParams(next, { replace: true });
    }
  };

  const allFieldsLabel =
    lang === 'mr' ? 'सर्व क्षेत्रे' : lang === 'hi' ? 'सभी फील्ड' : 'All Fields';

  const filteredList = useMemo(() => {
    const base = filterLiveAds(
      ads,
      {
        ...DEFAULT_FILTERS,
        scope: 'jobs',
        query: searchQuery,
      },
      { selectedCity: cityFilter === 'All Cities' ? '' : cityFilter }
    );

    const byTab = base.filter((ad) =>
      activeTab === 'business_ads' ? isBusinessAd(ad) : !isBusinessAd(ad)
    );

    if (selectedField === 'all') return byTab;

    const fieldLower = selectedField.toLowerCase();
    return byTab.filter((ad) => {
      const jt = String(ad.jobType || '').toLowerCase();
      const pos = getPositionsSummary(ad.positions).toLowerCase();
      const desc = String(ad.descriptionEn || '').toLowerCase();
      return jt.includes(fieldLower) || pos.includes(fieldLower) || desc.includes(fieldLower);
    });
  }, [ads, activeTab, searchQuery, cityFilter, selectedField]);

  const cityDisplay =
    cityFilter === 'All Cities'
      ? lang === 'mr'
        ? 'सर्व शहरे'
        : lang === 'hi'
        ? 'सभी शहर'
        : 'All Cities'
      : localizeCityText(cityFilter, locations, lang);

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Header */}
      <h1 className="font-heading font-extrabold text-2xl text-[var(--app-heading)] px-0.5">
        {activeTab === 'jobs'
          ? copy.nav.jobs
          : lang === 'mr'
          ? 'व्यवसाय जाहिराती'
          : lang === 'hi'
          ? 'बिज़नेस विज्ञापन'
          : 'Business Ads'}
      </h1>

      {/* Segmented Pill Switcher: Jobs | Business Ads */}
      <div className="inline-grid grid-cols-2 w-full sm:w-auto sm:min-w-[300px] p-1 rounded-full bg-[var(--app-soft)] border border-[var(--app-border)]">
        {(
          [
            {
              id: 'jobs',
              label: lang === 'mr' ? 'जॉब्स' : lang === 'hi' ? 'जॉब्स' : 'Jobs',
            },
            {
              id: 'business_ads',
              label:
                lang === 'mr'
                  ? 'व्यवसाय जाहिराती'
                  : lang === 'hi'
                  ? 'बिज़नेस विज्ञापन'
                  : 'Business Ads',
            },
          ] as Array<{ id: JobsTab; label: string }>
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'relative py-2.5 px-5 rounded-full text-xs sm:text-sm font-bold transition-colors',
                isActive
                  ? 'text-white'
                  : 'text-[var(--app-heading)]/75 hover:text-[var(--app-heading)]'
              )}
            >
              {isActive && (
                <motion.span
                  layoutId="jobs-page-tab-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-[#3d0e31] dark:bg-[#ee6244] shadow-sm"
                />
              )}
              <span className="relative z-10">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Search Pill */}
      <div className="relative">
        <Search className="w-[18px] h-[18px] text-[#3d0e31] dark:text-[#f06343] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={
            lang === 'mr'
              ? 'परिसर, गाव, पिनकोड किंवा क्षेत्र शोधा...'
              : lang === 'hi'
              ? 'क्षेत्र, गाँव, पिनकोड या फील्ड खोजें...'
              : 'Search area, village, pincode, or field...'
          }
          className="w-full min-h-[48px] pl-11 pr-4 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] text-sm text-[var(--app-heading)] placeholder:text-[var(--app-muted)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.14)] focus:outline-none focus:ring-2 focus:ring-[#ee6244]/25 focus:border-[#ee6244]/50 transition-all"
        />
      </div>

      {/* Two Side-by-Side Filter Dropdown Pills */}
      <div className="grid grid-cols-2 gap-3">
        <div className="relative" ref={fieldMenuRef}>
          <button
            type="button"
            onClick={() => {
              setFieldMenuOpen((o) => !o);
              setCityMenuOpen(false);
            }}
            aria-haspopup="listbox"
            aria-expanded={fieldMenuOpen}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] text-sm font-semibold text-[var(--app-heading)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.14)] focus:outline-none focus:ring-2 focus:ring-[#ee6244]/25 cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Briefcase className="w-4 h-4 text-[#3d0e31] dark:text-[#f06343] shrink-0" />
              <span className="truncate">
                {selectedField === 'all' ? allFieldsLabel : selectedField}
              </span>
            </span>
            <ChevronDown
              className={cn(
                'w-4 h-4 text-[var(--app-heading)]/70 shrink-0 transition-transform',
                fieldMenuOpen && 'rotate-180'
              )}
            />
          </button>

          <AnimatePresence>
            {fieldMenuOpen && (
              <motion.ul
                role="listbox"
                aria-label="Job fields"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute left-0 top-[calc(100%+6px)] z-50 w-[min(270px,82vw)] max-h-[min(340px,46vh)] overflow-y-auto overscroll-contain rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_18px_42px_-12px_rgba(46,10,36,0.28)] py-1.5"
              >
                {(['all', ...JOB_FIELDS] as const).map((field) => {
                  const isSelected = selectedField === field;
                  const label = field === 'all' ? allFieldsLabel : field;
                  return (
                    <li key={field} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedField(field);
                          setFieldMenuOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold transition-colors',
                          isSelected
                            ? 'bg-[var(--app-soft)] text-[var(--app-heading)]'
                            : 'text-[var(--app-heading)]/90 hover:bg-[var(--app-soft)]/70'
                        )}
                      >
                        <Briefcase className="w-4 h-4 text-[#3d0e31] dark:text-[#f06343] shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        <div className="relative" ref={cityMenuRef}>
          <button
            type="button"
            onClick={() => {
              setCityMenuOpen((o) => !o);
              setFieldMenuOpen(false);
            }}
            aria-haspopup="listbox"
            aria-expanded={cityMenuOpen}
            className="w-full min-h-[44px] flex items-center justify-between gap-2 px-3.5 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] text-sm font-semibold text-[var(--app-heading)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.14)] focus:outline-none focus:ring-2 focus:ring-[#ee6244]/25 cursor-pointer"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <MapPin className="w-4 h-4 text-[#3d0e31] dark:text-[#f06343] shrink-0" />
              <span className="truncate">{cityDisplay}</span>
            </span>
            <ChevronDown
              className={cn(
                'w-4 h-4 text-[var(--app-heading)]/70 shrink-0 transition-transform',
                cityMenuOpen && 'rotate-180'
              )}
            />
          </button>

          <AnimatePresence>
            {cityMenuOpen && (
              <motion.ul
                role="listbox"
                aria-label="Cities"
                initial={{ opacity: 0, y: -6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="absolute right-0 top-[calc(100%+6px)] z-50 w-[min(250px,80vw)] max-h-[min(340px,46vh)] overflow-y-auto overscroll-contain rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] shadow-[0_18px_42px_-12px_rgba(46,10,36,0.28)] py-1.5"
              >
                <li role="option" aria-selected={cityFilter === 'All Cities'}>
                  <button
                    type="button"
                    onClick={() => {
                      setCityFilter('All Cities');
                      setCityMenuOpen(false);
                    }}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold transition-colors',
                      cityFilter === 'All Cities'
                        ? 'bg-[var(--app-soft)] text-[var(--app-heading)]'
                        : 'text-[var(--app-heading)]/90 hover:bg-[var(--app-soft)]/70'
                    )}
                  >
                    <MapPin className="w-4 h-4 text-[#3d0e31] dark:text-[#f06343] shrink-0" />
                    <span className="truncate">
                      {lang === 'mr' ? 'सर्व शहरे' : lang === 'hi' ? 'सभी शहर' : 'All Cities'}
                    </span>
                  </button>
                </li>
                {locations.map((loc) => {
                  const val = loc.nameEn || loc.name;
                  const isSelected = cityFilter === val;
                  return (
                    <li key={loc.id} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => {
                          setCityFilter(val);
                          setCityMenuOpen(false);
                        }}
                        className={cn(
                          'w-full flex items-center gap-3 px-4 py-2.5 text-left text-sm font-semibold transition-colors',
                          isSelected
                            ? 'bg-[var(--app-soft)] text-[var(--app-heading)]'
                            : 'text-[var(--app-heading)]/90 hover:bg-[var(--app-soft)]/70'
                        )}
                      >
                        <MapPin className="w-4 h-4 text-[#3d0e31] dark:text-[#f06343] shrink-0" />
                        <span className="truncate">{getLocationDisplayName(loc, lang)}</span>
                      </button>
                    </li>
                  );
                })}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[16/9] rounded-[18px] animate-pulse bg-[var(--app-soft)] border border-[var(--app-border)]"
            />
          ))}
        </div>
      ) : filteredList.length === 0 ? (
        <div className="min-h-[46vh] flex flex-col items-center justify-center text-center px-6 py-12 space-y-3">
          <div className="w-20 h-20 rounded-full bg-[#efeaf0] dark:bg-[#5d1d4a]/35 border border-[#dfd5e1] dark:border-[#f06343]/25 flex items-center justify-center text-[#3d0e31] dark:text-[#f06343]">
            {activeTab === 'jobs' ? (
              <Briefcase className="w-8 h-8" strokeWidth={2} />
            ) : (
              <Megaphone className="w-8 h-8" strokeWidth={2} />
            )}
          </div>
          <h2 className="font-heading font-bold text-lg text-[var(--app-heading)]">
            {activeTab === 'jobs'
              ? lang === 'mr'
                ? 'सध्या कोणतेही जॉब्स उपलब्ध नाहीत'
                : lang === 'hi'
                ? 'अभी कोई जॉब उपलब्ध नहीं है'
                : 'No jobs found right now'
              : lang === 'mr'
              ? 'सध्या कोणत्याही व्यवसाय जाहिराती नाहीत'
              : lang === 'hi'
              ? 'अभी कोई बिज़नेस विज्ञापन नहीं है'
              : 'No business ads found right now'}
          </h2>
          <p className="text-sm text-[var(--app-muted)] max-w-xs leading-relaxed">
            {activeTab === 'jobs'
              ? `No approved job vacancies in ${cityDisplay} yet. Try switching city or field filter.`
              : `No approved business ads in ${cityDisplay} yet. Try switching city or field filter.`}
          </p>
        </div>
      ) : activeTab === 'business_ads' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {filteredList.map((ad) => {
            const candidate = ad.photoUrl || ad.imageUrl || '';
            const img = isValidImageSrc(candidate) ? candidate : '';
            return (
              <div key={ad.id} className="space-y-2.5">
                <article
                  onClick={() => setPreviewAd(ad)}
                  className="relative aspect-[1024/500] rounded-[18px] overflow-hidden cursor-pointer bg-[var(--app-surface)] border border-[var(--app-border)]/70 shadow-[0_8px_22px_-12px_rgba(46,10,36,0.28)] hover:border-[#ee6244]/50 transition-all"
                >
                  {img ? (
                    <img
                      src={img}
                      alt={ad.companyName}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : null}
                </article>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => openPhoneDialer(ad.phone)}
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] text-sm font-semibold text-[var(--app-heading)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.14)] hover:border-[#ee6244]/50 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#3d0e31] dark:text-[#f06343]" />
                    <span>{copy.common.call}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsAppChat(
                        ad.whatsapp || ad.phone,
                        `Hi ${ad.companyName}, I saw your ad on ApnoCity.`
                      )
                    }
                    className="min-h-[42px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[var(--app-surface)] border border-[var(--app-border)] text-sm font-semibold text-[var(--app-heading)] shadow-[0_4px_14px_-8px_rgba(46,10,36,0.14)] hover:border-[#10B981]/50 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-[#16A34A]" />
                    <span>{copy.common.whatsapp}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          {filteredList.map((ad, idx) => (
            <JobAdCard key={ad.id} ad={ad} index={idx} onApply={setApplyAd} />
          ))}
        </div>
      )}

      {!loading && hasMore && filteredList.length > 0 && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void load(false)}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[var(--app-surface)] border border-[var(--app-border-strong)] text-xs font-bold text-[var(--app-heading)]"
          >
            {copy.providers.loadMore}
          </button>
        </div>
      )}

      <QuickApplyModal ad={applyAd} onClose={() => setApplyAd(null)} />

      {/* Business Ad Preview Modal */}
      <ModalDialog
        open={Boolean(previewAd)}
        onClose={closePreviewModal}
        title={previewAd?.companyName || copy.common.adDetails}
        subtitle={previewAd?.place || previewAd?.districtNameEn}
      >
        {previewAd && (
          <div className="space-y-4">
            {isValidImageSrc(previewAd.photoUrl || previewAd.imageUrl) && (
              <img
                src={previewAd.photoUrl || previewAd.imageUrl}
                alt={previewAd.companyName}
                className="w-full aspect-[1024/500] object-contain rounded-[14px] border border-[var(--app-border)] bg-[var(--app-soft)]"
              />
            )}
            {previewAd.descriptionEn && (
              <p className="text-sm text-[var(--app-text)] leading-relaxed">
                {previewAd.descriptionEn}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => openPhoneDialer(previewAd.phone)}
                className="app-plum-btn flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full text-xs font-bold"
              >
                <Phone className="w-3.5 h-3.5" /> {copy.common.call}
              </button>
              <button
                type="button"
                onClick={() =>
                  openWhatsAppChat(
                    previewAd.whatsapp || previewAd.phone,
                    `Hi ${previewAd.companyName}, I saw your ad on ApnoCity.`
                  )
                }
                className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#10B981] hover:bg-[#059669] text-white text-xs font-bold"
              >
                <MessageCircle className="w-3.5 h-3.5" /> {copy.common.whatsapp}
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
