import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, Search, UserPlus } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { ServiceCard } from '@/components/app/ServiceCard';
import { EmptyState } from '@/components/app/EmptyState';

export function JoinServicePage() {
  const lang = useAppStore((s) => s.lang);
  const userProfile = useAppStore((s) => s.userProfile);
  const services = useAppStore((s) => s.services);
  const catalogLoading = useAppStore((s) => s.catalogLoading);
  const loadCatalog = useAppStore((s) => s.loadCatalog);
  const copy = getAppCopy(lang);
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (userProfile?.role !== 'service') {
      void loadCatalog(true);
    }
  }, [loadCatalog, userProfile?.role]);

  if (userProfile?.role === 'service') {
    return <Navigate to="/profile" replace />;
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return services.filter((s) => {
      if (s.type === 'job_ad') return false;
      if (!q) return true;
      return `${s.nameEn} ${s.nameMr || ''} ${s.nameHi || ''}`.toLowerCase().includes(q);
    });
  }, [services, query]);

  return (
    <div className="space-y-5">
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-7 space-y-2">
        <Link
          to="/app"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/75 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> {copy.providers.back}
        </Link>
        <h1 className="app-editorial font-bold text-2xl sm:text-3xl text-white">
          {copy.register.joinTitle}
        </h1>
        <p className="text-xs sm:text-sm text-white/80 max-w-xl">{copy.register.joinSubtitle}</p>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[var(--app-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={copy.register.searchPlaceholder}
          className="app-input w-full min-h-[44px] pl-10 pr-3 text-sm"
        />
      </div>

      {catalogLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="app-card h-44 animate-pulse bg-[var(--app-soft)]" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<UserPlus className="w-6 h-6" />}
          title={copy.register.emptyCategories}
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {filtered.map((svc) => (
            <ServiceCard key={svc.id} service={svc} to={`/register/${svc.id}`} showPriceBadge />
          ))}
        </div>
      )}
    </div>
  );
}
