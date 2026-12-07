// Runnable self-check for the non-trivial pure logic - the pattern engine,
// URL heuristics, and rate limiter. Runs on plain Node (>=22.6, type
// stripping) with node:assert - no test framework needed:
//
//   npm test
//
// ponytail: leaf modules are imported directly (with .ts extensions, hence
// allowImportingTsExtensions in tsconfig) so Node can run this without a
// bundler. The LLM layer and routes are exercised by `next build` + manual
// runs, not here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scanText, SCAM_PATTERNS } from '../lib/detection/patterns.ts';
import { analyzeUrl } from '../lib/detection/urlAnalysis.ts';
import { rateLimit } from '../lib/ratelimit.ts';
import { fallbackVerdict } from '../lib/detection/fallback.ts';
import { extractSignals } from '../lib/detection/signals.ts';
import { buildComplaint, EMPTY_COMPLAINT } from '../lib/complaint.ts';
import { verdictText } from '../lib/uiText.ts';
import { CORPUS_SCAMS, CORPUS_LEGIT, RISKY_URLS, SAFE_URLS } from './corpus.mts';

// --- scanText: the demo's own sample messages must all trigger -----------
const digitalArrest = scanText(
  'Namaste, main CBI officer bol raha hoon. Aapka parcel customs mein pakda gaya hai jisme illegal items mile hain. Turant is video call pe bane rahiye warna arrest warrant nikalega.'
);
assert.ok(digitalArrest.matchedCategories.some((m) => m.id === 'digital_arrest'), 'digital arrest sample must match');
assert.equal(digitalArrest.highestSeverity, 'high');

const lottery = scanText(
  'Congratulations! You have won Rs 25,00,000 in KBC lucky draw. To claim your prize send Rs 5000 processing fee to winner.claim@okaxis'
);
assert.ok(lottery.matchedCategories.some((m) => m.id === 'lottery_scam'), 'lottery sample must match');
assert.deepEqual(lottery.upiIds, ['winner.claim@okaxis'], 'UPI id must be extracted');

const upiScam = scanText(
  "I've sent you Rs 500 as a refund on UPI - just approve the request and enter your UPI PIN to receive it."
);
assert.ok(upiScam.matchedCategories.some((m) => m.id === 'upi_collect_scam'), 'UPI PIN sample must match');

const kyc = scanText('Your bank account will be suspended in 24 hours. Update your KYC now: http://sbi-kyc-verify.xyz/update');
assert.ok(kyc.matchedCategories.some((m) => m.id === 'kyc_scam'), 'KYC sample must match');
assert.deepEqual(kyc.urls, ['http://sbi-kyc-verify.xyz/update'], 'URL must be extracted');

const phone = scanText('Call me at 9876543210 or +91 98765 43211');
assert.ok(phone.phoneNumbers.includes('9876543210'), 'bare 10-digit mobile must be extracted');

const benign = scanText('Dinner at 8 tonight? Bring the badminton racket.');
assert.equal(benign.matchedCategories.length, 0, 'benign text must not match any category');
assert.equal(benign.highestSeverity, 'none');

// --- analyzeUrl: each heuristic and the score threshold ------------------
const phishy = analyzeUrl('http://sbi-kyc-verify.xyz/update');
assert.equal(phishy.brandImpersonation, 'sbi');
assert.ok(phishy.suspiciousTld, '.xyz must be flagged');
assert.ok(phishy.riskScore >= 50, 'brand + bad TLD must cross the fallback escalation threshold');

assert.ok(analyzeUrl('https://bit.ly/3xYz').isShortener, 'shortener must be flagged');
assert.ok(analyzeUrl('http://192.168.4.21/login').isIpAddress, 'IP-literal host must be flagged');
assert.equal(analyzeUrl('https://www.sbi.co.in/netbanking').brandImpersonation, null, 'official SBI domain must not be flagged');
assert.equal(analyzeUrl('http://::::').riskScore, 40, 'unparsable URL is itself a mild signal');
assert.ok(analyzeUrl('http://secure.login.verify.sbi-alert.top/a').excessiveSubdomains, 'deep subdomain chains must be flagged');

