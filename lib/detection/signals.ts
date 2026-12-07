// Plain-language breakdown of the concrete things inside a message (links,
// UPI ids, phone numbers). Pure string work: links are never fetched, so a
// forwarded URL can't make the server call anywhere.
import { scanText } from './patterns.ts';
import { analyzeUrl } from './urlAnalysis.ts';
import type { MessageSignals, UrlSignal } from '../types';

function hostOf(url: string): string {
  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `http://${url}`).hostname;
  } catch {
    return url;
  }
}

export function linkReasons(s: UrlSignal): string[] {
  return [
    s.brandImpersonation && `Uses the name "${s.brandImpersonation}" but is not that company's known website`,
    s.disguised && 'Written to look like a different website from the one it opens',
    s.apkDownload && 'Downloads an app file (APK) outside the Play Store',
    s.isIpAddress && 'A bare number address instead of a website name',
    s.isShortener && 'Shortened link that hides where it goes',
    s.suspiciousTld && 'Website ending often used in scams',
    s.lureWords && 'Adds words like "KYC", "verify" or "reward" to look official',
    s.excessiveSubdomains && 'Unusually long chain of names',
  ].filter((r): r is string => !!r);
}

export function extractSignals(text: string): MessageSignals {
  const scan = scanText(text);
  return {
    links: scan.urls.slice(0, 5).map((url) => {
      const s = analyzeUrl(url);
      return {
        url,
        host: hostOf(url),
        risk: s.riskScore >= 50 ? 'high' : s.riskScore > 0 ? 'medium' : 'none',
        reasons: linkReasons(s),
      };
    }),
    upiIds: scan.upiIds.slice(0, 5),
    phoneNumbers: scan.phoneNumbers.slice(0, 5),
  };
}
