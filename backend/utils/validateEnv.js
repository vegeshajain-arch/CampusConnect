/**
 * Validates presence and basic format of runtime environment variables
 * without EVER logging or exposing their values.
 */
export const validateEnvironment = () => {
  const warnings = [];
  const errors = [];
  const isProd = process.env.NODE_ENV === 'production';

  const hasMongo =
    Boolean(process.env.MONGODB_URI?.trim()) &&
    !process.env.MONGODB_URI.includes('<username>') &&
    !process.env.MONGODB_URI.includes('<cluster>');

  if (!hasMongo) {
    const msg = 'MONGODB_URI is not configured.';
    if (isProd) errors.push(msg);
    else warnings.push(msg);
  }

  const jwtSecret = process.env.JWT_SECRET?.trim() || '';
  if (jwtSecret.length < 16 || jwtSecret === 'replace_with_a_strong_random_secret') {
    const msg = 'JWT_SECRET must be set to a strong random string (16+ characters).';
    if (isProd) errors.push(msg);
    else warnings.push(msg);
  }

  if (isProd && !process.env.CLIENT_URL?.trim()) {
    warnings.push('CLIENT_URL is not set; CORS will default to localhost.');
  }

  const hasAnyCloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME?.trim()) ||
    Boolean(process.env.CLOUDINARY_API_KEY?.trim()) ||
    Boolean(process.env.CLOUDINARY_API_SECRET?.trim());
  const hasAllCloudinary =
    Boolean(process.env.CLOUDINARY_CLOUD_NAME?.trim()) &&
    Boolean(process.env.CLOUDINARY_API_KEY?.trim()) &&
    Boolean(process.env.CLOUDINARY_API_SECRET?.trim());

  if (hasAnyCloudinary && !hasAllCloudinary) {
    warnings.push(
      'Cloudinary is only partially configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
    );
  }

  if (process.env.SYNC_ENABLED === 'true' && !process.env.BRABBLE_API_KEY?.trim()) {
    warnings.push('SYNC_ENABLED=true but BRABBLE_API_KEY is missing; scheduled sync will be skipped.');
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
  };
};