// --- regression corpus: missed scams and false alarms found in review -------
for (const [category, text] of CORPUS_SCAMS) {
  const ids = scanText(text).matchedCategories.map((m) => m.id);
  assert.ok(ids.includes(category), `expected ${category} for "${text}", got [${ids}]`);
}
for (const text of CORPUS_LEGIT) {
  const ids = scanText(text).matchedCategories.map((m) => m.id);
  assert.deepEqual(ids, [], `legitimate message must not match: "${text}"`);
}
for (const url of RISKY_URLS) assert.ok(analyzeUrl(url).riskScore >= 50, `must be high risk: ${url}`);
for (const url of SAFE_URLS) assert.equal(analyzeUrl(url).riskScore, 0, `must not be flagged: ${url}`);

assert.deepEqual(scanText('see https://sbi-x.xyz/a. and (www.foo.top)').urls, ['https://sbi-x.xyz/a', 'www.foo.top']);
assert.deepEqual(scanText('pay at indiapost-track.top today').urls, ['indiapost-track.top'], 'bare domains are links');
assert.deepEqual(scanText('mail john@example.com or john@sbi.co.in').urls, [], 'e-mail addresses are not links');
assert.deepEqual(scanText('mail john@sbi.co.in').upiIds, [], 'e-mail addresses are not UPI ids');
assert.deepEqual(scanText('a/c 123456789012345 txn 98765432109876').phoneNumbers, [], 'no numbers cut out of longer ones');

// --- offline fallback verdict -----------------------------------------------
const preScanOf = (text: string) => {
  const scan = scanText(text);
  return { ...scan, matchedCategories: scan.matchedCategories.map((m) => m.id), urls: scan.urls.map(analyzeUrl) };
};
const unread = fallbackVerdict(preScanOf(''), { hasImage: true });
assert.equal(unread.verdict, 'SUSPICIOUS', 'a screenshot nobody could read must never be LIKELY_SAFE');
assert.equal(unread.confidence, 0);
const hindiText = 'आपका बैंक खाता बंद हो जाएगा। तुरंत KYC अपडेट करें';
const hindi = fallbackVerdict(preScanOf(hindiText), { text: hindiText });
assert.equal(hindi.language, 'hi', 'script decides the reply language');
assert.ok(hindi.redFlags[0].startsWith('Fake KYC'), 'red flags are readable labels, not ids');
assert.equal(fallbackVerdict(preScanOf(hindiText), { text: hindiText, preferredLanguage: 'Tamil' }).language, 'ta');
assert.equal(fallbackVerdict(preScanOf('hi'), { preferredLanguage: 'constructor' }).language, 'en');
assert.ok(fallbackVerdict(preScanOf('digital arrest'), { helpline: '155260' }).recommendedAction.includes('155260'));

const signals = extractSignals('Pay to winner@okaxis or call 9876543210, then open http://sbi-kyc-verify.xyz/u');
assert.deepEqual(signals.upiIds, ['winner@okaxis']);
assert.equal(signals.links[0].host, 'sbi-kyc-verify.xyz');
assert.equal(signals.links[0].risk, 'high');
assert.ok(signals.links[0].reasons.length >= 2);

const draft = buildComplaint({ ...EMPTY_COMPLAINT, amount: '5000', when: '2026-01-02T10:30' });
assert.ok(draft.includes('Amount lost (Rs): 5000'));
assert.ok(draft.includes('Date and time of incident: 2026-01-02 10:30'));
assert.ok(draft.includes('Transaction / UTR number: (not known)'));
assert.equal(verdictText('hi').SCAM, 'धोखा');
assert.equal(verdictText('__proto__').SCAM, 'SCAM', 'unknown language codes fall back to English');

// --- rateLimit: window boundary and key isolation -------------------------
for (let i = 0; i < 5; i++) assert.ok(rateLimit('t:a', 5), `call ${i + 1}/5 must pass`);
assert.equal(rateLimit('t:a', 5), false, 'call 6/5 must be blocked');
assert.ok(rateLimit('t:b', 5), 'a different key must have its own window');

// --- extension rule engine: parity with the web app's copy -----------------
// extension/detection.js is a hand-synced port of patterns.ts/urlAnalysis.ts;
// this is the tripwire that catches the two drifting apart.
const extSource = readFileSync(new URL('../extension/detection.js', import.meta.url), 'utf-8');
const ExtDetect = new Function(`${extSource}; return globalThis.SanketDetect;`)();

