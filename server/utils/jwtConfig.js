const DEV_FALLBACK_JWT_SECRET = 'studysync_dev_jwt_secret_local_only';

/**
 * Resolves the JWT signing/verification secret.
 * In production, JWT_SECRET must be provided explicitly via environment variables.
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET && process.env.JWT_SECRET.trim();
  if (secret) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET environment variable is required when NODE_ENV is production.');
  }

  return DEV_FALLBACK_JWT_SECRET;
}

module.exports = { getJwtSecret };
