import { Forward, Landmark, MessageSquareText, PhoneCall, ScanSearch, ShieldCheck } from 'lucide-react';
import ChatSimulator from '@/components/ChatSimulator';

const STATS = [
  { value: '₹22,495 cr', label: 'lost to cyber fraud in 2025' },
  { value: '1 in 5', label: 'UPI households defrauded at least once' },
  { value: '51%', label: 'of victims never filed a complaint anywhere' },
];

const STEPS = [
  {
    n: '01',
    icon: Forward,
    title: 'Forward it',
    body: 'Paste the message, link, or a screenshot - over WhatsApp, SMS, or right here. No app to install.',
  },
  {
    n: '02',
    icon: ScanSearch,
    title: 'It gets scanned',
    body: "A pattern library built on India's most common scams checks it instantly, offline, before anything reaches the AI layer.",
  },
  {
    n: '03',
    icon: MessageSquareText,
    title: 'You get a verdict',
    body: "An AI model reasons over the signals and explains the risk in plain language - in whichever language you're comfortable in.",
  },
  {
    n: '04',
    icon: PhoneCall,
    title: 'You can act on it',
    body: 'One tap calls 1930 or opens cybercrime.gov.in, with a ready-made summary of what happened.',
  },
];

const CATEGORIES = [
  'Digital arrest calls',
  'Courier / customs parcel',
  'UPI collect request',
  'Fake KYC update',
  'Loan app harassment',
  'Job & task scams',
  'Investment schemes',
  'Lottery / KBC prize',
  'Electricity disconnection',
  'Sextortion',
  'SIM re-KYC',
  'OTP / PIN requests',
  'Screen-sharing apps',
  'APK files',
  'Fake traffic challan',
  '"New number" money requests',
  'Fake customer care',
];

export default function Home() {
  return (
    <main id="main" className="min-h-screen bg-paper">
      <section className="mx-auto grid max-w-6xl gap-8 px-4 pb-12 pt-8 sm:px-6 md:grid-cols-[1.1fr_1fr] md:content-center md:items-start md:gap-x-10 md:gap-y-6 md:pb-16 md:pt-14">
        <div className="md:self-end">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-ink/70">
            <span className="h-1.5 w-1.5 rounded-full bg-verdict-safe" /> Works over WhatsApp &amp; SMS - no app install
          </p>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-5xl">
            Forward it here <span className="text-signal">before</span> you tap anything.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-ink/75">
            Paste a suspicious message, link, or screenshot. Get a plain-language verdict in seconds, in your
            language, plus a one-tap route to report it.
          </p>

        </div>

        <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1">
          <ChatSimulator />
        </div>

        <div className="min-w-0 md:self-start">
          <dl className="grid grid-cols-3 gap-3 sm:gap-4 border-t border-ink/10 pt-6">
            {STATS.map((s) => (
              <div key={s.label}>
                <dt className="font-display text-lg font-extrabold text-ink sm:text-2xl">{s.value}</dt>
                <dd className="mt-1 text-xs leading-snug text-ink/70">{s.label}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-ink/65">
            Sources: Ministry of Home Affairs 2025 data; LocalCircles UPI fraud survey, June 2025.
          </p>
        </div>
      </section>

      <section className="border-y border-ink/10 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-14">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="rounded-2xl border border-ink/10 bg-paper-dim/30 p-6">
              <Landmark className="h-6 w-6 text-ink/40" />
              <h3 className="mt-3 font-display text-lg font-bold text-ink">What already exists</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/65">
                1930 and cybercrime.gov.in are real, working, and getting better - the government reviewed and
                ordered an AI and multilingual upgrade to 1930 in mid-2026. Bank fraud monitoring, NPCI&apos;s
                mule-account flags, and Sanchar Saathi&apos;s Chakshu tool all help too.
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink/65">
                But every one of them switches on <span className="font-semibold text-ink">after</span> a complaint
                is filed or money has already moved.
              </p>
            </div>
            <div className="rounded-2xl border-2 border-signal/30 bg-signal/5 p-6">
              <ShieldCheck className="h-6 w-6 text-signal" />
              <h3 className="mt-3 font-display text-lg font-bold text-ink">The gap Sanket sits in</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">
                The moment that actually matters is earlier: someone reading a message, unsure whether to tap. That
                moment has no tool at all today - which is part of why 51% of UPI fraud victims never report it
                anywhere. Sanket is built for exactly that moment.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">How it works</h2>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.n} className="relative rounded-2xl border border-ink/10 bg-white p-5">
              <span className="font-display text-3xl font-extrabold text-ink/10">{step.n}</span>
              <step.icon className="mt-2 h-6 w-6 text-signal" strokeWidth={2} />
              <h3 className="mt-3 font-display text-base font-bold text-ink">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-ink/70">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-ink/10 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">What it&apos;s tuned to catch</h2>
          <p className="mt-2 max-w-2xl text-sm text-ink/70">
            A rule-based pass built from the patterns MHA and I4C flag most often, backed by an AI layer for
            everything the rules miss.
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {CATEGORIES.map((c) => (
              <span
                key={c}
                className="rounded-full border border-ink/15 bg-paper-dim/30 px-3.5 py-1.5 text-sm font-medium text-ink/70"
              >
                {c}
              </span>
            ))}
          </div>
        </div>
      </section>

      <footer className="mx-auto max-w-6xl px-6 py-10">
        <div className="flex flex-col gap-3 border-t border-ink/10 pt-6 text-xs text-ink/65 sm:flex-row sm:items-center sm:justify-between">
          <p>Sanket is a prototype. It supports your judgment - it doesn&apos;t replace the police, your bank, or 1930.</p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <a href="/help" className="font-semibold text-ink/70 hover:text-signal">
              Lost money?
            </a>
            <a href="/stats" className="font-semibold text-ink/70 hover:text-signal">
              Live stats
            </a>
            <a href="tel:1930" className="font-semibold text-ink/70 hover:text-signal">
              Call 1930
            </a>
            <a
              href="https://cybercrime.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-ink/70 hover:text-signal"
            >
              cybercrime.gov.in
            </a>
          </div>
        </div>
      </footer>
    </main>
  );
}
