'use client';

import { useEffect, useRef, useState } from 'react';
import { Forward, Paperclip, RotateCcw, Send, Trash2, X } from 'lucide-react';
import VerdictCard from './VerdictCard';
import type { AnalysisResult } from '@/lib/types';

interface Attachment {
  base64: string;
  mediaType: string;
  preview: string;
}

interface Submission {
  text: string;
  image: Attachment | null;
}

type ChatItem =
  | { id: string; role: 'user'; text: string; imagePreview?: string }
  | { id: string; role: 'bot'; result: AnalysisResult; message: string; helplineNumber?: string; portalUrl?: string }
  | { id: string; role: 'bot-loading' }
  | { id: string; role: 'bot-error'; error: string; retry: Submission };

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
const LANGUAGE_KEY = 'sanket-language';
const MAX_CHARS = 10_000;

const SAMPLES = [
  {
    title: 'Fake CBI call',
    text: 'Namaste, main CBI officer bol raha hoon. Aapka parcel customs mein pakda gaya hai jisme illegal items mile hain. Turant is video call pe bane rahiye warna arrest warrant nikalega.',
  },
  { title: 'बैंक KYC (हिंदी)', text: 'आपका बैंक खाता आज बंद हो जाएगा। तुरंत KYC अपडेट करें: http://sbi-kyc-verify.xyz/update' },
  {
    title: 'KBC lottery',
    text: 'Congratulations! You have won Rs 25,00,000 in KBC lucky draw. To claim your prize send Rs 5000 processing fee to winner.claim@okaxis',
  },
  {
    title: 'UPI "refund"',
    text: "I've sent you Rs 500 as a refund on UPI - just approve the request and enter your UPI PIN to receive it.",
  },
  { title: 'Normal message', text: 'Dinner at 8 tonight? Bring the badminton racket.' },
];

