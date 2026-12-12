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

const MULTIPART_LIMITS = {
  fileSize: 5 * 1024 * 1024,
  files: 1,
  fields: 30,
  fieldSize: 64 * 1024,
  parts: 32
};

export function detectImageMimeFromBuffer(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 3) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WEBP: RIFF....WEBP
  if (
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    return 'image/webp';
  }

  // AVIF: ISO BMFF ftyp box with major or compatible brand avif / avis
  if (buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp') {
    const boxSize = Math.min(buffer.readUInt32BE(0), buffer.length);
    const majorBrand = buffer.toString('ascii', 8, 12);
    if (majorBrand === 'avif' || majorBrand === 'avis') {
      return 'image/avif';
    }
    for (let offset = 16; offset + 4 <= boxSize; offset += 4) {
      const brand = buffer.toString('ascii', offset, offset + 4);
      if (brand === 'avif' || brand === 'avis') {
        return 'image/avif';
      }
    }
  }

  return null;
}

export function assertValidImageFile(file) {
  if (!file) return;
  if (!ALLOWED_MIME.has(file.mimetype)) {
    throw new ApiError(400, 'Only JPEG, PNG, WEBP, and AVIF images are allowed', ERROR_CODES.VALIDATION_ERROR);
  }
  const detectedMime = detectImageMimeFromBuffer(file.buffer);
  if (!detectedMime || detectedMime !== file.mimetype) {
    throw new ApiError(
      400,
      'Uploaded file content does not match a supported image format',
      ERROR_CODES.VALIDATION_ERROR
    );
  }
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: MULTIPART_LIMITS,
  fileFilter(_req, file, cb) {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(
        new ApiError(400, 'Only JPEG, PNG, WEBP, and AVIF images are allowed', ERROR_CODES.VALIDATION_ERROR)
      );
    }
    return cb(null, true);
  }
});

const rawSingleBanner = upload.single('banner');

export function uploadSingleBanner(req, res, next) {
  rawSingleBanner(req, res, (err) => {
    if (err) {
      if (err instanceof ApiError || err instanceof multer.MulterError || err.name === 'MulterError') {
        return next(err);
      }
      return next(
        new ApiError(400, 'Malformed multipart upload request', ERROR_CODES.VALIDATION_ERROR)
      );
    }
    try {
      assertValidImageFile(req.file);
      return next();
    } catch (validationErr) {
      return next(validationErr);
    }
  });
}

export async function persistBannerFile(file) {
  if (!file) return null;
  assertValidImageFile(file);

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
