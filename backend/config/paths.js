import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** Root directory where multer stores audio files */
export const UPLOAD_ROOT = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));

/** Ensure upload root exists at startup */
export function ensureUploadDir() {
  if (!fs.existsSync(UPLOAD_ROOT)) {
    fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }
}

/** Absolute path for a user's stored file (by safe basename only) */
export function resolveStoredPath(userId, storedFilename) {
  const base = path.basename(storedFilename);
  return path.join(UPLOAD_ROOT, String(userId), base);
}
