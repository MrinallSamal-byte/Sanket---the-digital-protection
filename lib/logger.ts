import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'data');
const LOG_FILE = path.join(DATA_DIR, 'interactions.jsonl');

if (!process.env.HASH_SALT) {
  console.warn(
    '[sanket] HASH_SALT is not set - identifier hashes are using a public default salt and are guessable. Set HASH_SALT in .env.local.'
  );
}

function hash(value: string): string {
  const salt = process.env.HASH_SALT || 'sanket-default-salt-change-me';
  return crypto.createHash('sha256').update(salt + value).digest('hex').slice(0, 16);
}

export interface InteractionLogEntry {
  channel: string;
  verdict: string;
  category: string | null;
  usedFallback: boolean;
  provider?: string;
  identifier?: string;
}

/**
 * Deliberately anonymized: the raw message text and raw phone number are
 * NEVER written to disk. Only a salted hash of the identifier (for rough
 * unique-user counts) plus verdict/category/channel are persisted. This is
 * a starting point for DPDP Act-conscious logging, not a full compliance
 * solution - see README > Privacy.
 *
 * NOTE ON DEPLOYMENT: this file-based store works for local dev and for
 * any host with a persistent disk (a VPS, Render, Railway, a Docker
 * container). It will NOT persist on serverless platforms with ephemeral
 * filesystems (e.g. Vercel) - swap in Postgres/Supabase/Vercel KV there.
 * See README > Known limitations.
 */
export function logInteraction(entry: InteractionLogEntry): void {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    const record = {
      ts: new Date().toISOString(),
      channel: entry.channel,
      verdict: entry.verdict,
      category: entry.category,
      fallback: entry.usedFallback,
      provider: entry.provider ?? null,
      user_hash: entry.identifier ? hash(entry.identifier) : null,
    };
    fs.appendFileSync(LOG_FILE, JSON.stringify(record) + '\n');
  } catch (err) {
    console.error('[sanket] failed to log interaction:', err);
  }
}

export interface Stats {
  total: number;
  byVerdict: Record<string, number>;
  byCategory: Record<string, number>;
  byChannel: Record<string, number>;
  byProvider: Record<string, number>;
  fallbackRate: number;
}

export function getStats(): Stats {
  const empty: Stats = { total: 0, byVerdict: {}, byCategory: {}, byChannel: {}, byProvider: {}, fallbackRate: 0 };
  try {
    if (!fs.existsSync(LOG_FILE)) return empty;
    const lines = fs.readFileSync(LOG_FILE, 'utf-8').trim().split('\n').filter(Boolean);

    let fallbackCount = 0;
    const stats = lines.reduce<Stats>(
      (acc, line) => {
        try {
          const r = JSON.parse(line);
          acc.total += 1;
          acc.byVerdict[r.verdict] = (acc.byVerdict[r.verdict] || 0) + 1;
          if (r.category) acc.byCategory[r.category] = (acc.byCategory[r.category] || 0) + 1;
          acc.byChannel[r.channel] = (acc.byChannel[r.channel] || 0) + 1;
          if (r.provider) acc.byProvider[r.provider] = (acc.byProvider[r.provider] || 0) + 1;
          if (r.fallback) fallbackCount += 1;
        } catch {
          // skip a malformed line rather than failing the whole read
        }
        return acc;
      },
      { total: 0, byVerdict: {}, byCategory: {}, byChannel: {}, byProvider: {}, fallbackRate: 0 }
    );
    stats.fallbackRate = stats.total ? Math.round((fallbackCount / stats.total) * 100) : 0;
    return stats;
  } catch (err) {
    console.error('[sanket] failed to read stats:', err);
    return empty;
  }
}
