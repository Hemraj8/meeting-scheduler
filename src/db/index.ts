import { attachDatabasePool } from '@vercel/functions';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is missing. Copy .env.example to .env first.');
}

// In development Next reloads this file on every change. Keeping the pool on
// globalThis stops each reload from opening more connections.
const globalForDb = globalThis as unknown as { pool?: Pool };
const pool = globalForDb.pool ?? createPool();
if (process.env.NODE_ENV !== 'production') globalForDb.pool = pool;

export const db = drizzle(pool, { schema });

function createPool(): Pool {
  const newPool = new Pool({ connectionString: process.env.DATABASE_URL });
  // A hosted database closes connections nobody uses. Without a listener, Node treats
  // that as a crash. The pool replaces the connection by itself, so a note is enough.
  newPool.on('error', (error) => console.warn('Lost an idle connection:', error.message));
  // Vercel pauses the app between visits. This closes idle connections before it does,
  // so the next visitor doesn't get a dead one. Does nothing on other hosts.
  attachDatabasePool(newPool);
  return newPool;
}
