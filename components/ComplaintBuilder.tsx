'use client';

import { useEffect, useState } from 'react';
import { buildComplaint, EMPTY_COMPLAINT, PREFILL_KEY, type ComplaintDetails } from '@/lib/complaint';

const FIELDS: { key: keyof ComplaintDetails; label: string; type?: string; multiline?: boolean }[] = [
  { key: 'when', label: 'When did it happen?', type: 'datetime-local' },
  { key: 'amount', label: 'Amount lost (₹)', type: 'text' },
  { key: 'method', label: 'How did you pay? (UPI, card, bank transfer…)' },
  { key: 'transactionId', label: 'Transaction / UTR number' },
  { key: 'yourBank', label: 'Your bank or wallet' },
  { key: 'suspect', label: 'Their phone number, UPI id, account or link' },
  { key: 'story', label: 'What happened, in your own words', multiline: true },
  { key: 'message', label: 'The message they sent', multiline: true },
];

export default function ComplaintBuilder() {
  const [details, setDetails] = useState<ComplaintDetails>(EMPTY_COMPLAINT);
  const [status, setStatus] = useState('');
  const draft = buildComplaint(details);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PREFILL_KEY) || 'null');
      if (saved) {
        setDetails((d) => ({ ...d, message: String(saved.message ?? ''), suspect: String(saved.suspect ?? '') }));
      }
    } catch {
      // nothing to prefill
    }
  }, []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft);
      setStatus('Copied. Paste it into the complaint form.');
    } catch {
      setStatus('Could not copy. Select the text above and copy it.');
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([draft], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cyber-complaint.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section aria-labelledby="draft-heading" className="mt-10 border-t border-ink/10 pt-8">
      <h2 id="draft-heading" className="font-display text-2xl font-extrabold text-ink">
        Prepare your complaint
      </h2>
      <p className="mt-1 text-sm text-ink/75">
        Fill in what you know. This stays on your device and is not sent or saved by Sanket. Never type an OTP, PIN,
        password or card number here.
      </p>

      <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={(e) => e.preventDefault()}>
        {FIELDS.map((f) => (
          <label key={f.key} className={`flex flex-col gap-1 text-sm font-semibold text-ink ${f.multiline ? 'sm:col-span-2' : ''}`}>
            {f.label}
            {f.multiline ? (
              <textarea
                rows={3}
                value={details[f.key]}
                onChange={(e) => setDetails({ ...details, [f.key]: e.target.value })}
                className="rounded-xl border border-ink/25 bg-white px-3 py-2 text-base font-normal sm:text-sm"
              />
            ) : (
              <input
                type={f.type ?? 'text'}
                inputMode={f.key === 'amount' ? 'decimal' : undefined}
                value={details[f.key]}
                onChange={(e) => setDetails({ ...details, [f.key]: e.target.value })}
                className="h-11 min-w-0 rounded-xl border border-ink/25 bg-white px-3 text-base font-normal sm:text-sm"
              />
            )}
          </label>
        ))}
      </form>

      <h3 className="mt-6 text-sm font-bold text-ink">Your draft</h3>
      <pre className="mt-2 whitespace-pre-wrap break-words rounded-2xl border border-ink/10 bg-white p-4 font-body text-sm text-ink">
        {draft}
      </pre>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" onClick={copy} className="min-h-11 rounded-full bg-signal px-5 text-sm font-bold text-white">
          Copy draft
        </button>
        <button type="button" onClick={download} className="min-h-11 rounded-full border-2 border-ink px-5 text-sm font-bold text-ink">
          Download .txt
        </button>
        <span role="status" className="text-sm text-ink/75">
          {status}
        </span>
      </div>
    </section>
  );
}
