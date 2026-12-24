import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { Storage } from '@google-cloud/storage';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseConfigFile {
  projectId: string;
  storageBucket?: string;
}

function readFirebaseConfig(): FirebaseConfigFile {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  return JSON.parse(raw) as FirebaseConfigFile;
}

const firebaseConfig = readFirebaseConfig();

// Verify-only Admin SDK initialization (requires NO IAM role; never used for DB/Auth writes)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const gcsStorage = new Storage();

const ALLOWED_FOLDERS = new Set(['reports', 'cleanups', 'profiles']);
const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function hasValidImageMagicBytes(buffer: Buffer, mime: string): boolean {
  if (buffer.length < 12) return false;
  if (mime === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mime === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('INVALID_FILE_TYPE'));
    }
  },
});

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  // Lightweight status endpoint (never exposes secrets or bucket identifiers)
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      gcsConfigured: Boolean(process.env.GCS_BUCKET_NAME?.trim()),
      firebaseStorageConfigured: Boolean(firebaseConfig.storageBucket),
    });
  });

  // Authenticated Google Cloud Storage image upload
  app.post('/api/upload-image', (req, res, next) => {
    upload.single('image')(req, res, (err) => {
      if (err) {
        if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
          res.status(413).json({
            error: 'FILE_TOO_LARGE',
            message: 'Image must be 5 MB or smaller.',
          });
          return;
        }
        res.status(400).json({
          error: 'INVALID_FILE_TYPE',
          message: 'Only JPG, PNG, and WebP images are allowed.',
        });
        return;
      }
      next();
    });
  }, async (req, res) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Sign in first before uploading an image.',
      });
      return;
    }

    const idToken = authHeader.slice('Bearer '.length).trim();
    let uid: string;
    try {
      const decoded = await adminAuth.verifyIdToken(idToken);
      uid = decoded.uid;
    } catch {
      res.status(401).json({
        error: 'INVALID_TOKEN',
        message: 'Your sign-in session expired. Please sign in again.',
      });
      return;
    }

    const bucketName = process.env.GCS_BUCKET_NAME?.trim();
    if (!bucketName) {
      res.status(503).json({
        error: 'GCS_BUCKET_NOT_CONFIGURED',
        message:
          'Google Cloud Storage bucket is not configured yet. Add GCS_BUCKET_NAME in Secrets or enable Firebase Storage.',
      });
      return;
    }

    const file = req.file;
    if (!file) {
      res.status(400).json({
        error: 'MISSING_FILE',
        message: 'Please attach an image file.',
      });
      return;
    }

    const ext = ALLOWED_MIME_EXT[file.mimetype];
    if (!ext || !hasValidImageMagicBytes(file.buffer, file.mimetype)) {
      res.status(400).json({
        error: 'INVALID_IMAGE_CONTENT',
        message: 'The uploaded file is not a valid JPG, PNG, or WebP image.',
      });
      return;
    }

    const rawFolder = typeof req.body?.folder === 'string' ? req.body.folder.trim() : 'reports';
    const folder = ALLOWED_FOLDERS.has(rawFolder) ? rawFolder : 'reports';
    const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '');
    const objectName = `${folder}/${safeUid}/${crypto.randomUUID()}.${ext}`;

    try {
      const bucket = gcsStorage.bucket(bucketName);
      const blob = bucket.file(objectName);
      await blob.save(file.buffer, {
        contentType: file.mimetype,
        resumable: false,
        metadata: {
          cacheControl: 'public, max-age=31536000',
        },
      });

      const publicUrl = `https://storage.googleapis.com/${bucketName}/${objectName}`;
      res.status(201).json({ url: publicUrl, provider: 'gcs' });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Upload failed';
      console.error('GCS upload failed:', message);
      res.status(502).json({
        error: 'GCS_UPLOAD_FAILED',
        message:
          'Could not upload to Google Cloud Storage. Verify GCS_BUCKET_NAME permissions or enable Firebase Storage.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Saaf Karachi server running on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
