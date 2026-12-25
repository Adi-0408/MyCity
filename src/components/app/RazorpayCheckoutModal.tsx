import { useState } from 'react';
import { CreditCard, Loader2, ShieldCheck, Smartphone, Landmark } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { formatINR } from '@/lib/pricingUtils';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

interface RazorpayCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: string;
  baseAmount: number;
  gstAmount?: number;
  totalAmount: number;
  onSuccess: (paymentId: string, method: string) => Promise<void> | void;
}

export function RazorpayCheckoutModal({
  open,
  onClose,
  title,
  description,
  baseAmount,
  gstAmount = 0,
  totalAmount,
  onSuccess,
}: RazorpayCheckoutModalProps) {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  const [method, setMethod] = useState<string>('UPI');
  const [processing, setProcessing] = useState(false);

  const methods = [
    { id: 'UPI', label: copy.checkout.upi, icon: Smartphone },
    { id: 'Card', label: copy.checkout.card, icon: CreditCard },
    { id: 'NetBanking', label: copy.checkout.netBanking, icon: Landmark },
  ] as const;

  const handlePay = async () => {
    setProcessing(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 650));
      const paymentId = `pay_rzp_${Date.now()}_${Math.floor(100 + Math.random() * 899)}`;
      await onSuccess(paymentId, `${method} (Razorpay Demo)`);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ModalDialog
      open={open}
      onClose={() => {
        if (!processing) onClose();
      }}
      title={copy.checkout.title}
      subtitle={title}
      maxWidthClass="max-w-md"
    >
      <div className="space-y-4">
        <div className="app-hero-banner rounded-[16px] p-4 space-y-1">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3 h-3 text-[#f06343]" />
            {copy.checkout.modeBadge}
          </span>
          <p className="text-xs text-white/80 pt-1">{description}</p>
          <p className="font-heading font-extrabold text-2xl text-white pt-1">
            {formatINR(totalAmount)}
          </p>
        </div>

        <div className="p-3.5 rounded-[14px] bg-[var(--app-soft)] border border-[var(--app-border)] space-y-1.5 text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--app-muted)]">{copy.common.baseAmount}</span>
            <span className="font-semibold text-[var(--app-heading)]">{formatINR(baseAmount)}</span>
          </div>
          {gstAmount > 0 && (
            <div className="flex justify-between">
              <span className="text-[var(--app-muted)]">{copy.common.gstLabel}</span>
              <span className="font-semibold text-[var(--app-heading)]">{formatINR(gstAmount)}</span>
            </div>
          )}
          <div className="flex justify-between pt-1.5 border-t border-[var(--app-border)] font-bold text-sm">
            <span className="text-[var(--app-heading)]">{copy.common.totalPayable}</span>
            <span className="text-[#ee6244]">{formatINR(totalAmount)}</span>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--app-muted)]">
            {copy.checkout.paymentMethod}
          </p>
          {methods.map((m) => {
            const Icon = m.icon;
            const active = method === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={cn(
                  'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] border text-xs font-semibold transition-colors',
                  active
                    ? 'bg-[#3d0e31] border-[#3d0e31] text-white'
                    : 'bg-[var(--app-surface)] border-[var(--app-border)] text-[var(--app-text)]'
                )}
              >
                <Icon className="w-4 h-4 text-[#f06343]" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <p className="text-[11px] text-[var(--app-muted)] leading-snug">
          {copy.checkout.disclaimer}
        </p>

        <button
          type="button"
          disabled={processing}
          onClick={() => void handlePay()}
          className="app-coral-btn w-full py-3 rounded-full text-sm font-bold inline-flex items-center justify-center gap-2 disabled:opacity-70"
        >
          {processing && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>
            {processing
              ? copy.checkout.processing
              : `${copy.checkout.payPrefix} ${formatINR(totalAmount)} ${copy.checkout.demoSuffix}`}
          </span>
        </button>
      </div>
    </ModalDialog>
  );
}
