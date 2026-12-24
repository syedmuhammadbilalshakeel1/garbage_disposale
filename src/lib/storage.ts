import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, storage } from './firebase';

export type UploadFolder = 'reports' | 'cleanups' | 'profiles';

export interface CloudUploadResult {
  url: string;
  provider: 'gcs' | 'firebase-storage';
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

function extForMime(mime: string): string {
  if (mime === 'image/png') return 'png';
  if (mime === 'image/webp') return 'webp';
  return 'jpg';
}

/**
 * Uploads an image to Google Cloud Storage via /api/upload-image first.
 * If GCS_BUCKET_NAME is not yet configured on the server (HTTP 503),
 * falls back to Firebase Storage (which is backed by Google Cloud Storage).
 * Never stores base64 data URLs inside Firestore documents.
 */
export async function uploadImageToCloud(
  file: File,
  folder: UploadFolder
): Promise<CloudUploadResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Please upload a JPG, PNG, or WebP image.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in with Google first to upload images to Google Cloud.');
  }

  const idToken = await user.getIdToken();
  const formData = new FormData();
  formData.append('image', file);
  formData.append('folder', folder);

  const response = await fetch('/api/upload-image', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
    body: formData,
  });

  if (response.ok) {
    const data = (await response.json()) as { url: string };
    return { url: data.url, provider: 'gcs' };
  }

  const body = (await response.json().catch(() => null)) as
    | { error?: string; message?: string }
    | null;

  // When server GCS_BUCKET_NAME isn't set yet, attempt Firebase Storage bucket
  if (response.status === 503 && body?.error === 'GCS_BUCKET_NOT_CONFIGURED') {
    const safeName = `${crypto.randomUUID()}.${extForMime(file.type)}`;
    const storageRef = ref(storage, `${folder}/${user.uid}/${safeName}`);
    try {
      await uploadBytes(storageRef, file, {
        contentType: file.type,
        cacheControl: 'public, max-age=31536000',
      });
      const url = await getDownloadURL(storageRef);
      return { url, provider: 'firebase-storage' };
    } catch {
      throw new Error(
        'Cloud image storage is not enabled yet. Set GCS_BUCKET_NAME in Secrets or enable Firebase Storage in the Firebase Console.'
      );
    }
  }

  throw new Error(body?.message || 'Could not upload image to Google Cloud.');
}
