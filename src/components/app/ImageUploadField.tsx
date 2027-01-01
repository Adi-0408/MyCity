import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from 'react';
import {
  ImagePlus,
  Loader2,
  Move,
  RotateCcw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  compressImageToBase64,
  isValidImageSrc,
  uploadImageToStorage,
  type StorageImageFolder,
  type StorageImageLabel,
} from '@/lib/imageUpload';
import { useAppStore } from '@/store/useAppStore';
import { getAppCopy } from '@/i18n/appTranslations';
import { cn } from './cn';

interface ImageUploadFieldProps {
  label: string;
  value: string;
  onChange: (base64OrUrl: string) => void;
  helperText?: string;
  required?: boolean;
  className?: string;
  aspectClass?: string;
  uploadFolder?: StorageImageFolder;
  uploadLabel?: StorageImageLabel;
  categoryId?: string;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.1;

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function ImageUploadField({
  label,
  value,
  onChange,
  helperText,
  required = false,
  className,
  aspectClass = 'h-36',
  uploadFolder = 'provider',
  uploadLabel = 'service_attachment',
  categoryId,
}: ImageUploadFieldProps) {
  const lang = useAppStore((s) => s.lang);
  const copy = getAppCopy(lang);
  const resolvedHelper = helperText || copy.common.uploadHelper;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const exportingRef = useRef(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceSrc, setSourceSrc] = useState<string>(value || '');
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [adjusting, setAdjusting] = useState(false);

  // Sync external value changes (e.g., profile hydration or Remove button)
  useEffect(() => {
    if (!value) {
      setSourceSrc('');
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setAdjusting(false);
      return;
    }
    if (!exportingRef.current && value !== sourceSrc) {
      setSourceSrc(value);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setAdjusting(false);
    }
    exportingRef.current = false;
  }, [value, sourceSrc]);

  const exportAdjustedImage = useCallback(
    (src: string, targetZoom: number, targetOffset: { x: number; y: number }) => {
      if (!src) return;
      const frame = frameRef.current;
      if (!frame) return;
      const fw = Math.max(1, frame.clientWidth);
      const fh = Math.max(1, frame.clientHeight);

      // Export at crisp aspect-matched dimensions capped at 900px wide
      const outW = Math.min(900, Math.round(fw * 2));
      const outH = Math.max(1, Math.round((outW / fw) * fh));

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = outW;
          canvas.height = outH;
          const ctx = canvas.getContext('2d');
          if (!ctx) return;

          // Clean white background for zoomed-out / transparent images
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);

          const scaleX = outW / fw;
          const scaleY = outH / fh;

          // Base object-contain fit matching the preview image
          const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
          const frameRatio = outW / Math.max(1, outH);
          let drawW = outW;
          let drawH = outH;
          if (imgRatio > frameRatio) {
            drawH = outW / imgRatio;
          } else {
            drawW = outH * imgRatio;
          }

          drawW *= targetZoom;
          drawH *= targetZoom;

          const cx = outW / 2 + targetOffset.x * scaleX;
          const cy = outH / 2 + targetOffset.y * scaleY;
          ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);

          const qualitySteps = [0.82, 0.72, 0.62, 0.5];
          let dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          for (const q of qualitySteps) {
            dataUrl = canvas.toDataURL('image/jpeg', q);
            if (dataUrl.length <= 320_000) break;
          }
          uploadImageToStorage(dataUrl, {
            folder: uploadFolder,
            label: uploadLabel,
            categoryId,
          })
            .then((url) => {
              exportingRef.current = true;
              onChange(url);
            })
            .catch(() => {
              exportingRef.current = true;
              onChange(dataUrl);
            });
        } catch {
          // If cross-origin canvas export is blocked for an external URL, leave original untouched
        }
      };
      img.src = src;
    },
    [onChange, uploadFolder, uploadLabel, categoryId]
  );

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setLoading(true);
    try {
      const dataUrl = await compressImageToBase64(file);
      setSourceSrc(dataUrl);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setAdjusting(false);
      const url = await uploadImageToStorage(dataUrl, {
        folder: uploadFolder,
        label: uploadLabel,
        categoryId,
      });
      setSourceSrc(url);
      onChange(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : copy.ad.submitError);
    } finally {
      setLoading(false);
    }
  };

  const applyZoom = (nextZoom: number) => {
    const clamped = clamp(Math.round(nextZoom * 100) / 100, MIN_ZOOM, MAX_ZOOM);
    setZoom(clamped);
    setAdjusting(true);
    exportAdjustedImage(sourceSrc, clamped, offset);
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setAdjusting(false);
    if (sourceSrc) {
      exportingRef.current = true;
      onChange(sourceSrc);
    }
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!sourceSrc) return;
    // Ignore drags started on overlay buttons
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setDragging(true);
    setAdjusting(true);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    setOffset({
      x: drag.originX + (e.clientX - drag.startX),
      y: drag.originY + (e.clientY - drag.startY),
    });
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    exportAdjustedImage(sourceSrc, zoom, offset);
  };

  const displaySrc = sourceSrc || value;
  const hasValid = isValidImageSrc(displaySrc);

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-[var(--app-heading)]">
          {label} {required && <span className="text-[#ee6244]">*</span>}
        </span>
        {displaySrc && (
          <button
            type="button"
            onClick={() => {
              setSourceSrc('');
              setZoom(1);
              setOffset({ x: 0, y: 0 });
              setAdjusting(false);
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
        <div className="space-y-2">
          <div
            ref={frameRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={cn(
              'relative w-full rounded-[14px] overflow-hidden border border-[var(--app-border)] bg-white dark:bg-[#1a1020] select-none touch-none flex items-center justify-center',
              dragging ? 'cursor-grabbing' : 'cursor-grab',
              aspectClass
            )}
          >
            <img
              src={displaySrc}
              alt={label}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none transition-transform duration-75"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
              }}
            />

            <span className="pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#2e0a24]/70 text-white text-[10px] font-semibold backdrop-blur-sm">
              <Move className="w-3 h-3" /> Drag to adjust
            </span>

            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={loading}
              className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#2e0a24]/85 text-white text-xs font-semibold backdrop-blur hover:bg-[#2e0a24]"
            >
              <Upload className="w-3.5 h-3.5" /> {copy.common.change}
            </button>
          </div>

          {/* Zoom In / Out & Reset Controls */}
          <div className="flex items-center gap-2 px-3 py-2 rounded-[12px] bg-[var(--app-soft)] border border-[var(--app-border)]">
            <button
              type="button"
              onClick={() => applyZoom(zoom - ZOOM_STEP)}
              disabled={zoom <= MIN_ZOOM}
              aria-label="Zoom out"
              title="Zoom out"
              className="w-7 h-7 rounded-full border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-heading)] hover:bg-[var(--app-tint)] flex items-center justify-center shrink-0 disabled:opacity-40"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>

            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.05}
              value={zoom}
              aria-label="Image zoom level"
              onChange={(e) => {
                const next = Number(e.target.value);
                setZoom(next);
                setAdjusting(true);
              }}
              onMouseUp={() => exportAdjustedImage(sourceSrc, zoom, offset)}
              onTouchEnd={() => exportAdjustedImage(sourceSrc, zoom, offset)}
              onKeyUp={() => exportAdjustedImage(sourceSrc, zoom, offset)}
              className="flex-1 min-w-0 h-1.5 accent-[#ee6244] cursor-pointer"
            />

            <button
              type="button"
              onClick={() => applyZoom(zoom + ZOOM_STEP)}
              disabled={zoom >= MAX_ZOOM}
              aria-label="Zoom in"
              title="Zoom in"
              className="w-7 h-7 rounded-full border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-heading)] hover:bg-[var(--app-tint)] flex items-center justify-center shrink-0 disabled:opacity-40"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>

            <span className="text-[11px] font-bold text-[var(--app-heading)] tabular-nums w-10 text-right shrink-0">
              {Math.round(zoom * 100)}%
            </span>

            {(adjusting || zoom !== 1 || offset.x !== 0 || offset.y !== 0) && (
              <button
                type="button"
                onClick={handleReset}
                aria-label="Reset image framing"
                title="Reset"
                className="w-7 h-7 rounded-full border border-[var(--app-border-strong)] bg-[var(--app-surface)] text-[var(--app-heading)] hover:bg-[var(--app-tint)] flex items-center justify-center shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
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
