import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import {
  Loader2,
  LogIn,
  LogOut,
  Trash2,
  User,
  Heart,
  Briefcase,
  MapPin,
  Clock,
  Phone,
  ExternalLink,
  ShieldAlert,
  HelpCircle,
  ChevronRight,
  Pencil,
  Settings,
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
  const favoriteProviders = useAppStore((s) => s.favoriteProviders);
  const favoriteAds = useAppStore((s) => s.favoriteAds);
  const savedCount = favoriteProviders.length + favoriteAds.length;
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
  const [settingsOpen, setSettingsOpen] = useState(false);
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
      {/* Page Title (matches mobile Profile & Settings) */}
      <h1 className="font-heading font-extrabold text-xl sm:text-2xl text-[var(--app-heading)] px-0.5">
        {lang === 'mr' ? 'प्रोफाइल आणि सेटिंग्ज' : lang === 'hi' ? 'प्रोफाइल और सेटिंग्स' : 'Profile & Settings'}
      </h1>

      {/* Clean Profile Header Card */}
      {authUser ? (
        <div className="app-card p-4 sm:p-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-full overflow-hidden bg-[#efeaf0] dark:bg-[#5d1d4a]/40 border border-[#dfd5e1] dark:border-white/15 text-[#3d0e31] dark:text-[#f06343] font-heading font-extrabold text-xl flex items-center justify-center shrink-0">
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
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 min-w-0">
                <h2 className="font-heading font-bold text-base text-[var(--app-heading)] truncate">
                  {userProfile?.name || authUser.displayName || copy.profile.memberFallback}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-[var(--app-sage-bg)] border border-[var(--app-sage-border)] text-[var(--app-sage)] text-[10px] font-bold shrink-0">
                  {isProvider
                    ? lang === 'mr' ? 'सेवा' : lang === 'hi' ? 'सेवा' : 'Provider'
                    : lang === 'mr' ? 'ग्राहक' : lang === 'hi' ? 'कस्टमर' : 'Customer'}
                </span>
              </div>
              <p className="text-xs text-[var(--app-muted)] truncate">
                {userProfile?.email || authUser.email}
              </p>
              {userProfile?.city && (
                <p className="text-xs text-[var(--app-muted)]">
                  {localizeCityText(userProfile.city, locations, lang)}
                  {userProfile.phone ? ` • ${userProfile.phone}` : ''}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEditOpen(true)}
            aria-label={copy.profile.editProfile}
            className="w-10 h-10 rounded-full hover:bg-[var(--app-soft)] text-[#3d0e31] dark:text-[#f06343] flex items-center justify-center shrink-0 transition-colors"
          >
            <Pencil className="w-4 h-4" />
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

      {/* Compact Action List: Switch to Business & Saved */}
      <div className="space-y-2.5">
        {!isProvider && (
          <Link
            to="/join-service"
            className="app-card p-4 flex items-center justify-between gap-3 hover:bg-[var(--app-soft)]/50 transition-colors group"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-[#efeaf0] dark:bg-[#5d1d4a]/35 flex items-center justify-center text-[#3d0e31] dark:text-[#f06343] shrink-0">
                <Briefcase className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0">
                <span className="block text-sm font-bold text-[var(--app-heading)]">
                  {lang === 'mr'
                    ? 'व्यवसायाकडे स्विच करा'
                    : lang === 'hi'
                    ? 'बिज़नेस में स्विच करें'
                    : 'Switch to Business'}
                </span>
                <span className="block text-xs text-[var(--app-muted)] truncate">
                  {lang === 'mr'
                    ? 'तुमची सेवा प्रोफाइल तयार करा'
                    : lang === 'hi'
                    ? 'अपनी सेवा प्रोफाइल बनाएं'
                    : 'Create & manage your service listing'}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--app-muted)] shrink-0 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}

        <Link
          to="/favorites"
          className="app-card p-4 flex items-center justify-between gap-3 hover:bg-[var(--app-soft)]/50 transition-colors group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#fbeee6] dark:bg-[#ee6244]/20 flex items-center justify-center text-[#ee6244] shrink-0">
              <Heart className="w-[18px] h-[18px] fill-[#ee6244]/20" />
            </span>
            <span className="text-sm font-bold text-[var(--app-heading)]">
              {copy.nav.saved}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {savedCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#ee6244]/12 text-[#ee6244] text-[11px] font-bold">
                {savedCount}
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-[var(--app-muted)] transition-transform group-hover:translate-x-0.5" />
          </div>
        </Link>
      </div>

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

      {/* Settings, Emergency SOS & Help */}
      <section className="space-y-2.5">
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          className="w-full app-card p-4 flex items-center justify-between gap-3 text-left hover:bg-[var(--app-soft)]/50 transition-colors group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#efeaf0] dark:bg-[#5d1d4a]/35 flex items-center justify-center text-[#3d0e31] dark:text-[#f06343] shrink-0">
              <Settings className="w-[18px] h-[18px]" />
            </span>
            <div className="min-w-0">
              <span className="block text-sm font-bold text-[var(--app-heading)] truncate">
                {lang === 'mr' ? 'सेटिंग्ज' : lang === 'hi' ? 'सेटिंग्स' : 'Settings'}
              </span>
              <span className="block text-xs text-[var(--app-muted)] truncate">
                {lang === 'mr'
                  ? 'थीम आणि भाषा'
                  : lang === 'hi'
                  ? 'थीम और भाषा'
                  : `${copy.profile.appearance} & ${copy.profile.language}`}
              </span>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--app-muted)] shrink-0 transition-transform group-hover:translate-x-0.5" />
        </button>

        <Link
          to="/emergency"
          className="app-card p-4 flex items-center justify-between gap-3 hover:bg-[var(--app-soft)]/50 transition-colors group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[#f9e6e8] dark:bg-rose-500/20 flex items-center justify-center text-[#a62639] dark:text-rose-300 shrink-0">
              <ShieldAlert className="w-[18px] h-[18px]" />
            </span>
            <span className="text-sm font-bold text-[var(--app-heading)] truncate">
              {copy.home.quickEmergency}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--app-muted)] shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>

        <Link
          to="/help"
          className="app-card p-4 flex items-center justify-between gap-3 hover:bg-[var(--app-soft)]/50 transition-colors group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="w-10 h-10 rounded-xl bg-[var(--app-sage-bg)] flex items-center justify-center text-[var(--app-sage)] shrink-0">
              <HelpCircle className="w-[18px] h-[18px]" />
            </span>
            <span className="text-sm font-bold text-[var(--app-heading)] truncate">
              {copy.home.quickHelp}
            </span>
          </div>
          <ChevronRight className="w-4 h-4 text-[var(--app-muted)] shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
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

      {/* Settings Modal (Appearance & Language) */}
      <ModalDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        title={lang === 'mr' ? 'सेटिंग्ज' : lang === 'hi' ? 'सेटिंग्स' : 'Settings'}
        subtitle={
          lang === 'mr'
            ? 'तुमची पसंतीची थीम आणि भाषा निवडा'
            : lang === 'hi'
            ? 'अपनी पसंदीदा थीम और भाषा चुनें'
            : 'Choose your preferred appearance and language'
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--app-soft)] border border-[var(--app-border)]">
            <span className="text-sm font-semibold text-[var(--app-heading)] shrink-0">
              {copy.profile.appearance}
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)]">
              {(
                [
                  { id: 'light', label: copy.profile.light },
                  { id: 'dark', label: copy.profile.dark },
                  { id: 'system', label: copy.profile.system },
                ] as Array<{ id: AppThemeMode; label: string }>
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setThemeMode(opt.id)}
                  className={cn(
                    'px-3 py-1.5 rounded-full text-xs font-bold transition-all',
                    themeMode === opt.id
                      ? 'bg-[#3d0e31] dark:bg-[#ee6244] text-white shadow-sm'
                      : 'text-[var(--app-heading)]/75 hover:text-[var(--app-heading)]'
                  )}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--app-soft)] border border-[var(--app-border)]">
            <span className="text-sm font-semibold text-[var(--app-heading)] shrink-0">
              {copy.profile.language}
            </span>
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)]">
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
                    'px-3 py-1.5 rounded-full text-xs font-bold transition-all',
                    lang === l.id
                      ? 'bg-[#3d0e31] dark:bg-[#ee6244] text-white shadow-sm'
                      : 'text-[var(--app-heading)]/75 hover:text-[var(--app-heading)]'
                  )}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </ModalDialog>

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
            uploadFolder="profile"
            uploadLabel="profile_photo"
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
