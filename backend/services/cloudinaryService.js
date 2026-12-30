import { v2 as cloudinary } from 'cloudinary';
import crypto from 'node:crypto';

const DEFAULT_FOLDER = 'campusconnect/events';

const getCloudinaryConfig = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();
  const folder = process.env.CLOUDINARY_UPLOAD_FOLDER?.trim() || DEFAULT_FOLDER;

  return { cloudName, apiKey, apiSecret, folder };
};

export const isCloudinaryConfigured = () => {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  return Boolean(cloudName && apiKey && apiSecret);
};

const configureCloudinarySdk = () => {
  const { cloudName, apiKey, apiSecret, folder } = getCloudinaryConfig();
  if (!cloudName || !apiKey || !apiSecret) {
    const err = new Error(
      'Image upload storage is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.'
    );
    err.statusCode = 503;
    throw err;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return { cloudName, apiKey, apiSecret, folder };
};

export const signCloudinaryParams = (params, apiSecret) => {
  const sorted = Object.keys(params)
    .filter((key) => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
};

/**
 * Uploads an image Buffer directly to Cloudinary using the official Cloudinary Node SDK
 * via memory streaming. Never writes to the local filesystem (Render-compatible).
 */
export const uploadEventImage = async (
  buffer,
  { mimetype, originalname = 'event-image' } = {},
  { uploaderImpl } = {}
) => {
  const { folder } = configureCloudinarySdk();

  const uploader = uploaderImpl || cloudinary.uploader;

  const payload = await new Promise((resolve, reject) => {
    const stream = uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        use_filename: false,
        unique_filename: true,
        overwrite: false,
        ...(mimetype === 'image/webp' ? {} : { quality: 'auto', fetch_format: 'auto' }),
      },
      (error, result) => {
        if (error) {
          const err = new Error(error.message || 'Cloudinary image upload failed.');
          err.statusCode = 502;
          return reject(err);
        }
        return resolve(result);
      }
    );

    stream.end(buffer);
  });

  if (!payload?.secure_url) {
    const err = new Error('Cloudinary did not return a secure image URL.');
    err.statusCode = 502;
    throw err;
  }

  return {
    image: payload.secure_url,
    imagePublicId: payload.public_id || '',
    imageMeta: {
      format: payload.format || '',
      width: typeof payload.width === 'number' ? payload.width : null,
      height: typeof payload.height === 'number' ? payload.height : null,
      bytes: typeof payload.bytes === 'number' ? payload.bytes : buffer.length,
      originalName: String(originalname).slice(0, 160),
    },
  };
};

/**
 * Best-effort deletion of a Cloudinary asset by public_id.
 * Never throws so event deletion/replacement stays resilient.
 */
export const deleteEventImage = async (publicId, { uploaderImpl } = {}) => {
  if (!publicId || !isCloudinaryConfigured()) {
    return { deleted: false, skipped: true };
  }

  try {
    configureCloudinarySdk();
    const uploader = uploaderImpl || cloudinary.uploader;
    const result = await uploader.destroy(publicId, { resource_type: 'image' });
    return { deleted: result?.result === 'ok', result: result?.result };
  } catch {
    return { deleted: false, skipped: false };
  }
};