export default function ChatSimulator() {
  const [items, setItems] = useState<ChatItem[]>([]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('auto');
  const [imageFile, setImageFile] = useState<Attachment | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANGUAGE_KEY);
      if (saved && LANGUAGES.some((l) => l.code === saved)) setLanguage(saved);
    } catch {
      // storage blocked: keep auto-detect
    }
  }, []);

  // Put the start of the newest reply in view: a verdict card is often taller
  // than the window, and scrolling to the bottom would hide the verdict itself.
  useEffect(() => {
    const box = messagesRef.current;
    const last = box?.lastElementChild as HTMLElement | null;
    if (!box || !last || !items.length) return;
    box.scrollTo({ top: last.offsetTop - box.offsetTop - 12 });
  }, [items]);

  function chooseLanguage(code: string) {
    setLanguage(code);
    try {
      localStorage.setItem(LANGUAGE_KEY, code);
    } catch {
      // not remembered, still applied
    }
  }

  async function check(submission: Submission, replaceId?: string) {
    // The send button disables while sending, but Enter and the sample
    // buttons don't - guard here so nothing double-sends.
    if (isSending) return;
    const { text, image } = submission;
    const replyId = replaceId ?? crypto.randomUUID();
    const loading: ChatItem = { id: replyId, role: 'bot-loading' };
    setItems((prev) =>
      replaceId
        ? prev.map((it) => (it.id === replaceId ? loading : it))
        : [...prev, { id: crypto.randomUUID(), role: 'user', text, imagePreview: image?.preview }, loading]
    );
    setIsSending(true);

    const finish = (item: ChatItem) => setItems((prev) => prev.map((it) => (it.id === replyId ? item : it)));
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          imageBase64: image?.base64,
          imageMediaType: image?.mediaType,
          preferredLanguage: language === 'auto' ? undefined : language,
        }),
        signal: AbortSignal.timeout(90_000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.verdict) {
        throw new Error(data?.error || 'The checker did not answer properly.');
      }
      finish({
        id: replyId,
        role: 'bot',
        result: data as AnalysisResult,
        message: text,
        helplineNumber: data.helplineNumber,
        portalUrl: data.portalUrl,
      });
    } catch (err) {
      const offline = err instanceof TypeError || (err as Error)?.name === 'TimeoutError';
      finish({
        id: replyId,
        role: 'bot-error',
        error: offline ? 'Could not reach the checker. Check your internet connection.' : (err as Error).message,
        retry: submission,
      });
    } finally {
      setIsSending(false);
    }
  }

  function handleSend() {
    if (isSending || (!input.trim() && !imageFile)) return;
    void check({ text: input.trim(), image: imageFile });
    setInput('');
    setImageFile(null);
    setFileError(null);
  }

  function attach(file: File | undefined | null) {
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
      setImageFile({ base64: result.split(',')[1] ?? '', mediaType: file.type, preview: result });
      setFileError(null);
    };
    reader.onerror = () => setFileError('That image could not be read. Try another screenshot.');
    reader.readAsDataURL(file);
  }

  return (
    <section
      id="check"
      aria-label="Check a message"
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes('Files')) return;
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        attach(e.dataTransfer.files[0]);
      }}
      className={`mx-auto flex w-full max-w-md flex-col overflow-hidden rounded-3xl border-4 bg-white shadow-2xl ${dragging ? 'border-signal' : 'border-ink'}`}
    >
      <div className="flex items-center gap-3 bg-ink px-4 py-3 text-paper">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-signal font-display text-sm font-extrabold" aria-hidden>
          S
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-sm font-bold">Sanket</p>
          <p className="truncate text-xs text-paper/75">Forward anything you&apos;re unsure about</p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={() => setItems([])}
            disabled={isSending}
            className="flex h-9 w-9 items-center justify-center rounded-full text-paper/80 hover:bg-white/10 disabled:opacity-40"
            aria-label="Clear this chat"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        )}
        <select
          value={language}
          onChange={(e) => chooseLanguage(e.target.value)}
          className="h-9 max-w-[7.5rem] rounded-full bg-white/10 px-2 text-xs font-semibold text-paper"
          aria-label="Reply language"
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code} className="text-ink">
              {l.label}
            </option>
          ))}
        </select>
      </div>

      <div
        ref={messagesRef}
        role="log"
        aria-live="polite"
        aria-busy={isSending}
        tabIndex={0}
        aria-label="Conversation"
        className="relative flex h-[min(32rem,65vh)] min-h-[20rem] flex-col gap-3 overflow-y-auto bg-paper-dim/40 p-3 sm:p-4"
      >
        {items.length === 0 && (
          <div className="m-auto flex w-full flex-col items-center gap-3 text-center">
            <Forward className="h-8 w-8 text-ink/40" aria-hidden />
            <p className="text-sm text-ink/70">Paste a message below, attach a screenshot, or try an example:</p>
            <div className="flex flex-wrap justify-center gap-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.title}
                  type="button"
                  onClick={() => check({ text: s.text, image: null })}
                  className="min-h-10 rounded-full border border-ink/20 bg-white px-4 text-xs font-semibold text-ink/80 transition hover:border-signal hover:text-ink"
                >
                  {s.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {items.map((item) => {
          if (item.role === 'user') {
            return (
              <div key={item.id} className="ml-auto max-w-[85%] shrink-0 rounded-2xl rounded-tr-sm bg-signal px-3.5 py-2.5 text-sm text-white">
                <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-white/80">
                  <Forward className="h-3 w-3" aria-hidden /> Forwarded
                </p>
                {item.imagePreview && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.imagePreview} alt="Forwarded screenshot" className="mb-2 max-h-40 rounded-lg" />
                )}
                {item.text && (
                  <p className="max-h-40 overflow-y-auto whitespace-pre-wrap break-words leading-relaxed">{item.text}</p>
                )}
              </div>
            );
          }
          if (item.role === 'bot-loading') {
            return (
              <div key={item.id} className="mr-auto flex shrink-0 items-center gap-2 rounded-2xl rounded-tl-sm bg-white px-4 py-3 text-sm text-ink/70 shadow-sm">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-ink/20 border-t-signal" aria-hidden />
                Checking. Don&apos;t tap anything yet.
              </div>
            );
          }
          if (item.role === 'bot-error') {
            return (
              <div key={item.id} className="mr-auto w-[92%] shrink-0 rounded-2xl border border-ink/20 bg-white p-4 text-sm">
                <p className="font-bold text-ink">Not checked</p>
                <p className="mt-1 text-ink/80">{item.error}</p>
                <p className="mt-1 text-ink/80">Until it is checked, don&apos;t click links or send money.</p>
                <button
                  type="button"
                  onClick={() => check(item.retry, item.id)}
                  disabled={isSending}
                  className="mt-3 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-signal px-4 text-xs font-bold text-white disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden /> Try again
                </button>
              </div>
            );
          }
          return (
            <div key={item.id} className="mr-auto w-full shrink-0 sm:w-[94%]">
              <VerdictCard
                result={item.result}
                message={item.message}
                helplineNumber={item.helplineNumber}
                portalUrl={item.portalUrl}
              />
            </div>
          );
        })}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="border-t border-ink/10 bg-white p-3"
      >
        {fileError && (
          <p role="alert" className="mb-2 rounded-lg bg-verdict-scam-soft px-3 py-1.5 text-xs text-verdict-scam-ink">
            {fileError}
          </p>
        )}
        {imageFile && (
          <div className="mb-2 flex items-center gap-2 rounded-lg bg-paper-dim/60 px-2 py-1">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imageFile.preview} alt="" className="h-8 w-8 rounded object-cover" />
            <span className="flex-1 text-xs text-ink/70">Screenshot attached</span>
            <button type="button" onClick={() => setImageFile(null)} aria-label="Remove screenshot" className="flex h-9 w-9 items-center justify-center">
              <X className="h-4 w-4 text-ink/60" aria-hidden />
            </button>
          </div>
        )}
        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-ink/20 text-ink/70 transition hover:border-signal hover:text-signal"
            aria-label="Attach a screenshot"
          >
            <Paperclip className="h-4 w-4" aria-hidden />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={(e) => {
              attach(e.target.files?.[0]);
              // so the same file can be picked again after removing it
              e.target.value = '';
            }}
            className="hidden"
          />
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              // isComposing: Enter inside an IME (Hindi, Bengali …) confirms
              // the composition, it doesn't mean "send".
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend();
              }
            }}
            onPaste={(e) => {
              const file = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
              if (file) {
                e.preventDefault();
                attach(file);
              }
            }}
            rows={input.includes('\n') || input.length > 40 ? 3 : 1}
            maxLength={MAX_CHARS}
            placeholder="Paste the message…"
            aria-label="Suspicious message"
            className="max-h-28 min-h-11 min-w-0 flex-1 resize-none rounded-2xl border border-ink/20 bg-paper-dim/30 px-4 py-2.5 text-base text-ink focus:border-signal sm:text-sm"
          />
          <button
            type="submit"
            disabled={isSending || (!input.trim() && !imageFile)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-signal text-white transition hover:bg-ink disabled:opacity-40"
            aria-label="Check this message"
          >
            <Send className="h-4 w-4" aria-hidden />
          </button>
        </div>
        {input.length > MAX_CHARS * 0.9 && (
          <p className="mt-1 text-right text-xs text-ink/70">
            {input.length}/{MAX_CHARS}
          </p>
        )}
      </form>
    </section>
  );
}
