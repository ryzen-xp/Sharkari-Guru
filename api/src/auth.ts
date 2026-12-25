import { betterAuth } from 'better-auth';
import { twoFactor } from 'better-auth/plugins';
import type pg from 'pg';

export function createAuth(pool: pg.Pool, config: { origin: string; secret: string; googleId: string; googleSecret: string }) {
  return betterAuth({
    database: pool,
    baseURL: config.origin,
    secret: config.secret,
    trustedOrigins: [config.origin],
    emailAndPassword: { enabled: false },
    socialProviders: config.googleId && config.googleSecret ? { google: { clientId: config.googleId, clientSecret: config.googleSecret } } : {},
    account: { accountLinking: { enabled: false } },
    session: { expiresIn: 60 * 60 * 24 * 7, cookieCache: { enabled: false } },
    plugins: [twoFactor({ issuer: 'Sharkari Guru', allowPasswordless: true })],
  });
}
export type Auth = ReturnType<typeof createAuth>;
