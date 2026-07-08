import { scanText } from './patterns';
import { analyzeUrls } from './urlAnalysis';
import { analyzeWithLLM } from './llmAnalyzer';
import { logInteraction } from '../logger';
import type { AnalysisResult, DetectInput, PreScanResult } from '../types';

function buildPreScan(text: string): PreScanResult {
  const scan = scanText(text);
  return {
    matchedCategories: scan.matchedCategories.map((m) => m.id),
    urls: analyzeUrls(scan.urls),
    phoneNumbers: scan.phoneNumbers,
    upiIds: scan.upiIds,
    highestSeverity: scan.highestSeverity,
  };
}

/**
 * Used only if the LLM call throws (missing key, network error, rate
 * limit). Keeps the product functional and honest about degraded mode
 * rather than returning a hard error to someone who may be mid-scam.
 */
function fallbackVerdict(preScan: PreScanResult): AnalysisResult {
  const hasHighRiskUrl = preScan.urls.some((u) => u.riskScore >= 50);
  const severity = preScan.highestSeverity;

  let verdict: AnalysisResult['verdict'] = 'LIKELY_SAFE';
  let confidence = 55;
  // Any medium+ pattern match escalates: with no LLM to overrule the rules,
  // telling someone their matched lottery/job/KYC message "looks ok" is the
  // one failure this product must never have. Low-severity patterns are too
  // loose to escalate on alone (e.g. any mention of "customer care number").
  if (severity === 'high' || severity === 'medium' || hasHighRiskUrl) {
    verdict = 'SUSPICIOUS';
    confidence = 60;
  }
  if (severity === 'high' && hasHighRiskUrl) {
    verdict = 'SCAM';
    confidence = 65;
  }

  return {
    verdict,
    confidence,
    category: preScan.matchedCategories[0] ?? null,
    categoryLabel: preScan.matchedCategories[0] ?? null,
    language: 'en',
    explanation:
      verdict === 'LIKELY_SAFE'
        ? 'The automated checker is temporarily unavailable, and this message did not trigger any known scam patterns. Still, if it asks for money, OTPs, or personal details, verify independently before acting.'
        : 'The automated checker is temporarily unavailable, but this message matches patterns commonly seen in Indian scams. Treat it with caution: do not click links, share OTPs/PINs, or send money until you can verify it independently.',
    redFlags: preScan.matchedCategories,
    recommendedAction: 'If you already lost money or shared an OTP/PIN, call 1930 immediately or file at cybercrime.gov.in.',
    usedFallback: true,
    provider: 'rules',
  };
}

export async function detectScam(input: DetectInput): Promise<AnalysisResult> {
  const preScan = buildPreScan(input.text);

  let result: AnalysisResult;
  try {
    result = await analyzeWithLLM(input.text, preScan, {
      imageBase64: input.imageBase64,
      imageMediaType: input.imageMediaType,
      preferredLanguage: input.preferredLanguage,
    });
  } catch (err) {
    console.error('[sanket] LLM analysis failed, using rule-based fallback:', err);
    result = fallbackVerdict(preScan);
  }

  logInteraction({
    channel: input.channel,
    verdict: result.verdict,
    category: result.category,
    usedFallback: result.usedFallback,
    provider: result.provider,
    identifier: input.identifier,
  });

  return result;
}

export { buildPreScan };
