export interface ScamPattern {
  id: string;
  label: string;
  severity: 'high' | 'medium' | 'low';
  patterns: RegExp[];
}

/**
 * Signatures for the scam patterns most common in India right now (digital
 * arrest, courier/customs, UPI collect-request, fake KYC, investment/task
 * scams, etc). This is a fast, fully offline first pass - it exists to:
 *
 *   1. Hand the LLM reasoning layer (see llmAnalyzer.ts) concrete, named
 *      signals to reason over instead of raw text alone.
 *   2. Provide a sane rule-based verdict if the LLM call fails.
 *
 * It is deliberately over-inclusive: a match here is a SIGNAL, not a
 * verdict. The LLM layer makes the final call.
 *
 * Verified against sample messages in English and Hindi/English code-mixed
 * text before being wired into the app - see the project's dev notes.
 */
export const SCAM_PATTERNS: ScamPattern[] = [
  {
    id: 'digital_arrest',
    label: 'Digital arrest / fake law-enforcement video call',
    severity: 'high',
    patterns: [
      /digital\s*arrest/i,
      /\bcbi\b.{0,15}(officer|inspector|department)/i,
      /narcotics?.{0,20}(department|bureau|parcel)/i,
      /video\s*call.{0,30}(police|cbi|customs|ed\b|enforcement directorate)/i,
      /arrest\s*warrant/i,
      /aadhaar.{0,30}(suspend|block|link.{0,15}crime|money launder)/i,
      /skype.{0,20}(police|officer|cbi)/i,
      /money\s*laundering.{0,30}(your name|your account)/i,
    ],
  },
  {
    id: 'courier_scam',
    label: 'Fake courier / customs parcel scam',
    severity: 'high',
    patterns: [
      /parcel.{0,30}(customs|seized|illegal|drugs|passport|detained)/i,
      /(fedex|dhl|india post|blue ?dart|speed ?post).{0,40}(customs|seized|hold|illegal)/i,
      /courier.{0,20}(stuck|hold|verify|customs)/i,
      /pay.{0,20}(customs duty|clearance fee)/i,
    ],
  },
  {
    id: 'upi_collect_scam',
    label: 'UPI collect-request / fake refund scam',
    severity: 'high',
    patterns: [
      /collect\s*request/i,
      /payment\s*request/i,
      /approve.{0,25}(to\s*)?(receive|refund|get)/i,
      /(enter|share|input).{0,15}(your\s*)?upi\s*pin.{0,35}(refund|receive|cashback|reward|get)/i,
      /(refund|receive|cashback|reward).{0,35}(enter|share|input).{0,15}(your\s*)?upi\s*pin/i,
    ],
  },
  {
    id: 'kyc_scam',
    label: 'Fake KYC update / account block threat',
    severity: 'high',
    patterns: [
      /kyc.{0,20}(update|expire|suspend|pending)/i,
      /account.{0,15}(block|suspend|freeze|deactivat).{0,30}(today|24\s*hours|immediately|hours)/i,
      /pan\s*card.{0,20}link/i,
      /(click|tap).{0,15}link.{0,20}(update|verify|complete)\s*kyc/i,
    ],
  },
  {
    id: 'loan_app_scam',
    label: 'Instant loan app / harassment lending',
    severity: 'medium',
    patterns: [/instant\s*loan/i, /loan\s*app/i, /pre[- ]?approved\s*loan/i],
  },
  {
    id: 'job_scam',
    label: 'Fake job / work-from-home advance-fee scam',
    severity: 'medium',
    patterns: [
      /work\s*from\s*home/i,
      /part[- ]?time\s*job/i,
      /daily\s*(income|earning|payout)/i,
      /telegram.{0,20}(job|task|group)/i,
      /(like|subscribe|share).{0,20}(and earn|get paid|earn money)/i,
      /registration\s*fee/i,
    ],
  },
  {
    id: 'investment_scam',
    label: 'Fake investment / trading / crypto scheme',
    severity: 'high',
    patterns: [
      /guaranteed\s*(returns?|profit)/i,
      /stock\s*tips?.{0,25}(whatsapp|telegram)\s*group/i,
      /double\s*your\s*money/i,
      /crypto.{0,20}(invest|guaranteed|double)/i,
      /trading\s*(mentor|expert|guru).{0,25}(telegram|whatsapp)/i,
    ],
  },
  {
    id: 'lottery_scam',
    label: 'Lottery / lucky draw / prize scam',
    severity: 'medium',
    patterns: [
      /congratulations.{0,30}(won|winner|selected)/i,
      /lucky\s*draw/i,
      /kbc.{0,15}(lottery|lucky draw|winner)/i,
      /claim\s*your\s*prize/i,
      /lottery.{0,20}(winner|claim)/i,
    ],
  },
  {
    id: 'electricity_scam',
    label: 'Fake electricity disconnection threat',
    severity: 'medium',
    patterns: [
      /electricity.{0,25}(disconnect|bill.{0,10}due|bill.{0,10}pending)/i,
      /power.{0,15}(cut|disconnect).{0,20}(today|tonight)/i,
      /update.{0,15}meter.{0,15}(number|details)/i,
    ],
  },
  {
    id: 'sextortion',
    label: 'Sextortion / video blackmail',
    severity: 'high',
    patterns: [
      /video\s*call.{0,25}(recorded|record)/i,
      /share.{0,25}(video|photos?).{0,25}(contacts|family|friends)/i,
      /pay.{0,20}or.{0,20}(leak|share|post|upload)/i,
    ],
  },
  {
    id: 'sim_swap_scam',
    label: 'Fake SIM / telecom re-KYC scam',
    severity: 'medium',
    patterns: [
      /sim.{0,15}(block|deactivate|expire|suspend)/i,
      /re[- ]?kyc.{0,15}sim/i,
      /dial.{0,10}\*\d[\d*#]+/i,
    ],
  },
  {
    id: 'fake_customer_care',
    label: 'Fake customer care / callback scam',
    severity: 'low',
    patterns: [/customer\s*care.{0,20}(number|call)/i, /refund.{0,20}call.{0,20}(this )?number/i],
  },
];

const URL_RX = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
const PHONE_RX = /(?:\+?91[\-\s]?)?[6-9]\d{9}\b/g;
const UPI_RX = /[a-zA-Z0-9.\-_]{2,256}@(ok[a-z]+|ybl|paytm|upi|ibl|axl|apl|hdfcbank|sbi)\b/gi;

export interface TextScanResult {
  matchedCategories: { id: string; label: string; severity: 'high' | 'medium' | 'low' }[];
  urls: string[];
  phoneNumbers: string[];
  upiIds: string[];
  highestSeverity: 'high' | 'medium' | 'low' | 'none';
}

export function scanText(text: string): TextScanResult {
  const matched: TextScanResult['matchedCategories'] = [];
  for (const p of SCAM_PATTERNS) {
    if (p.patterns.some((r) => r.test(text))) {
      matched.push({ id: p.id, label: p.label, severity: p.severity });
    }
  }

  const order = { high: 3, medium: 2, low: 1 } as const;
  const highestSeverity = matched.reduce<'high' | 'medium' | 'low' | 'none'>((acc, m) => {
    if (acc === 'none') return m.severity;
    return order[m.severity] > order[acc] ? m.severity : acc;
  }, 'none');

  return {
    matchedCategories: matched,
    urls: Array.from(new Set(text.match(URL_RX) || [])),
    phoneNumbers: Array.from(new Set(text.match(PHONE_RX) || [])),
    upiIds: Array.from(new Set(text.match(UPI_RX) || [])),
    highestSeverity,
  };
}
