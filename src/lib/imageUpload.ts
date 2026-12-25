/**
 * Client-side image compression matching the ApnoCity APK ImageUploadService.
 * Compresses selected images under 250 KB and returns a `data:image/jpeg;base64,...` string
 * ready to persist in Firestore until Firebase Storage is upgraded.
 */
const MAX_BASE64_BYTES = 245 * 1024;
const MAX_INPUT_BYTES = 10 * 1024 * 1024;

function dataUrlByteLength(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  const base64 = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  return Math.ceil((base64.length * 3) / 4);
}

export async function compressImageToBase64(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('Image is too large (max 10 MB before compression).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
    el.src = rawDataUrl;
  });

  const widths = [960, 760, 600, 480, 360];
  const qualities = [0.78, 0.66, 0.54, 0.42];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas image compression is unavailable in this browser.');

  for (const maxW of widths) {
    const scale = img.width > maxW ? maxW / img.width : 1;
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const q of qualities) {
      const compressed = canvas.toDataURL('image/jpeg', q);
      if (dataUrlByteLength(compressed) <= MAX_BASE64_BYTES) {
        return compressed;
      }
    }
  }

  throw new Error('Could not compress image under 250 KB. Please pick a smaller image.');
}

export function isValidImageSrc(src: unknown): src is string {
  if (typeof src !== 'string') return false;
  const trimmed = src.trim();
  return (
    /^https?:\/\/.+/i.test(trimmed) ||
    /^data:image\/[a-zA-Z0-9.+-]+;base64,.+/.test(trimmed) ||
    trimmed.startsWith('/assets/')
  );
}
