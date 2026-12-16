export function getConfiguredAppUrl(): string {
  const direct = (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '')
    .trim()
    .replace(/\/$/, '');
  if (direct) return direct;

  const vercelHost = (
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_URL ||
    ''
  )
    .trim()
    .replace(/\/$/, '');
  if (vercelHost) {
    return /^https?:\/\//i.test(vercelHost) ? vercelHost : `https://${vercelHost}`;
  }

  return '';
}
