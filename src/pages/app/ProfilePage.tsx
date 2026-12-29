import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import {
  Globe,
  Loader2,
  LogIn,
  LogOut,
  Megaphone,
  Monitor,
  Moon,
  Sun,
  Trash2,
  User,
  UserPlus,
  Heart,
  Briefcase,
  MapPin,
  Clock,
  Phone,
  PhoneCall,
  ExternalLink,
  ShieldAlert,
  HelpCircle,
  ChevronRight,
} from 'lucide-react';
import { auth } from '@/lib/firebase';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { getRegistrationLabels } from '@/i18n/registrationTranslations';
import { subscribeMyJobAds } from '@/data/repositories/adsJobsRepo';
import { subscribeProvidersByUser } from '@/data/repositories/providerRepo';
import {
  deleteAccountCompletely,
  updateUserProfileAndSyncProviders,
} from '@/data/repositories/userRepo';
import { getPhoneError } from '@/lib/phoneUtils';
import { isAdLiveAndActive } from '@/lib/dateUtils';
import { getLocationDisplayName, localizeCityText } from '@/i18n/localizeHelpers';
import type { AppLanguage, AppThemeMode, JobAdRecord, ProviderRecord } from '@/types/models';
import { PhoneInput } from '@/components/app/PhoneInput';
import { ImageUploadField } from '@/components/app/ImageUploadField';
import { ModalDialog } from '@/components/app/ModalDialog';
import { EmptyState } from '@/components/app/EmptyState';
import { cn } from '@/components/app/cn';

