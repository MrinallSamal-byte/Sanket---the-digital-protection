export type Verdict = 'SCAM' | 'SUSPICIOUS' | 'LIKELY_SAFE';

export type Channel = 'whatsapp' | 'sms' | 'web';

export interface UrlSignal {
  url: string;
  isShortener: boolean;
  suspiciousTld: boolean;
  isIpAddress: boolean;
  brandImpersonation: string | null;
  excessiveSubdomains: boolean;
  /** brand name combined with words like "kyc" / "verify" / "reward" */
  lureWords: boolean;
  /** "user@host" or punycode tricks that hide the real destination */
  disguised: boolean;
  apkDownload: boolean;
  /** 0-100 heuristic only - not a threat-intel verdict by itself. */
  riskScore: number;
}

export interface PreScanResult {
  matchedCategories: string[];
  urls: UrlSignal[];
  phoneNumbers: string[];
  upiIds: string[];
  highestSeverity: 'high' | 'medium' | 'low' | 'none';
}

export interface AnalysisResult {
  verdict: Verdict;
  /** 0-100 */
  confidence: number;
  category: string | null;
  categoryLabel: string | null;
  /** Best-effort ISO 639-1 code, e.g. "hi", "or", "en" */
  language: string;
  explanation: string;
  redFlags: string[];
  recommendedAction: string;
  /** true when the LLM call failed and this came from the rule-based fallback */
  usedFallback: boolean;
  /** which engine produced the verdict: anthropic | gemini | groq | openrouter | rules */
  provider?: string;
  /** links / UPI ids / numbers found in the submitted text */
  signals?: MessageSignals;
}

export interface MessageSignals {
  links: { url: string; host: string; risk: 'high' | 'medium' | 'none'; reasons: string[] }[];
  upiIds: string[];
  phoneNumbers: string[];
}

export interface DetectInput {
  text: string;
  imageBase64?: string;
  imageMediaType?: string;
  /** e.g. "Hindi", "Odia" - overrides auto language matching when set */
  preferredLanguage?: string;
  channel: Channel;
  /** Phone number or session id. Only ever stored as a salted hash - see lib/logger.ts */
  identifier?: string;
}
