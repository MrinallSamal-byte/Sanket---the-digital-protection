// Sanket rule engine for the browser extension - fully offline, no network.
//
// KEEP IN SYNC with lib/detection/patterns.ts and lib/detection/urlAnalysis.ts:
// the web app is the source of truth, and test/selfcheck.mts asserts parity
// between the two copies on the shared sample set.
// ponytail: a duplicated file + parity test beats a bundler pipeline for one
// rarely-changing module; add a build step only if these start diverging often.
(function () {
  'use strict';

  const SCAM_PATTERNS = [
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

  function scanText(text) {
    const matched = [];
    for (const p of SCAM_PATTERNS) {
      if (p.patterns.some((r) => r.test(text))) {
        matched.push({ id: p.id, label: p.label, severity: p.severity });
      }
    }
    const order = { high: 3, medium: 2, low: 1 };
    const highestSeverity = matched.reduce((acc, m) => {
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

  const SHORTENER_DOMAINS = new Set([
    'bit.ly', 'tinyurl.com', 'cutt.ly', 'is.gd', 't.co', 'rebrand.ly',
    'shorturl.at', 'rb.gy', 'lnkd.in', 'buff.ly', 'ow.ly', 'tiny.cc',
  ]);
  const SUSPICIOUS_TLDS = ['.xyz', '.top', '.club', '.online', '.live', '.icu', '.buzz', '.rest', '.fit', '.cyou', '.gq', '.tk'];
  const IMPERSONATED_BRANDS = [
    'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'indiapost', 'fedex', 'dhl',
    'paytm', 'phonepe', 'googlepay', 'gpay', 'upi', 'rbi', 'npci', 'irctc',
    'amazon', 'flipkart', 'lic', 'incometax',
  ];

  function analyzeUrl(rawUrl) {
    let host;
    try {
      host = new URL(rawUrl.startsWith('http') ? rawUrl : 'http://' + rawUrl).hostname.toLowerCase();
    } catch {
      return {
        url: rawUrl, isShortener: false, suspiciousTld: false, isIpAddress: false,
        brandImpersonation: null, excessiveSubdomains: false, riskScore: 40,
      };
    }
    const bareHost = host.replace(/^www\./, '');
    const isShortener = SHORTENER_DOMAINS.has(bareHost);
    const suspiciousTld = SUSPICIOUS_TLDS.some((tld) => host.endsWith(tld));
    const isIpAddress = /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host);
    let brandImpersonation = null;
    const registrable = bareHost.split('.').slice(0, -1).join('.') || bareHost;
    for (const brand of IMPERSONATED_BRANDS) {
      const looksOfficial =
        bareHost === brand + '.com' || bareHost === brand + '.co.in' ||
        bareHost === brand + '.in' || bareHost === brand + '.gov.in';
      if (looksOfficial) continue;
      if (registrable.includes(brand)) { brandImpersonation = brand; break; }
    }
    const excessiveSubdomains = host.split('.').length - 2 >= 3;

    let riskScore = 0;
    if (isShortener) riskScore += 25;
    if (suspiciousTld) riskScore += 25;
    if (isIpAddress) riskScore += 35;
    if (brandImpersonation) riskScore += 40;
    if (excessiveSubdomains) riskScore += 15;
    riskScore = Math.min(100, riskScore);

    return { url: rawUrl, isShortener, suspiciousTld, isIpAddress, brandImpersonation, excessiveSubdomains, riskScore };
  }

  // Offline verdict, mirroring the web app's rule-based fallback tiers.
  function localVerdict(text) {
    const scan = scanText(text);
    const urls = scan.urls.map(analyzeUrl);
    const hasHighRiskUrl = urls.some((u) => u.riskScore >= 50);
    const severity = scan.highestSeverity;

    let verdict = 'LIKELY_SAFE';
    let confidence = 55;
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
      category: scan.matchedCategories.length ? scan.matchedCategories[0].id : null,
      categoryLabel: scan.matchedCategories.length ? scan.matchedCategories[0].label : null,
      language: 'en',
      explanation:
        verdict === 'LIKELY_SAFE'
          ? 'This text did not trigger any known scam patterns. Still, if it asks for money, OTPs, or personal details, verify independently before acting.'
          : 'This text matches patterns commonly seen in Indian scams. Treat it with caution: do not click links, share OTPs/PINs, or send money until you can verify it independently.',
      redFlags: scan.matchedCategories.map((m) => m.label).slice(0, 5),
      recommendedAction:
        'If you already lost money or shared an OTP/PIN, call 1930 immediately or file at cybercrime.gov.in.',
      usedFallback: true,
    };
  }

  // Decides what the content script shows for a whole page. A single medium
  // match on a page is badge-only: news articles ABOUT scams legitimately
  // contain this vocabulary, so the banner needs corroborating signals.
  // ponytail: wording + dismissal is the honest fix for that false positive;
  // a domain allowlist would be whack-a-mole.
  function pageSignal(scan, riskyLinkCount) {
    const categories = scan.matchedCategories.filter((m) => m.severity !== 'low');
    const hasHigh = categories.some((m) => m.severity === 'high');
    const signalCount = categories.length + (riskyLinkCount > 0 ? 1 : 0);
    let level = 'none';
    if (hasHigh) level = 'high';
    else if (signalCount > 0) level = 'medium';
    return {
      level,
      showBanner: level === 'high' || (level === 'medium' && signalCount >= 2),
      categories,
      riskyLinkCount,
    };
  }

  globalThis.SanketDetect = { SCAM_PATTERNS, scanText, analyzeUrl, localVerdict, pageSignal };
})();
