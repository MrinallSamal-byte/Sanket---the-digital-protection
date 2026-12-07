import Link from 'next/link';
import { PhoneCall } from 'lucide-react';

export default function SiteHeader() {
  return (
    <header className="border-b border-ink/10 bg-white">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <Link href="/" className="flex min-h-11 items-center gap-2 font-display text-lg font-extrabold text-ink">
          Sanket <span lang="hi" className="hidden text-sm font-semibold text-ink/60 sm:inline">संकेत</span>
        </Link>
        <div className="flex items-center gap-1 text-sm font-semibold sm:gap-3">
          <Link href="/help" className="flex min-h-11 items-center px-2 text-ink/75 hover:text-signal">
            Lost money?
          </Link>
          <Link href="/stats" className="flex min-h-11 items-center px-2 text-ink/75 hover:text-signal">
            Stats
          </Link>
          <a
            href="tel:1930"
            className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full bg-ink px-4 text-paper hover:bg-ink-soft"
          >
            <PhoneCall className="h-4 w-4" aria-hidden /> 1930
          </a>
        </div>
      </nav>
    </header>
  );
}
