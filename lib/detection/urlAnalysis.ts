import type { UrlSignal } from '../types';

const SHORTENER_DOMAINS = new Set([
  'bit.ly', 'tinyurl.com', 'cutt.ly', 'is.gd', 't.co', 'rebrand.ly',
  'shorturl.at', 'rb.gy', 'lnkd.in', 'buff.ly', 'ow.ly', 'tiny.cc',
]);

const SUSPICIOUS_TLDS = ['.xyz', '.top', '.club', '.online', '.live', '.icu', '.buzz', '.rest', '.fit', '.cyou', '.gq', '.tk'];

// Brands most commonly impersonated in Indian scam links. This is a fast
// heuristic, not a threat-intel feed - see README "Roadmap" for wiring in
// something like Google Safe Browsing for a real deny-list.
const IMPERSONATED_BRANDS = [
  'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'indiapost', 'fedex', 'dhl',
  'paytm', 'phonepe', 'googlepay', 'gpay', 'upi', 'rbi', 'npci', 'irctc',
  'amazon', 'flipkart', 'lic', 'incometax',
];

function safeParseHost(rawUrl: string): { host: string } | null {
  try {
    const withScheme = rawUrl.startsWith('http') ? rawUrl : `http://${rawUrl}`;
    const u = new URL(withScheme);
    return { host: u.hostname.toLowerCase() };
  } catch {
    return null;
  }
}

function isIpAddress(host: string): boolean {
  return /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
}

function detectBrandImpersonation(host: string): string | null {
  const bareHost = host.replace(/^www\./, '');
  const registrable = bareHost.split('.').slice(0, -1).join('.') || bareHost;
  for (const brand of IMPERSONATED_BRANDS) {
    const looksOfficial =
      bareHost === `${brand}.com` ||
      bareHost === `${brand}.co.in` ||
      bareHost === `${brand}.in` ||
      bareHost === `${brand}.gov.in`;
    if (looksOfficial) continue;
    if (registrable.includes(brand)) return brand;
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
      riskScore: 40, // an unparsable "URL" is itself a mild signal
    };
  }

  const { host } = parsed;
  const isShortener = SHORTENER_DOMAINS.has(host.replace(/^www\./, ''));
  const suspiciousTld = SUSPICIOUS_TLDS.some((tld) => host.endsWith(tld));
  const ip = isIpAddress(host);
  const brand = detectBrandImpersonation(host);
  const subdomainCount = host.split('.').length - 2;
  const excessiveSubdomains = subdomainCount >= 3;

  let riskScore = 0;
  if (isShortener) riskScore += 25;
  if (suspiciousTld) riskScore += 25;
  if (ip) riskScore += 35;
  if (brand) riskScore += 40;
  if (excessiveSubdomains) riskScore += 15;
  riskScore = Math.min(100, riskScore);

  return {
    url: rawUrl,
    isShortener,
    suspiciousTld,
    isIpAddress: ip,
    brandImpersonation: brand,
    excessiveSubdomains,
    riskScore,
  };
}

export function analyzeUrls(urls: string[]): UrlSignal[] {
  return urls.map(analyzeUrl);
}
