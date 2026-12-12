import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ERROR_CODES } from '../constants/errorCodes.js';
import { ApiError } from '../utils/ApiError.js';
import { isCloudinaryConfigured, uploadImageBuffer } from '../config/cloudinary.js';
import { generateOpaqueToken } from '../utils/crypto.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsDir = path.resolve(__dirname, '../../uploads');

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(
        new ApiError(400, 'Only JPEG, PNG, WEBP, and AVIF images are allowed', ERROR_CODES.VALIDATION_ERROR)
      );
    }
    return cb(null, true);
  }
});

export const uploadSingleBanner = upload.single('banner');

export async function persistBannerFile(file) {
  if (!file) return null;

  if (isCloudinaryConfigured()) {
    const uploaded = await uploadImageBuffer(file.buffer);
    if (uploaded) return uploaded;
  }

  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }

  const extMap = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/avif': '.avif'
  };
  const filename = `banner-${Date.now()}-${generateOpaqueToken(6)}${extMap[file.mimetype] || '.jpg'}`;
  await fs.promises.writeFile(path.join(uploadsDir, filename), file.buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: filename
  };
}
