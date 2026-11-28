import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { HttpError } from './errorHandler.js';

export const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads');
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const allowedTypes: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

// Saves one file from the multipart field "image" into server/uploads/ with a random name.
export const uploadImage = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => {
      cb(null, `${Date.now()}-${crypto.randomUUID()}${allowedTypes[file.mimetype] ?? ''}`);
    },
  }),
  limits: { fileSize: MAX_IMAGE_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (allowedTypes[file.mimetype]) cb(null, true);
    else cb(new HttpError(400, 'Only JPG, PNG, WEBP or GIF images are allowed'));
  },
}).single('image');

// Removes a file previously saved by uploadImage. Ignores URLs that are not ours.
export async function deleteUploadedImage(imageUrl: string | null): Promise<void> {
  if (!imageUrl?.startsWith('/uploads/')) return;
  await fs.promises.unlink(path.join(UPLOAD_DIR, path.basename(imageUrl))).catch(() => undefined);
}
