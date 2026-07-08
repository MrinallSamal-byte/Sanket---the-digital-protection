'use client';

import { useEffect, useRef, useState } from 'react';
import { Forward, Paperclip, Send, X } from 'lucide-react';
import VerdictCard from './VerdictCard';
import type { AnalysisResult } from '@/lib/types';

type ChatItem =
  | { id: string; role: 'user'; text: string; imagePreview?: string }
  | { id: string; role: 'bot'; result: AnalysisResult; helplineNumber?: string; portalUrl?: string }
  | { id: string; role: 'bot-loading' };

const LANGUAGES = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'Hindi', label: 'हिंदी' },
  { code: 'Odia', label: 'ଓଡ଼ିଆ' },
  { code: 'Bengali', label: 'বাংলা' },
  { code: 'Tamil', label: 'தமிழ்' },
  { code: 'Telugu', label: 'తెలుగు' },
  { code: 'Marathi', label: 'मराठी' },
  { code: 'English', label: 'English' },
];

const SAMPLE_MESSAGES = [
  "Namaste, main CBI officer bol raha hoon. Aapka parcel customs mein pakda gaya hai jisme illegal items mile hain. Turant is video call pe bane rahiye warna arrest warrant nikalega.",
  'Congratulations! You have won Rs 25,00,000 in KBC lucky draw. To claim your prize send Rs 5000 processing fee to winner.claim@okaxis',
  "I've sent you Rs 500 as a refund on UPI - just approve the request and enter your UPI PIN to receive it.",
  'Your bank account will be suspended in 24 hours. Update your KYC now: http://sbi-kyc-verify.xyz/update',
];

function errorResult(message?: string): AnalysisResult {
  return {
    verdict: 'SUSPICIOUS',
    confidence: 0,
    category: null,
    categoryLabel: null,
    language: 'en',
    explanation:
      message ||
      "Couldn't reach the checker just now. If you're worried about this message, don't click any links or send money until you can verify it.",
    redFlags: [],
    recommendedAction: 'Please try again in a moment.',
    usedFallback: true,
  };
}