export function ProfilePage() {
  const navigate = useNavigate();
  const lang = useAppStore((s) => s.lang);
  const themeMode = useAppStore((s) => s.themeMode);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const locations = useAppStore((s) => s.locations);
  const setLang = useAppStore((s) => s.setLang);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const setAuthState = useAppStore((s) => s.setAuthState);
  const setUserProfile = useAppStore((s) => s.setUserProfile);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);
  const regL = getRegistrationLabels(lang);

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(userProfile?.name || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [city, setCity] = useState(userProfile?.city || 'Sangli');
  const [address, setAddress] = useState(userProfile?.address || '');
  const [shopName, setShopName] = useState(userProfile?.shopName || '');
  const [workTime, setWorkTime] = useState(userProfile?.workTime || '');
  const [avatar, setAvatar] = useState(userProfile?.profilePhotoPath || '');
  const [saving, setSaving] = useState(false);

  const [myAds, setMyAds] = useState<JobAdRecord[]>([]);
  const [adsLoading, setAdsLoading] = useState(false);
  const [myProviders, setMyProviders] = useState<ProviderRecord[]>([]);
  const [providersLoading, setProvidersLoading] = useState(false);

  const isProvider = userProfile?.role === 'service' || myProviders.length > 0;

  useEffect(() => {
    if (!authUser) {
      setMyProviders([]);
      return;
    }
    setProvidersLoading(true);
    const unsub = subscribeProvidersByUser(
      authUser.uid,
      (list) => {
        setMyProviders(list);
        setProvidersLoading(false);
      },
      () => {
        setMyProviders([]);
        setProvidersLoading(false);
      }
    );
    return () => unsub();
  }, [authUser]);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!userProfile) return;
    setName(userProfile.name || '');
    setPhone(userProfile.phone || '');
    setCity(userProfile.city || 'Sangli');
    setAddress(userProfile.address || '');
    setShopName(userProfile.shopName || '');
    setWorkTime(userProfile.workTime || '');
    setAvatar(userProfile.profilePhotoPath || '');
  }, [userProfile]);

  useEffect(() => {
    if (!authUser) {
      setMyAds([]);
      return;
    }
    setAdsLoading(true);
    const unsub = subscribeMyJobAds(
      authUser.uid,
      (ads) => {
        setMyAds(ads);
        setAdsLoading(false);
      },
      () => {
        setAdsLoading(false);
      }
    );
    return () => unsub();
  }, [authUser]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!userProfile) return;
    const phoneErr = getPhoneError(phone, { required: false, label: copy.profile.phone, lang });
    if (phoneErr) {
      pushToast(phoneErr, 'error');
      return;
    }
    setSaving(true);
    try {
      const updated = await updateUserProfileAndSyncProviders(userProfile, {
        name: name.trim(),
        phone,
        city,
        address: address.trim(),
        shopName: shopName.trim(),
        workTime: workTime.trim(),
        profilePhotoPath: avatar,
      });
      setUserProfile(updated);
      setEditOpen(false);
      pushToast(copy.profile.updatedToast, 'success');
    } catch {
      pushToast(copy.profile.updateError, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await signOut(auth);
    setAuthState(null, null, true);
    pushToast(copy.profile.signedOutToast, 'info');
    navigate('/');
  };

  const usesPassword = authUser?.providerData.some((p) => p.providerId === 'password') ?? false;

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) return;
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteAccountCompletely(authUser, deletePassword);
      setDeleteOpen(false);
      setAuthState(null, null, true);
      pushToast(copy.profile.deletedToast, 'info');
      navigate('/');
    } catch (err) {
      setDeleteError(
        err instanceof Error
          ? err.message.replace(/^Firebase:\s*/i, '')
          : copy.profile.deleteError
      );
    } finally {
      setDeleting(false);
    }
  };

  const getAdStatusBadge = (ad: JobAdRecord) => {
    if (ad.status === 'rejected') {
      return {
        label: copy.profile.rejected,
        cls: 'bg-[var(--app-danger-bg)] border-[var(--app-danger-border)] text-[var(--app-danger)]',
      };
    }
    if (isAdLiveAndActive(ad) || ['live', 'scheduled', 'active', 'approved'].includes(ad.status)) {
      return {
        label: copy.profile.live,
        cls: 'bg-[var(--app-sage-bg)] border-[var(--app-sage-border)] text-[var(--app-sage)]',
      };
    }
    return {
      label: copy.profile.pending,
      cls: 'bg-[#fbeee6] border-[#edd0bc] text-[#8c3d19]',
    };
  };

  const initials = (userProfile?.name || authUser?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Clean Profile Header Card — explicitly NO green "SERVICE MAN" badge */}
      {authUser ? (
        <div className="app-card p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gradient-to-br from-[#3d0e31] to-[#5d1d4a] text-white font-heading font-bold text-2xl flex items-center justify-center shrink-0 ring-2 ring-[var(--app-border)]">
              {userProfile?.profilePhotoPath ? (
                <img
                  src={userProfile.profilePhotoPath}
                  alt={userProfile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <h1 className="app-editorial font-bold text-xl text-[var(--app-heading)] truncate">
                {userProfile?.name || authUser.displayName || copy.profile.memberFallback}
              </h1>
              <p className="text-xs text-[var(--app-muted)] truncate">
                {userProfile?.email || authUser.email}
              </p>
              {userProfile?.city && (
                <p className="text-xs text-[var(--app-muted)] mt-0.5">
                  {localizeCityText(userProfile.city, locations, lang)}
                  {userProfile.phone ? ` • ${userProfile.phone}` : ''}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="app-plum-btn px-4 py-2 rounded-full text-xs font-bold"
          >
            {copy.profile.editProfile}
          </button>
        </div>
      ) : (
        <EmptyState
          icon={<User className="w-6 h-6" />}
          title={copy.profile.title}
          description={copy.profile.signInDescription}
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
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { to: '/calls', label: copy.nav.calls, icon: PhoneCall },
          { to: '/favorites', label: copy.nav.saved, icon: Heart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="app-card p-3.5 flex flex-col items-center justify-center gap-2 text-center hover:border-[#ee6244]/50 transition-colors"
            >
              <span className="w-9 h-9 rounded-xl bg-[var(--app-soft)] border border-[var(--app-border)] flex items-center justify-center text-[#5d1d4a] dark:text-[#f06343]">
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-xs font-bold text-[var(--app-heading)]">{item.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Switch to Business (Service + Business Ads) */}
      <section className="app-card p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="app-editorial font-bold text-lg text-[var(--app-heading)] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#ee6244]" />
              <span>
                {lang === 'mr'
                  ? 'व्यवसायाकडे स्विच करा'
                  : lang === 'hi'
                  ? 'बिज़नेस में स्विच करें'
                  : 'Switch to Business'}
              </span>
            </h2>
            <p className="text-xs text-[var(--app-muted)] mt-0.5">
              {lang === 'mr'
                ? 'तुमची सेवा नोंदवा किंवा व्यवसायाची जाहिरात पोस्ट करा'
                : lang === 'hi'
                ? 'अपनी सेवा जोड़ें या व्यवसाय का विज्ञापन पोस्ट करें'
                : 'List your service or promote your business with ads'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {!isProvider && (
            <Link
              to="/join-service"
              className="p-4 rounded-[16px] bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] hover:opacity-95 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-white/80 dark:bg-emerald-500/20 flex items-center justify-center text-[var(--app-sage)] shrink-0">
                  <UserPlus className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <p className="font-heading font-bold text-sm text-[var(--app-sage)]">
                    {lang === 'mr' ? '१. सेवा' : lang === 'hi' ? '1. सेवा' : '1. Service'}
                  </p>
                  <p className="text-[11px] text-[var(--app-sage)]/80 truncate">
                    {lang === 'mr'
                      ? 'तुमची सेवा प्रोफाइल तयार करा'
                      : lang === 'hi'
                      ? 'अपनी सेवा प्रोफाइल बनाएं'
                      : 'Create your service profile'}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--app-sage)] shrink-0 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}

          <Link
            to="/business-ad"
            className={cn(
              'p-4 rounded-[16px] bg-[#3d0e31] border border-[#5d1d4a] hover:bg-[#521642] transition-all flex items-center justify-between gap-3 group',
              isProvider && 'sm:col-span-2'
            )}
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center text-[#f06343] shrink-0">
                <Megaphone className="w-5 h-5" />
              </span>
              <div className="min-w-0">
                <p className="font-heading font-bold text-sm text-white">
                  {lang === 'mr'
                    ? isProvider
                      ? 'व्यवसाय जाहिरात'
                      : '२. व्यवसाय जाहिरात'
                    : lang === 'hi'
                    ? isProvider
                      ? 'व्यावसायिक विज्ञापन'
                      : '2. व्यावसायिक विज्ञापन'
                    : isProvider
                    ? 'Business Ads'
                    : '2. Business Ads'}
                </p>
                <p className="text-[11px] text-white/75 truncate">
                  {lang === 'mr'
                    ? 'होम स्क्रीन व जॉब्सवर जाहिरात दाखवा'
                    : lang === 'hi'
                    ? 'होम स्क्रीन और जॉब्स पर विज्ञापन दिखाएं'
                    : 'Publish ads on Home & Jobs'}
                </p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-white/80 shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        </div>
      </section>

      {/* My Registered Service Listing(s) */}
      {authUser && (providersLoading || myProviders.length > 0) && (
        <section className="app-card p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="app-editorial font-bold text-lg text-[var(--app-heading)] flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[#ee6244]" />
              <span>{regL.myService}</span>
            </h2>
          </div>

          {providersLoading && myProviders.length === 0 ? (
            <div className="h-20 rounded-xl bg-[var(--app-soft)] animate-pulse" />
          ) : (
            <div className="space-y-3">
              {myProviders.map((prov) => (
                <div
                  key={prov.id}
                  className="p-4 rounded-[14px] bg-[var(--app-soft)] border border-[var(--app-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                        {lang === 'mr'
                          ? prov.categoryNameMr || prov.categoryNameEn || prov.categoryName || regL.serviceListing
                          : prov.categoryNameEn || prov.categoryName || regL.serviceListing}
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)] text-[10px] font-bold uppercase tracking-wide">
                        {prov.status === 'suspended' ? regL.suspended : regL.live}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[var(--app-text)]">
                      {prov.shopName || prov.name}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--app-muted)]">
                      {(prov.townNameEn || prov.districtId) && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#ee6244]" />
                          {localizeCityText(prov.townNameEn || prov.districtId || '', locations, lang)}
                        </span>
                      )}
                      {prov.workTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {prov.workTime}
                        </span>
                      )}
                      {prov.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {prov.phone}
                        </span>
                      )}
                      {prov.experience && <span>{prov.experience}</span>}
                    </div>
                  </div>
                  {prov.categoryId && (
                    <Link
                      to={`/providers/${prov.categoryId}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full bg-[#3d0e31] hover:bg-[#521642] text-white text-xs font-bold shrink-0 transition-colors"
                    >
                      <span>{regL.viewListing}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* My Advertisement History */}
      {authUser && (
        <section className="app-card p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="app-editorial font-bold text-lg text-[var(--app-heading)]">
              {copy.profile.myAds}
            </h2>
            <Link to="/business-ad" className="text-xs font-bold text-[#ee6244] hover:underline">
              {copy.common.postAdShort}
            </Link>
          </div>

          {adsLoading ? (
            <div className="h-20 rounded-xl bg-[var(--app-soft)] animate-pulse" />
          ) : myAds.length === 0 ? (
            <p className="text-xs text-[var(--app-muted)] py-3">{copy.profile.noAds}</p>
          ) : (
            <div className="space-y-3">
              {myAds.map((ad) => {
                const badge = getAdStatusBadge(ad);
                const note = ad.rejectionReason || ad.adminNote || ad.adminMessage;
                return (
                  <div
                    key={ad.id}
                    className="p-3.5 rounded-[14px] bg-[var(--app-soft)] border border-[var(--app-border)] space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-heading font-bold text-sm text-[var(--app-heading)]">
                          {ad.companyName}
                        </h3>
                        <p className="text-[11px] text-[var(--app-muted)]">
                          {ad.place || ad.districtNameEn} • {ad.days || 1} {ad.days === 1 ? copy.common.day : copy.common.days}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-wide',
                          badge.cls
                        )}
                      >
                        {badge.label}
                      </span>
                    </div>
                    {note && (
                      <p className="text-xs p-2.5 rounded-lg bg-[var(--app-surface)] border border-[var(--app-border)] text-[var(--app-text)]">
                        <strong>{copy.profile.adminNote}:</strong> {note}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Theme & Language Settings */}
      <section className="app-card p-5 space-y-4">
        <div className="space-y-2">
          <h2 className="font-heading font-bold text-sm text-[var(--app-heading)] flex items-center gap-2">
            <Sun className="w-4 h-4 text-[#ee6244]" />
            {copy.profile.appearance}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'light', label: copy.profile.light, icon: Sun },
                { id: 'dark', label: copy.profile.dark, icon: Moon },
                { id: 'system', label: copy.profile.system, icon: Monitor },
              ] as Array<{ id: AppThemeMode; label: string; icon: typeof Sun }>
            ).map((opt) => {
              const Icon = opt.icon;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemeMode(opt.id)}
                  className={cn(
                    'flex items-center justify-center gap-1.5 py-2.5 rounded-[12px] border text-xs font-bold transition-colors',
                    themeMode === opt.id
                      ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                      : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[var(--app-border)]">
          <h2 className="font-heading font-bold text-sm text-[var(--app-heading)] flex items-center gap-2">
            <Globe className="w-4 h-4 text-[#ee6244]" />
            {copy.profile.language}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'en', label: lang === 'mr' ? 'इंग्रजी' : lang === 'hi' ? 'अंग्रेज़ी' : 'English' },
                { id: 'mr', label: 'मराठी' },
                { id: 'hi', label: 'हिंदी' },
              ] as Array<{ id: AppLanguage; label: string }>
            ).map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => setLang(l.id)}
                className={cn(
                  'py-2.5 rounded-[12px] border text-xs font-bold transition-colors',
                  lang === l.id
                    ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                    : 'bg-[var(--app-soft)] border-[var(--app-border)] text-[var(--app-heading)]'
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[var(--app-border)]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Link
              to="/emergency"
              className="flex items-center justify-between gap-3 p-3 rounded-[14px] bg-[#f9e6e8] dark:bg-rose-500/20 border border-[#eac7cc] dark:border-rose-500/40 text-[#a62639] dark:text-rose-200 hover:opacity-90 transition-opacity"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-white/70 dark:bg-rose-500/25 flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold truncate">{copy.home.quickEmergency}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 opacity-75" />
            </Link>

            <Link
              to="/help"
              className="flex items-center justify-between gap-3 p-3 rounded-[14px] bg-[var(--app-soft)] border border-[var(--app-border)] text-[var(--app-heading)] hover:border-[#ee6244]/50 transition-colors"
            >
              <span className="inline-flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[var(--app-surface)] border border-[var(--app-border)] flex items-center justify-center shrink-0 text-[#5d1d4a] dark:text-[#f06343]">
                  <HelpCircle className="w-4 h-4" />
                </span>
                <span className="text-xs font-bold truncate">{copy.home.quickHelp}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-[var(--app-muted)]" />
            </Link>
          </div>
        </div>
      </section>

      {/* Logout & Permanent Account Deletion */}
      {authUser && (
        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-xs font-bold text-[var(--app-heading)] hover:bg-[var(--app-soft)]"
          >
            <LogOut className="w-4 h-4" />
            {copy.profile.logout}
          </button>

          <button
            type="button"
            onClick={() => {
              setDeletePassword('');
              setDeleteError(null);
              setDeleteOpen(true);
            }}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-full border border-[var(--app-danger-border)] bg-[var(--app-danger-bg)] text-xs font-bold text-[var(--app-danger)] hover:opacity-90"
          >
            <Trash2 className="w-4 h-4" />
            {copy.profile.deleteAccount}
          </button>
        </div>
      )}

      {/* Edit Profile Modal */}
      <ModalDialog
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={copy.profile.editProfile}
        subtitle={copy.profile.editSubtitle}
      >
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <ImageUploadField
            label={copy.profile.profilePhoto}
            value={avatar}
            onChange={setAvatar}
            aspectClass="h-28"
          />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={copy.profile.fullName}
            className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
          />
          <PhoneInput label={copy.profile.phone} value={phone} onChange={setPhone} />
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
          >
            {locations.map((loc) => (
              <option key={loc.id} value={loc.nameEn || loc.name}>
                {getLocationDisplayName(loc, lang)}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={copy.profile.address}
            className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={shopName}
              onChange={(e) => setShopName(e.target.value)}
              placeholder={copy.profile.shopNameOptional}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
            <input
              type="text"
              value={workTime}
              onChange={(e) => setWorkTime(e.target.value)}
              placeholder={copy.profile.workTimeOptional}
              className="app-input w-full min-h-[44px] px-3.5 text-sm font-medium"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="app-coral-btn w-full min-h-[46px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {copy.profile.saveChanges}
          </button>
        </form>
      </ModalDialog>

      {/* Delete Account Modal */}
      <ModalDialog
        open={deleteOpen}
        onClose={() => {
          if (!deleting) setDeleteOpen(false);
        }}
        title={copy.profile.deleteAccount}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleDeleteAccount} className="space-y-4">
          <p className="text-xs text-[var(--app-danger)] bg-[var(--app-danger-bg)] border border-[var(--app-danger-border)] p-3 rounded-[12px] leading-relaxed">
            {copy.profile.deleteWarning}
          </p>
          {usesPassword && (
            <div className="space-y-1.5">
              <label htmlFor="del-pw" className="block text-xs font-semibold text-[var(--app-heading)]">
                {copy.profile.passwordConfirm}
              </label>
              <input
                id="del-pw"
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="app-input w-full min-h-[44px] px-3.5 text-sm"
              />
            </div>
          )}
          {deleteError && (
            <p className="text-xs font-semibold text-[var(--app-danger)]">{deleteError}</p>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              autoFocus
              disabled={deleting}
              onClick={() => setDeleteOpen(false)}
              className="flex-1 py-2.5 rounded-full border border-[var(--app-border-strong)] bg-[var(--app-soft)] text-xs font-bold text-[var(--app-heading)]"
            >
              {copy.common.cancel}
            </button>
            <button
              type="submit"
              disabled={deleting}
              className="flex-1 py-2.5 rounded-full bg-[#c81e3a] hover:bg-[#a61830] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {copy.profile.confirmDelete}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
