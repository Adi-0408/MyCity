import { useState, type FormEvent } from 'react';
import { ChevronDown, Loader2, MessageCircle, Phone, Clock, HelpCircle } from 'lucide-react';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { HELP_FAQS } from '@/data/defaults';
import { submitSupportTicket } from '@/data/repositories/supportRepo';
import { openPhoneDialer, openWhatsAppChat } from '@/lib/contactLauncher';
import { getPhoneError } from '@/lib/phoneUtils';
import { PhoneInput } from '@/components/app/PhoneInput';

export function HelpPage() {
  const lang = useAppStore((s) => s.lang);
  const settings = useAppStore((s) => s.settings);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [contactPhone, setContactPhone] = useState(userProfile?.phone || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!subject.trim() || !message.trim()) {
      setError(copy.help.subjectMessageRequired);
      return;
    }
    const phoneErr = getPhoneError(contactPhone, { required: false, label: copy.help.contactPhone, lang });
    if (phoneErr) {
      setError(phoneErr);
      return;
    }
    setSubmitting(true);
    try {
      await submitSupportTicket({
        userId: authUser?.uid || 'guest',
        userEmail: userProfile?.email || authUser?.email || '',
        subject,
        message,
        contactPhone,
      });
      setSubject('');
      setMessage('');
      pushToast(copy.help.ticketSent, 'success');
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.help.ticketError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="app-hero-banner rounded-[22px] p-5 sm:p-7 space-y-2">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
          <HelpCircle className="w-3 h-3 text-[#f06343]" /> {copy.help.deskBadge}
        </span>
        <h1 className="app-editorial font-bold text-2xl sm:text-3xl text-white">
          {copy.help.title}
        </h1>
        <p className="text-xs sm:text-sm text-white/80">{copy.help.subtitle}</p>
        <p className="inline-flex items-center gap-1.5 text-[11px] text-white/75 pt-1">
          <Clock className="w-3.5 h-3.5 text-[#ffc400]" />
          {settings.supportHours}
        </p>
      </div>

      {/* Direct Support Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() =>
            openWhatsAppChat(
              settings.supportWhatsapp || settings.supportPhone,
              copy.help.whatsappPrefill
            )
          }
          className="app-card p-4 flex items-center gap-3.5 text-left hover:border-[#10B981] transition-colors"
        >
          <span className="w-11 h-11 rounded-2xl bg-[#10B981] text-white flex items-center justify-center shrink-0">
            <MessageCircle className="w-5 h-5" />
          </span>
          <div>
            <p className="font-heading font-bold text-sm text-[var(--app-heading)]">
              {copy.help.whatsappSupport}
            </p>
            <p className="text-xs text-[var(--app-muted)]">
              {settings.supportWhatsapp || settings.supportPhone}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => openPhoneDialer(settings.supportPhone)}
          className="app-card p-4 flex items-center gap-3.5 text-left hover:border-[#ee6244] transition-colors"
        >
          <span className="w-11 h-11 rounded-2xl bg-[#3d0e31] text-white flex items-center justify-center shrink-0">
            <Phone className="w-5 h-5" />
          </span>
          <div>
            <p className="font-heading font-bold text-sm text-[var(--app-heading)]">
              {copy.help.callSupport}
            </p>
            <p className="text-xs text-[var(--app-muted)]">{settings.supportPhone}</p>
          </div>
        </button>
      </div>

      {/* FAQs */}
      <section className="space-y-3">
        <h2 className="app-editorial font-bold text-xl text-[var(--app-heading)]">
          {copy.help.faqTitle}
        </h2>
        <div className="space-y-2.5">
          {HELP_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={idx} className="app-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left"
                >
                  <span className="font-heading font-bold text-sm text-[var(--app-heading)]">
                    {faq.q[lang] || faq.q.en}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[var(--app-muted)] shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-[var(--app-muted)] leading-relaxed border-t border-[var(--app-border)] pt-3">
                    {faq.a[lang] || faq.a.en}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Support Ticket Form */}
      <form onSubmit={handleSubmit} className="app-card p-5 sm:p-6 space-y-4">
        <h2 className="app-editorial font-bold text-xl text-[var(--app-heading)]">
          {copy.help.ticketTitle}
        </h2>

        <div className="space-y-1.5">
          <label htmlFor="tkt-subj" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.help.subject} <span className="text-[#ee6244]">*</span>
          </label>
          <input
            id="tkt-subj"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder={copy.help.subjectPlaceholder}
            className="app-input w-full min-h-[44px] px-3.5 text-sm"
          />
        </div>

        <PhoneInput
          label={copy.help.contactPhone}
          value={contactPhone}
          onChange={setContactPhone}
        />

        <div className="space-y-1.5">
          <label htmlFor="tkt-msg" className="block text-xs font-semibold text-[var(--app-heading)]">
            {copy.help.message} <span className="text-[#ee6244]">*</span>
          </label>
          <textarea
            id="tkt-msg"
            rows={4}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={copy.help.messagePlaceholder}
            className="app-input w-full p-3.5 text-sm"
          />
        </div>

        {error && (
          <p className="text-xs font-semibold text-[#c81e3a] dark:text-[#fda4af]">{error}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="app-coral-btn w-full min-h-[46px] rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{copy.help.sendTicket}</span>
        </button>
      </form>
    </div>
  );
}
