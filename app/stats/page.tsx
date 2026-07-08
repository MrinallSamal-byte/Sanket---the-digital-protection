import Link from 'next/link';
import { getStats } from '@/lib/logger';

// Same reason as /api/stats: without this the page would be prerendered
// once at build time and never reflect live data.
export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Sanket — live stats',
  description: 'Anonymized aggregate statistics from the Sanket scam checker.',
};

function CountList({ title, counts }: { title: string; counts: Record<string, number> }) {
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5">
      <h2 className="font-display text-base font-bold text-ink">{title}</h2>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-ink/50">No data yet.</p>
      ) : (
        <dl className="mt-3 space-y-1.5">
          {entries.map(([key, count]) => (
            <div key={key} className="flex items-baseline justify-between gap-4 text-sm">
              <dt className="truncate text-ink/70">{key}</dt>
              <dd className="font-display font-bold text-ink">{count}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export default function StatsPage() {
  const stats = getStats();

  return (
    <main className="min-h-screen bg-paper">
      <div className="mx-auto max-w-4xl px-6 py-14">
        <Link href="/" className="text-sm font-semibold text-signal hover:text-ink">
          ← Sanket
        </Link>
        <h1 className="mt-4 font-display text-3xl font-extrabold text-ink">Live stats</h1>
        <p className="mt-2 max-w-xl text-sm text-ink/60">
          Anonymized aggregates only — Sanket never stores message content or phone numbers, so this is
          everything there is to see.
        </p>

        <dl className="mt-8 grid grid-cols-2 gap-4 border-t border-ink/10 pt-6 sm:grid-cols-3">
          <div>
            <dt className="font-display text-2xl font-extrabold text-ink">{stats.total}</dt>
            <dd className="mt-1 text-xs text-ink/55">messages checked</dd>
          </div>
          <div>
            <dt className="font-display text-2xl font-extrabold text-ink">
              {(stats.byVerdict.SCAM || 0) + (stats.byVerdict.SUSPICIOUS || 0)}
            </dt>
            <dd className="mt-1 text-xs text-ink/55">flagged as scam or suspicious</dd>
          </div>
          <div>
            <dt className="font-display text-2xl font-extrabold text-ink">{stats.fallbackRate}%</dt>
            <dd className="mt-1 text-xs text-ink/55">served by offline fallback</dd>
          </div>
        </dl>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <CountList title="By verdict" counts={stats.byVerdict} />
          <CountList title="By channel" counts={stats.byChannel} />
          <CountList title="By scam category" counts={stats.byCategory} />
          <CountList title="By engine" counts={stats.byProvider} />
        </div>
      </div>
    </main>
  );
}
