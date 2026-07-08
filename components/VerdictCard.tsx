'use client';

import { useState } from 'react';
import { AlertTriangle, Share2, ShieldCheck, ShieldAlert } from 'lucide-react';
import clsx from 'clsx';
import type { AnalysisResult } from '@/lib/types';

const VERDICT_META: Record<
  AnalysisResult['verdict'],
  { label: string; ring: string; fill: string; soft: string; Icon: typeof ShieldCheck }
> = {
  SCAM: { label: 'SCAM', ring: 'border-verdict-scam', fill: 'text-verdict-scam', soft: 'bg-verdict-scam-soft', Icon: ShieldAlert },
  SUSPICIOUS: {
    label: 'SUSPICIOUS',
    ring: 'border-verdict-suspicious',
    fill: 'text-verdict-suspicious',
    soft: 'bg-verdict-suspicious-soft',
    Icon: AlertTriangle,
  },
  LIKELY_SAFE: {
    label: 'LIKELY SAFE',
    ring: 'border-verdict-safe',
    fill: 'text-verdict-safe',
    soft: 'bg-verdict-safe-soft',
    Icon: ShieldCheck,
  },
};

export default function VerdictCard({
  result,
  helplineNumber = '1930',
  portalUrl = 'https://cybercrime.gov.in',
}: {
  result: AnalysisResult;
  helplineNumber?: string;
  portalUrl?: string;
}) {
  const meta = VERDICT_META[result.verdict];
  const { Icon } = meta;
  const [copied, setCopied] = useState(false);

  // A ready-made summary for warning family members or attaching to a
  // 1930 / cybercrime.gov.in complaint.
  async function handleShare() {
    const report = [
      'Sanket scam-check result',
      `Verdict: ${meta.label} (${result.confidence}% confidence)`,
      result.categoryLabel ? `Category: ${result.categoryLabel}` : null,
      result.redFlags.length ? `Red flags: ${result.redFlags.join('; ')}` : null,
      `Assessment: ${result.explanation}`,
      `Advice: ${result.recommendedAction}`,
      `Checked: ${new Date().toLocaleString()}`,
      `Lost money or shared an OTP? Call ${helplineNumber} or file at ${portalUrl}`,
    ]
      .filter(Boolean)
      .join('\n');
    try {
      if (navigator.share) {
        await navigator.share({ text: report });
        return;
      }
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // user closed the share sheet or denied clipboard - nothing to do
    }
  }

  return (
    <div className={clsx('rounded-2xl border-2 p-4', meta.ring, meta.soft)}>
      <div className="flex items-start gap-3">
        <div
          className={clsx(
            'flex h-14 w-14 shrink-0 items-center justify-center rounded-stamp border-4 bg-white animate-stamp',
            meta.ring
          )}
        >
          <Icon className={clsx('h-7 w-7', meta.fill)} strokeWidth={2.5} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className={clsx('font-display text-lg font-extrabold tracking-tight', meta.fill)}>{meta.label}</span>
            <span className="text-xs font-semibold uppercase tracking-wide text-ink/50">
              {result.confidence}% confidence
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-ink/90">{result.explanation}</p>

          {result.redFlags.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {result.redFlags.map((flag, i) => (
                <li key={i} className="rounded-full bg-white/70 px-2.5 py-1 text-xs font-medium text-ink/70">
                  {flag}
                </li>
              ))}
            </ul>
          )}

          <p className="mt-2 text-sm font-medium text-ink/90">{result.recommendedAction}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
        {result.verdict !== 'LIKELY_SAFE' && (
          <>
            <a
              href={`tel:${helplineNumber}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-bold text-paper transition hover:bg-ink-soft"
            >
              Call {helplineNumber}
            </a>
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink px-4 py-2 text-xs font-bold text-ink transition hover:bg-ink hover:text-paper"
            >
              File at cybercrime.gov.in
            </a>
          </>
        )}
        <button
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-full border-2 border-ink/30 px-4 py-2 text-xs font-bold text-ink/70 transition hover:border-ink hover:text-ink"
        >
          <Share2 className="h-3.5 w-3.5" />
          {copied ? 'Copied ✓' : 'Share result'}
        </button>
      </div>
    </div>
  );
}
