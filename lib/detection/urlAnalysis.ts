import type { UrlSignal } from '../types';

const SHORTENER_DOMAINS = new Set([
  'bit.ly', 'tinyurl.com', 'cutt.ly', 'is.gd', 't.co', 'rebrand.ly',
  'shorturl.at', 'rb.gy', 'lnkd.in', 'buff.ly', 'ow.ly', 'tiny.cc',
]);

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.club', '.online', '.live', '.icu', '.buzz', '.rest', '.fit', '.cyou', '.gq', '.tk', '.sbs', '.cfd', '.click'];

// Brands most commonly impersonated in Indian scam links. This is a fast
// heuristic, not a threat-intel feed - see README "Roadmap" for wiring in
// something like Google Safe Browsing for a real deny-list.
const IMPERSONATED_BRANDS = [
  'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'indiapost', 'fedex', 'dhl',
  'paytm', 'phonepe', 'googlepay', 'gpay', 'upi', 'rbi', 'npci', 'irctc',
  'amazon', 'flipkart', 'lic', 'incometax',
];

// Real domains of those brands. A host equal to, or a subdomain of, one of
// these is never "impersonation".
const OFFICIAL_DOMAINS = [
  'sbi.co.in', 'onlinesbi.sbi', 'onlinesbi.com', 'sbi', 'sbicard.com', 'sbilife.co.in', 'sbimf.com',
  'hdfcbank.com', 'hdfc.com', 'hdfclife.com', 'hdfcergo.com', 'hdfcsec.com', 'hdfcfund.com',
  'icicibank.com', 'icicidirect.com', 'iciciprulife.com', 'icicilombard.com',
  'axisbank.com', 'axis.com', 'axisbank.co.in', 'kotak.com', 'indiapost.gov.in', 'fedex.com', 'dhl.com',
  'paytm.com', 'paytm.in', 'phonepe.com', 'gpay.app', 'googlepay.com', 'upi.com', 'rbi.org.in', 'npci.org.in',
  'irctc.co.in', 'irctc.com', 'amazon.com', 'amazon.in', 'amazonaws.com', 'amazonpay.in',
  'flipkart.com', 'licindia.in', 'licdn.com', 'incometax.gov.in', 'incometaxindia.gov.in',
];

// Words phishing domains bolt onto a brand name ("sbi-kyc", "hdfcrewards").
const LURE_WORDS = [
  'kyc', 'verify', 'update', 'reward', 'rewards', 'secure', 'login', 'help', 'care', 'support',
  'refund', 'offer', 'bank', 'netbanking', 'online', 'pay', 'card', 'points', 'alert', 'yono', 'track',
];

// Short brand strings occur inside ordinary words (pub-lic, c-upi-d, tu-rbi-ne,
// pr-axis), so they must stand alone or sit next to a lure word.
const SHORT_BRANDS = new Set(['sbi', 'upi', 'rbi', 'lic', 'axis', 'dhl']);

function safeParseHost(rawUrl: string): { host: string; path: string; hasUserInfo: boolean } | null {
  try {
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(rawUrl) ? rawUrl : `http://${rawUrl}`;
    const u = new URL(withScheme);
    return { host: u.hostname.toLowerCase().replace(/\.$/, ''), path: u.pathname.toLowerCase(), hasUserInfo: !!u.username };
  } catch {
    return null;
  }
}

function isIpAddress(host: string): boolean {
  return /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) || host.startsWith('[');
}

function isOfficial(host: string): boolean {
  return OFFICIAL_DOMAINS.some((d) => host === d || host.endsWith(`.${d}`));
}

function detectBrandImpersonation(host: string): string | null {
  if (isOfficial(host)) return null;
  const labels = host.split('.');
  const tokens = labels.slice(0, -1).join('.').split(/[.-]/);
  for (const brand of IMPERSONATED_BRANDS) {
    const hit = tokens.some((token) => {
      if (!SHORT_BRANDS.has(brand)) return token.includes(brand);
      if (token === brand) return true;
      const rest = token.startsWith(brand) ? token.slice(brand.length) : token.endsWith(brand) ? token.slice(0, -brand.length) : '';
      return LURE_WORDS.includes(rest);
    });
    if (hit) return brand;
  }
  return null;
}

export function analyzeUrl(rawUrl: string): UrlSignal {
  const parsed = safeParseHost(rawUrl);
  if (!parsed) {
    return {
      url: rawUrl,
      isShortener: false,
      suspiciousTld: false,
      isIpAddress: false,
      brandImpersonation: null,
      excessiveSubdomains: false,
      lureWords: false,
      disguised: false,
      apkDownload: false,
      riskScore: 40, // an unparsable "URL" is itself a mild signal
    };
  }

  const { host, path, hasUserInfo } = parsed;
  const isShortener = SHORTENER_DOMAINS.has(host.replace(/^www\./, ''));
  const suspiciousTld = SUSPICIOUS_TLDS.some((tld) => host.endsWith(tld));
  const ip = isIpAddress(host);
  const brand = detectBrandImpersonation(host);
  const subdomainCount = host.split('.').length - 2;
  const excessiveSubdomains = !isOfficial(host) && subdomainCount >= 3;
  const lureWords = !!brand && LURE_WORDS.some((w) => w !== 'bank' && w !== 'pay' && host.includes(w));
  // "paytm.com@evil.com" and punycode look-alikes show one name, open another.
  const disguised = hasUserInfo || host.split('.').some((label) => label.startsWith('xn--'));
  const apkDownload = path.endsWith('.apk') || host.endsWith('.apk');

  let riskScore = 0;
  if (isShortener) riskScore += 25;
  if (suspiciousTld) riskScore += 25;
  if (ip) riskScore += 35;
  if (brand) riskScore += 40;
  if (excessiveSubdomains) riskScore += 15;
  if (lureWords) riskScore += 15;
  if (disguised) riskScore += 50;
  if (apkDownload) riskScore += 50;
  riskScore = Math.min(100, riskScore);

  return {
    url: rawUrl,
    isShortener,
    suspiciousTld,
    isIpAddress: ip,
    brandImpersonation: brand,
    excessiveSubdomains,
    lureWords,
    disguised,
    apkDownload,
    riskScore,
  };
}

export function analyzeUrls(urls: string[]): UrlSignal[] {
  return urls.map(analyzeUrl);
}