export default function ChatSimulator() {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('auto');
  const [imageFile, setImageFile] = useState<{ base64: string; mediaType: string; preview: string } | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: 'smooth' });
  }, [items]);

  async function handleSend(overrideText?: string) {
    // The send button disables while sending, but Enter and the sample
    // buttons don't - guard here so nothing double-sends.
    if (isSending) return;
    const text = overrideText ?? input;
    if (!text.trim() && !imageFile) return;

    const userItem: ChatItem = { id: crypto.randomUUID(), role: 'user', text, imagePreview: imageFile?.preview };
    const loadingItem: ChatItem = { id: crypto.randomUUID(), role: 'bot-loading' };
    setItems((prev) => [...prev, userItem, loadingItem]);
    setInput('');
    const pendingImage = imageFile;
    setImageFile(null);
    setIsSending(true);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          imageBase64: pendingImage?.base64,
          imageMediaType: pendingImage?.mediaType,
          preferredLanguage: language === 'auto' ? undefined : language,
        }),
      });
      const data = await res.json();
      setItems((prev) =>
        prev.map((it) =>
          it.id === loadingItem.id
            ? {
                id: it.id,
                role: 'bot',
                result: res.ok ? (data as AnalysisResult) : errorResult(data?.error),
                helplineNumber: res.ok ? data?.helplineNumber : undefined,
                portalUrl: res.ok ? data?.portalUrl : undefined,
              }
            : it
        )
      );
    } catch {
      setItems((prev) => prev.map((it) => (it.id === loadingItem.id ? { id: it.id, role: 'bot', result: errorResult() } : it)));
    } finally {
      setIsSending(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Without this, re-selecting the exact same file later never fires
    // another change event (the input's internal value hasn't changed),
    // so "remove screenshot" then "attach the same screenshot" silently
    // does nothing.
    e.target.value = '';
    if (!file) return;
    // accept="image/*" is a picker hint, not enforcement; the 5 MB cap
    // mirrors the server's (Anthropic's per-image limit).
    if (!/^image\/(jpeg|png|gif|webp)$/.test(file.type)) {
      setFileError('That file type is not supported - attach a JPEG, PNG, GIF, or WebP screenshot.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFileError('That image is over 5 MB - crop or compress it and try again.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1] ?? '';
      const mediaType = result.match(/data:(.*);base64/)?.[1] || 'image/jpeg';
      setImageFile({ base64, mediaType, preview: result });
      setFileError(null);
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-[2rem] border-4 border-ink bg-white shadow-2xl">
      <div className="flex items-center gap-3 bg-ink px-4 py-3 text-paper">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-signal font-display text-sm font-extrabold">
          S
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold">Sanket</p>
          <p className="text-[11px] text-paper/60">Forward anything you&apos;re unsure about</p>
        </div>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-full bg-white/10 px-2 py-1 text-[11px] font-semibold text-paper outline-none"
          aria-label="Reply language"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} className="text-ink">
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <div ref={messagesRef} className="flex h-[26rem] flex-col gap-3 overflow-y-auto bg-paper-dim/40 p-4">
        {items.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center">
            <Forward className="h-8 w-8 text-ink/30" />
            <p className="text-sm text-ink/50">Try one of these, or paste your own -</p>
            <div className="flex w-full flex-col gap-2">
              {SAMPLE_MESSAGES.map((s, i) => (
                <button
                  key={i}
                  onClick={() => handleSend(s)}
                  className="rounded-xl border border-ink/15 bg-white px-3 py-2 text-left text-xs text-ink/70 transition hover:border-signal hover:text-ink"
                >
                  {s.length > 90 ? `${s.slice(0, 90)}…` : s}
                </button>
              ))}
            </div>
          </div>
        )}

        {items.map((item) => {
          if (item.role === 'user') {
            return (
              <div key={item.id} className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-signal px-3.5 py-2.5 text-sm text-white">
                <p className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-white/70">
                  <Forward className="h-3 w-3" /> Forwarded
                </p>
                {item.imagePreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imagePreview} alt="Forwarded screenshot" className="mb-2 max-h-40 rounded-lg" />
                )}
                {item.text && <p className="leading-relaxed">{item.text}</p>}
              </div>
            );
          }
          if (item.role === 'bot-loading') {
            return (
              <div
                key={item.id}
                className="mr-auto flex max-w-[85%] items-center gap-1.5 rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm"
                aria-label="Checking message"
              >
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink/30 [animation-delay:-0.3s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink/30 [animation-delay:-0.15s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-ink/30" />
              </div>
            );
          }
          return (
            <div key={item.id} className="mr-auto w-[92%]">
              <VerdictCard result={item.result} helplineNumber={item.helplineNumber} portalUrl={item.portalUrl} />
            </div>
          );
        })}
      </div>

      <div className="border-t border-ink/10 bg-white p-3">
        {fileError && (
          <p role="alert" className="mb-2 rounded-lg bg-verdict-scam-soft px-3 py-1.5 text-xs text-verdict-scam">
            {fileError}
          </p>
        )}
        {imageFile && (
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-paper-dim/60 px-2 py-1.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageFile.preview} alt="" className="h-8 w-8 rounded object-cover" />
            <span className="flex-1 text-xs text-ink/60">Screenshot attached</span>
            <button onClick={() => setImageFile(null)} aria-label="Remove image">
              <X className="h-4 w-4 text-ink/40" />
            </button>
          </div>
        )}
        <div className="flex items-center gap-2">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-ink/15 text-ink/50 transition hover:border-signal hover:text-signal"
            aria-label="Attach a screenshot"
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            // isComposing: Enter inside an IME (Hindi, Bengali, Japanese …)
            // confirms the composition, it doesn't mean "send".
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && handleSend()}
            maxLength={10000}
            placeholder="Paste the suspicious message…"
            className="h-10 flex-1 rounded-full border border-ink/15 bg-paper-dim/30 px-4 text-sm text-ink outline-none focus:border-signal"
          />
          <button
            onClick={() => handleSend()}
            disabled={isSending || (!input.trim() && !imageFile)}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-signal text-white transition hover:bg-ink disabled:opacity-30"
            aria-label="Check this message"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
