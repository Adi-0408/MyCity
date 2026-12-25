import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { compressImageToBase64, isValidImageSrc } from '@/lib/imageUpload';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (base64OrUrl: string) => void;
  helperText?: string;
  className?: string;
  aspectClass?: string;
}

export function ImageUploadField({
  label,
  value,
  onChange,
  helperText,
  className,
  aspectClass = 'h-36',
}: ImageUploadFieldProps) {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  const resolvedHelper = helperText || copy.common.uploadHelper;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const dataUrl = await compressImageToBase64(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.ad.submitError);
    } finally {
      setLoading(false);
    }
  };

  const hasValid = isValidImageSrc(value);

  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--app-heading)]">{label}</span>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setError(null);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#c81e3a] dark:text-[#fda4af] hover:underline"
          >
            <Trash2 className="w-3.5 h-3.5" /> {copy.common.remove}
          </button>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFile}
        className="sr-only"
      />

      {hasValid ? (
        <div
          className={cn(
            'relative w-full rounded-[14px] overflow-hidden border border-[var(--app-border)] bg-[var(--app-soft)]',
            aspectClass
          )}
        >
          <img src={value} alt={label} className="w-full h-full object-cover" />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2e0a24]/85 text-white text-xs font-semibold backdrop-blur hover:bg-[#2e0a24]"
          >
            <Upload className="w-3.5 h-3.5" /> {copy.common.change}
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={loading}
          className={cn(
            'w-full rounded-[14px] border border-dashed border-[var(--app-border-strong)] bg-[var(--app-soft)] hover:bg-[var(--app-tint)] transition-colors flex flex-col items-center justify-center gap-2 text-[var(--app-muted)] px-4',
            aspectClass
          )}
        >
          {loading ? (
            <>
              <Loader2 className="w-6 h-6 animate-spin text-[#ee6244]" />
              <span className="text-xs font-semibold">{copy.common.compressingImage}</span>
            </>
          ) : (
            <>
              <span className="w-10 h-10 rounded-full bg-[var(--app-surface)] border border-[var(--app-border)] flex items-center justify-center text-[#5d1d4a] dark:text-[#f06343]">
                <ImagePlus className="w-5 h-5" />
              </span>
              <span className="text-xs font-semibold text-[var(--app-heading)]">
                {copy.common.tapToUpload}
              </span>
              <span className="text-[11px] text-[var(--app-muted)]">{resolvedHelper}</span>
            </>
          )}
        </button>
      )}

      {error && (
        <p className="text-[11px] font-medium text-[#c81e3a] dark:text-[#fda4af]">{error}</p>
      )}
    </div>
  );
}
