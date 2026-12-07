import type { Metadata } from 'next';
import ComplaintBuilder from '@/components/ComplaintBuilder';

export const metadata: Metadata = {
  title: 'Lost money to a scam? What to do now - Sanket',
  description: 'Step-by-step actions after a UPI or online fraud in India, plus a private complaint draft for 1930 and cybercrime.gov.in.',
};

const HELPLINE = process.env.CYBER_HELPLINE_NUMBER || '1930';
const PORTAL_URL = process.env.CYBERCRIME_PORTAL_URL || 'https://cybercrime.gov.in';

const STEPS = [
  {
    title: `Call ${HELPLINE} right away`,
    hindi: `तुरंत ${HELPLINE} पर कॉल करें`,
    body: 'This is the national cyber fraud helpline. The sooner a payment is reported, the better the chance of freezing the money. Keep the transaction number and your bank details with you.',
  },
  {
    title: 'Tell your bank or UPI app',
    hindi: 'अपने बैंक को बताएं',
    body: 'Use the number on your card or inside the official app, never one from the message. Ask them to block the card, account or UPI, and note the complaint number they give you.',
  },
  {
    title: 'Cut off the scammer’s access',
    hindi: 'ठग की पहुँच बंद करें',
    body: 'Uninstall any app they asked you to install (AnyDesk, QuickSupport, unknown APKs). Then change your UPI PIN, banking password and email password, from a different phone if you can.',
  },
  {
    title: 'File the complaint online',
    hindi: 'ऑनलाइन शिकायत दर्ज करें',
    body: 'File at the portal even after calling. Attach screenshots of the chat, the payment and the caller’s number. Do not delete anything.',
  },
  {
    title: 'Watch out for the second scam',
    hindi: 'दूसरी ठगी से बचें',
    body: 'Anyone who offers to recover your money for a fee is running another scam. Police and banks do not charge to take your complaint.',
  },
];

export default function HelpPage() {
  return (
    <main id="main" className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-extrabold text-ink">Paid, or shared an OTP? Do this now.</h1>
      <p lang="hi" className="mt-2 text-lg text-ink/75">
        पैसे भेज दिए या OTP बता दिया? घबराइए नहीं, ये कदम अभी उठाएं।
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <a href={`tel:${HELPLINE}`} className="inline-flex min-h-12 items-center rounded-full bg-verdict-scam-ink px-6 font-bold text-white">
          Call {HELPLINE}
        </a>
        <a
          href={PORTAL_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-12 items-center rounded-full border-2 border-ink px-6 font-bold text-ink"
        >
          Open the complaint portal
        </a>
      </div>

      <ol className="mt-8 space-y-3">
        {STEPS.map((step, i) => (
          <li key={step.title} className="flex gap-4 rounded-2xl border border-ink/10 bg-white p-4">
            <span className="font-display text-2xl font-extrabold text-signal" aria-hidden>
              {i + 1}
            </span>
            <div>
              <h2 className="font-display text-base font-bold text-ink">{step.title}</h2>
              <p lang="hi" className="text-sm font-semibold text-ink/70">
                {step.hindi}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-ink/75">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <p className="mt-4 text-sm text-ink/75">
        Not lost anything, but got a suspicious call or message? Report it on{' '}
        <a className="font-semibold text-signal underline" href="https://sancharsaathi.gov.in" target="_blank" rel="noopener noreferrer">
          Sanchar Saathi (Chakshu)
        </a>
        .
      </p>

      <ComplaintBuilder />
    </main>
  );
}
