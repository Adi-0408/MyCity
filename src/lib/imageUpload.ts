import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from '@/lib/firebase';

/**
 * Client-side image compression & Firebase Storage upload service.
 * Compresses selected images under 250 KB (JPEG) and uploads to structured,
 * labeled paths in Firebase Storage (mycity-89136.firebasestorage.app).
 */
const MAX_COMPRESSED_BYTES = 245 * 1024;
const MAX_INPUT_BYTES = 10 * 1024 * 1024;

export type StorageImageFolder = 'profile' | 'kyc' | 'provider' | 'job_ad' | 'wedding';

export type StorageImageLabel =
  | 'profile_photo'
  | 'aadhaar_front'
  | 'aadhaar_back'
  | 'shop_photo'
  | 'work_photo'
  | 'vehicle_photo'
  | 'business_ad_banner'
  | 'wedding_photo'
  | 'service_attachment';

export interface StorageUploadOptions {
  folder?: StorageImageFolder;
  label?: StorageImageLabel;
  uid?: string;
  categoryId?: string;
  entityId?: string;
}

function sanitizeSegment(raw: string | undefined, fallback: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || fallback;
}

export function buildStoragePath({
  folder = 'provider',
  label = 'service_attachment',
  uid,
  categoryId,
}: StorageUploadOptions): string {
  const resolvedUid = uid || auth.currentUser?.uid || 'anonymous';
  const ts = Date.now();
  const safeCat = sanitizeSegment(categoryId, 'general');
  const safeLabel = sanitizeSegment(label, 'image');

  switch (folder) {
    case 'profile':
      return `users/${resolvedUid}/profile/avatar_${ts}.jpg`;
    case 'kyc':
      return `users/${resolvedUid}/kyc/${safeLabel}_${ts}.jpg`;
    case 'job_ad':
      return `jobAds/${resolvedUid}/ad_${ts}.jpg`;
    case 'wedding':
      return `weddingEvents/${resolvedUid}/${safeCat}/${safeLabel}_${ts}.jpg`;
    case 'provider':
    default:
      return `providers/${resolvedUid}/${safeCat}/${safeLabel}_${ts}.jpg`;
  }
}

function dataUrlToBlob(dataUrl: string): Blob {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header?.match(/data:([^;]+)/);
  const mime = mimeMatch?.[1] || 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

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
      if (dataUrlByteLength(compressed) <= MAX_COMPRESSED_BYTES) {
        return compressed;
      }
    }
  }

  throw new Error('Could not compress image under 250 KB. Please pick a smaller image.');
}

export async function compressImageToBlob(file: File): Promise<Blob> {
  const dataUrl = await compressImageToBase64(file);
  return dataUrlToBlob(dataUrl);
}

/**
 * Compresses (if File) and uploads an image to Firebase Storage under a structured path
 * with customMetadata labels. Returns the HTTPS download URL.
 */
export async function uploadImageToStorage(
  source: File | Blob | string,
  options: StorageUploadOptions = {}
): Promise<string> {
  const uid = options.uid || auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Please sign in before uploading images.');
  }

  let blob: Blob;
  if (source instanceof File) {
    blob = await compressImageToBlob(source);
  } else if (source instanceof Blob) {
    blob = source;
  } else if (typeof source === 'string' && source.startsWith('data:image/')) {
    blob = dataUrlToBlob(source);
  } else {
    throw new Error('Unsupported image source for Firebase Storage upload.');
  }

  const storagePath = buildStoragePath({ ...options, uid });
  const storageRef = ref(storage, storagePath);

  const customMetadata: Record<string, string> = {
    label: options.label || 'service_attachment',
    folder: options.folder || 'provider',
    uploadedBy: uid,
  };
  if (options.categoryId) customMetadata.categoryId = options.categoryId;
  if (options.entityId) customMetadata.entityId = options.entityId;

  await uploadBytes(storageRef, blob, {
    contentType: 'image/jpeg',
    customMetadata,
  });

  return getDownloadURL(storageRef);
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