const PARITY_TEXTS = [
  'Namaste, main CBI officer bol raha hoon. Aapka parcel customs mein pakda gaya hai. Turant video call pe bane rahiye warna arrest warrant nikalega.',
  'Congratulations! You have won Rs 25,00,000 in KBC lucky draw. Send Rs 5000 fee to winner.claim@okaxis',
  'Update your KYC now: http://sbi-kyc-verify.xyz/update or account suspended in 24 hours',
  'Dinner at 8 tonight? Bring the badminton racket.',
  'Instant loan approved! Work from home, daily income Rs 5000. Registration fee Rs 99.',
];
assert.deepEqual(
  ExtDetect.SCAM_PATTERNS.map((p: { id: string; severity: string; patterns: RegExp[] }) => [p.id, p.severity, p.patterns.map(String)]),
  SCAM_PATTERNS.map((p) => [p.id, p.severity, p.patterns.map(String)]),
  'extension patterns must be identical to the web app patterns'
);
for (const text of [...PARITY_TEXTS, ...CORPUS_SCAMS.map(([, t]) => t), ...CORPUS_LEGIT]) {
  const ours = scanText(text);
  const theirs = ExtDetect.scanText(text);
  assert.deepEqual(
    theirs.matchedCategories.map((m: { id: string }) => m.id),
    ours.matchedCategories.map((m) => m.id),
    `extension scanText must match web app for: ${text.slice(0, 40)}…`
  );
  assert.equal(theirs.highestSeverity, ours.highestSeverity);
  assert.deepEqual(theirs.urls, ours.urls);
  assert.equal(ExtDetect.localVerdict(text).verdict, fallbackVerdict(preScanOf(text)).verdict, `verdict parity: ${text}`);
}
const PARITY_URLS = ['http://sbi-kyc-verify.xyz/update', 'https://bit.ly/3xYz', 'http://192.168.4.21/login', 'https://www.sbi.co.in/netbanking', 'http://::::', ...RISKY_URLS, ...SAFE_URLS];
for (const url of PARITY_URLS) {
  assert.deepEqual(ExtDetect.analyzeUrl(url), analyzeUrl(url), `extension analyzeUrl must match web app for ${url}`);
}

// extension-only helpers
assert.equal(ExtDetect.localVerdict(PARITY_TEXTS[2]).verdict, 'SCAM', 'high severity + risky URL must be SCAM offline');
assert.equal(ExtDetect.localVerdict(PARITY_TEXTS[1]).verdict, 'SUSPICIOUS', 'medium severity must escalate offline');
assert.equal(ExtDetect.localVerdict(PARITY_TEXTS[3]).verdict, 'LIKELY_SAFE', 'benign text must stay safe offline');

const highSignal = ExtDetect.pageSignal(ExtDetect.scanText(PARITY_TEXTS[0]), 0);
assert.equal(highSignal.level, 'high');
assert.ok(highSignal.showBanner, 'high severity page must show the banner');
const singleMedium = ExtDetect.pageSignal(ExtDetect.scanText('congratulations you won a lucky draw'), 0);
assert.equal(singleMedium.level, 'medium');
assert.ok(!singleMedium.showBanner, 'a single medium match must be badge-only (news articles about scams)');
const corroborated = ExtDetect.pageSignal(ExtDetect.scanText('congratulations you won a lucky draw'), 2);
assert.ok(corroborated.showBanner, 'medium match + risky links must show the banner');
assert.equal(ExtDetect.pageSignal(ExtDetect.scanText(PARITY_TEXTS[3]), 0).level, 'none');

assert.equal(ExtDetect.pageSignal(ExtDetect.scanText('Download app-release.apk'), 0).showBanner, false, 'an .apk name alone is badge-only');

// manifest sanity: valid JSON and every referenced file exists
const manifest = JSON.parse(readFileSync(new URL('../extension/manifest.json', import.meta.url), 'utf-8'));
assert.equal(manifest.manifest_version, 3);
const referenced = [
  manifest.background.service_worker,
  ...manifest.content_scripts.flatMap((c: { js: string[]; css: string[] }) => [...c.js, ...c.css]),
  manifest.action.default_popup,
  manifest.options_page,
  ...Object.values(manifest.icons as Record<string, string>),
];
for (const file of referenced) {
  readFileSync(new URL(`../extension/${file}`, import.meta.url)); // throws if missing
}

console.log('selfcheck: all assertions passed');
