import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Star } from 'lucide-react';
import { ModalDialog } from './ModalDialog';
import { fetchProviderReviews, submitProviderReview } from '@/data/repositories/providerRepo';
import { formatShortDate } from '@/lib/dateUtils';
import { getProviderDisplayName } from '@/lib/searchFilterUtils';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import type { ProviderRecord, ProviderReview } from '@/types/models';
import { cn } from './cn';

interface ReviewsDrawerProps {
  provider: ProviderRecord | null;
  onClose: () => void;
  onRatingUpdated?: (providerId: string, rating: number, reviewCount: number) => void;
}

export function ReviewsDrawer({ provider, onClose, onRatingUpdated }: ReviewsDrawerProps) {
  const lang = useAppStore((s) => s.lang);
  const authUser = useAppStore((s) => s.authUser);
  const userProfile = useAppStore((s) => s.userProfile);
  const pushToast = useAppStore((s) => s.pushToast);
  const copy = getAppCopy(lang);

  const [reviews, setReviews] = useState<ProviderReview[]>([]);
  const [loading, setLoading] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!provider) return;
    let active = true;
    setLoading(true);
    fetchProviderReviews(provider.id)
      .then((list) => {
        if (active) setReviews(list);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [provider?.id]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!provider) return;
    if (!authUser) {
      pushToast(copy.providers.signInToReview, 'info');
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitProviderReview({
        providerId: provider.id,
        userId: authUser.uid,
        userName: userProfile?.name || authUser.displayName || authUser.email || 'ApnoCity User',
        rating,
        comment,
        currentRating: Number(provider.rating || 0),
        currentReviewCount: Number(provider.reviewCount || 0),
      });
      setReviews((prev) => [res.review, ...prev]);
      setComment('');
      onRatingUpdated?.(provider.id, res.nextRating, res.nextCount);
      pushToast(copy.providers.reviewThanks, 'success');
    } catch {
      pushToast(copy.providers.reviewError, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalDialog
      open={Boolean(provider)}
      onClose={onClose}
      variant="drawer"
      title={copy.providers.reviews}
      subtitle={provider ? getProviderDisplayName(provider) : undefined}
    >
      <div className="space-y-5">
        <form onSubmit={handleSubmit} className="app-card p-4 space-y-3 bg-[var(--app-soft)]">
          <h3 className="font-heading font-bold text-sm text-[var(--app-heading)]">
            {copy.providers.writeReview}
          </h3>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`${copy.providers.rateStarAria} ${star}`}
                className="p-1"
              >
                <Star
                  className={cn(
                    'w-6 h-6 transition-colors',
                    star <= rating ? 'fill-[#FFB800] text-[#FFB800]' : 'text-[var(--app-muted)]'
                  )}
                />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder={copy.providers.commentPlaceholder}
            className="app-input w-full p-3 text-sm"
          />
          <button
            type="submit"
            disabled={submitting}
            className="app-coral-btn w-full py-2.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{copy.providers.submitReview}</span>
          </button>
        </form>

        <div className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-xs text-[var(--app-muted)] gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#ee6244]" /> {copy.providers.loadingReviews}
            </div>
          ) : reviews.length === 0 ? (
            <p className="text-center text-xs text-[var(--app-muted)] py-8">
              {copy.providers.noReviews}
            </p>
          ) : (
            reviews.map((rev) => (
              <div key={rev.id} className="app-card p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-heading font-bold text-xs text-[var(--app-heading)]">
                    {rev.userName}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#b4471a] dark:text-[#ffc400]">
                    <Star className="w-3.5 h-3.5 fill-[#FFB800] text-[#FFB800]" />
                    {rev.rating}
                  </span>
                </div>
                {rev.comment && (
                  <p className="text-xs text-[var(--app-text)] leading-relaxed">{rev.comment}</p>
                )}
                {rev.createdAt && (
                  <p className="text-[10px] text-[var(--app-muted)]">
                    {formatShortDate(rev.createdAt, lang)}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </ModalDialog>
  );
}
