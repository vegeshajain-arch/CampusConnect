import multer from 'multer';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Inspects actual file magic bytes so spoofed MIME types / extensions are rejected.
 * Returns the detected MIME type or null if the signature is not an allowed image.
 */
export const detectImageSignature = (buffer) => {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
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

  // WebP: 'RIFF' (0..3) and 'WEBP' (8..11)
  const riff = buffer.subarray(0, 4).toString('ascii');
  const webp = buffer.subarray(8, 12).toString('ascii');
  if (riff === 'RIFF' && webp === 'WEBP') {
    return 'image/webp';
  }

  return null;
};

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    const err = new Error('Only JPG, PNG, and WebP images are allowed.');
    err.statusCode = 400;
    cb(err, false);
  }
};

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
    files: 1,
  },
});

export const handleEventImageUpload = (req, res, next) => {
  uploader.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        res.status(400);
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new Error('Image size must be 5 MB or smaller.'));
        }
        return next(new Error(err.message));
      }
      res.status(err.statusCode || 400);
      return next(err);
    }

    if (req.file?.buffer) {
      const detectedMime = detectImageSignature(req.file.buffer);
      if (!detectedMime) {
        res.status(400);
        return next(
          new Error('Invalid image file signature. Only authentic JPG, PNG, and WebP images are allowed.')
        );
      }
      req.file.detectedMime = detectedMime;
    }

    return next();
  });
};
