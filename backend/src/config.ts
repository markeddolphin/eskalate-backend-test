const nodeEnv = process.env.NODE_ENV ?? 'development';
const jwtSecret = process.env.JWT_SECRET ?? (nodeEnv === 'production' ? undefined : 'dev-secret-not-for-production');

if (nodeEnv === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production');
}

export const config = {
  port: parseInt(process.env.PORT ?? '3000', 10),
  jwtSecret: jwtSecret!,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  nodeEnv,
};
