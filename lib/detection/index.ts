import { scanText } from './patterns';
import { analyzeUrls } from './urlAnalysis';
import { analyzeWithLLM } from './llmAnalyzer';
import { fallbackVerdict } from './fallback';
import { extractSignals } from './signals';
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
    result = fallbackVerdict(preScan, {
      text: input.text,
      preferredLanguage: input.preferredLanguage,
      hasImage: !!input.imageBase64,
      helpline: process.env.CYBER_HELPLINE_NUMBER || undefined,
      portal: process.env.CYBERCRIME_PORTAL_URL || undefined,
    });
  }
  result.signals = extractSignals(input.text);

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
