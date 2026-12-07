'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ChevronDown, Share2, ShieldCheck, ShieldAlert } from 'lucide-react';
import clsx from 'clsx';
import { PREFILL_KEY } from '@/lib/complaint';
import { verdictText } from '@/lib/uiText';
import type { AnalysisResult, MessageSignals } from '@/lib/types';

const VERDICT_META: Record<
  AnalysisResult['verdict'],
  { ring: string; fill: string; soft: string; Icon: typeof ShieldCheck }
> = {
  SCAM: { ring: 'border-verdict-scam', fill: 'text-verdict-scam-ink', soft: 'bg-verdict-scam-soft', Icon: ShieldAlert },
  SUSPICIOUS: {
    ring: 'border-verdict-suspicious',
    fill: 'text-verdict-suspicious-ink',
    soft: 'bg-verdict-suspicious-soft',
    Icon: AlertTriangle,
  },
  LIKELY_SAFE: {
    ring: 'border-verdict-safe',
    fill: 'text-verdict-safe-ink',
    soft: 'bg-verdict-safe-soft',
    Icon: ShieldCheck,
  },
};

// Links are shown as inert text on purpose: this list must never be a way to
// open the thing being warned about.
function Signals({ signals }: { signals: MessageSignals }) {
  const count = signals.links.length + signals.upiIds.length + signals.phoneNumbers.length;
  if (!count) return null;
  return (
    <details className="group mt-3 rounded-xl bg-white/70 text-xs text-ink/80">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 px-3 font-bold">
        What&apos;s inside this message ({count})
        <ChevronDown className="h-4 w-4 shrink-0 transition group-open:rotate-180" aria-hidden />
      </summary>
      <ul className="space-y-2 px-3 pb-3">
        {signals.links.map((link) => (
          <li key={link.url}>
            <p className="break-all">
              <span className="font-semibold">Link goes to:</span> {link.host}
            </p>
            {link.reasons.length ? (
              <ul className="ml-4 list-disc">
                {link.reasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            ) : (
              <p className="text-ink/70">No warning signs in the address itself. That does not prove it is safe.</p>
            )}
          </li>
        ))}
        {signals.upiIds.map((id) => (
          <li key={id} className="break-all">
            <span className="font-semibold">UPI id:</span> {id}. Money sent here is very hard to get back.
          </li>
        ))}
        {signals.phoneNumbers.map((n) => (
          <li key={n}>
            <span className="font-semibold">Phone number:</span> {n}. Do not call it to &quot;verify&quot;. Use a number from
            the official website or your card.
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function VerdictCard({
  result,
  message = '',
  helplineNumber = '1930',
  portalUrl = 'https://cybercrime.gov.in',
}: {
  result: AnalysisResult;
  /** the checked text, offered to the complaint draft on /help */
  message?: string;
  helplineNumber?: string;
  portalUrl?: string;
}) {
  const meta = VERDICT_META[result.verdict];
  const { Icon } = meta;
  const labels = verdictText(result.language);
  const label = labels[result.verdict];
  const risky = result.verdict !== 'LIKELY_SAFE';
  const [shareState, setShareState] = useState<'idle' | 'copied' | 'failed'>('idle');

  // A ready-made summary for warning family members or attaching to a
  // 1930 / cybercrime.gov.in complaint.
  async function handleShare() {
    const report = [
      'Sanket scam-check result',
      `Verdict: ${label}`,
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
      setShareState('copied');
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return; // share sheet closed
      setShareState('failed');
    }
    setTimeout(() => setShareState('idle'), 2000);
  }

  function carryToComplaint() {
    try {
      const s = result.signals;
      const suspect = s ? [...s.phoneNumbers, ...s.upiIds, ...s.links.map((l) => l.url)].join(', ') : '';
      sessionStorage.setItem(PREFILL_KEY, JSON.stringify({ message, suspect }));
    } catch {
      // storage blocked: the form simply starts empty
    }
  }

  return (
    <div className={clsx('rounded-2xl border-2 p-4', meta.ring, meta.soft)}>
      <div className="flex items-center gap-3">
        <div
          className={clsx(
            'flex h-12 w-12 shrink-0 items-center justify-center rounded-stamp border-4 bg-white animate-stamp',
            meta.ring
          )}
          aria-hidden
        >
          <Icon className={clsx('h-6 w-6', meta.fill)} strokeWidth={2.5} />
        </div>
        <div className="min-w-0">
          <h3 lang={result.language} className={clsx('font-display text-xl font-extrabold leading-tight', meta.fill)}>
            {label}
          </h3>
          <p className="text-xs font-semibold text-ink/70">
            {result.provider === 'rules'
              ? 'Basic rule check, no AI'
              : `${result.confidence}% confidence`}
          </p>
        </div>
      </div>

      <div lang={result.language}>
        <p className="mt-3 text-sm leading-relaxed text-ink">{result.explanation}</p>

        {result.redFlags.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Red flags">
            {result.redFlags.map((flag, i) => (
              <li key={i} className="rounded-xl bg-white/80 px-2.5 py-1 text-xs font-medium text-ink/80">
                {flag}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-2 break-words text-sm font-semibold text-ink">{result.recommendedAction}</p>
      </div>

      {result.signals && <Signals signals={result.signals} />}

      <div className="mt-3 flex flex-wrap gap-2 border-t border-ink/10 pt-3">
        {risky && (
          <>
            <a
              href={`tel:${helplineNumber}`}
              className="inline-flex min-h-10 items-center rounded-full bg-ink px-4 text-xs font-bold text-paper transition hover:bg-ink-soft"
            >
              {labels.call} {helplineNumber}
            </a>
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center rounded-full border-2 border-ink px-4 text-xs font-bold text-ink transition hover:bg-ink hover:text-paper"
            >
              {labels.report}
            </a>
          </>
        )}
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-ink/30 px-4 text-xs font-bold text-ink/80 transition hover:border-ink hover:text-ink"
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden />
          <span aria-live="polite">
            {shareState === 'copied' ? 'Copied ✓' : shareState === 'failed' ? 'Could not copy' : labels.share}
          </span>
        </button>
        {risky && (
          <Link
            href="/help"
            onClick={carryToComplaint}
            className="inline-flex min-h-10 items-center text-xs font-bold text-ink underline underline-offset-4"
          >
            {labels.lostMoney} →
          </Link>
        )}
      </div>
    </div>
  );
}
