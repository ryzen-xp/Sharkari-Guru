import { getMigrations } from 'better-auth/db/migration';
import { createDatabase } from './database.ts';
import { createAuth } from '../auth.ts';

const url = process.env.DATABASE_MIGRATION_URL ?? process.env.DATABASE_URL;
const secret = process.env.AUTH_SECRET;
if (!url || !secret || secret.length < 32) throw new Error('Database URL and AUTH_SECRET (32+ characters) are required');
const pool=createDatabase(url);
try {
  const auth=createAuth(pool,{origin:process.env.SITE_URL??'http://localhost:3000',secret,googleId:process.env.GOOGLE_CLIENT_ID??'',googleSecret:process.env.GOOGLE_CLIENT_SECRET??''});
  const migrations=await getMigrations(auth.options);
  await migrations.runMigrations();
} finally { await pool.end(); }
