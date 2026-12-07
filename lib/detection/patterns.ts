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
      /video\s*call.{0,30}(police|cbi|customs|\bed\b|enforcement directorate)/i,
      /arrest\s*warrant/i,
      /aadhaar.{0,30}(suspend|block|link.{0,15}crime|money launder)/i,
      /skype.{0,20}(police|officer|cbi)/i,
      /money\s*laundering.{0,30}(your name|your account)/i,
      /डिजिटल\s*(अरेस्ट|गिरफ्तार)/,
      /गिरफ्तारी\s*(का\s*)?वारंट/,
      /(सीबीआई|cbi|पुलिस|कस्टम).{0,40}(आपको.{0,15}गिरफ्तार|आपके\s*(खिलाफ|नाम).{0,20}वारंट)/i,
      /(aapko|aap\s*ko|apko).{0,30}giraftar|giraftari?\s*(ka\s*)?warrant/i,
    ],
  },
  {
    id: 'courier_scam',
    label: 'Fake courier / customs parcel scam',
    severity: 'high',
    patterns: [
      /parcel.{0,30}(customs|seized|illegal|drugs|passport|detained)/i,
      /(fedex|dhl|india\s*post|blue ?dart|speed ?post).{0,40}(customs|seized|on hold|held|illegal)/i,
      /(courier|parcel|package|shipment).{0,25}(stuck|on hold|held|returned).{0,80}(customs|pay\b|fee|charge|click|link|verify|police|https?:)/i,
      /courier.{0,20}(customs|verify)/i,
      /pay.{0,20}(customs duty|clearance fee)/i,
      /re-?delivery\s*(fee|charge)/i,
      /(पार्सल|कूरियर).{0,40}(कस्टम|जब्त|ड्रग्स|अवैध|पकड)/,
    ],
  },
  {
    id: 'upi_collect_scam',
    label: 'UPI collect-request / fake refund scam',
    severity: 'high',
    patterns: [
      /(collect|payment)\s*request.{0,60}(refund|cashback|reward|receive|to get|credit)/i,
      /(refund|cashback|reward|receive).{0,60}(collect|payment)\s*request/i,
      /(approve|accept).{0,40}(to\s*(receive|get)|refund|cashback)/i,
      /(?<!(never|not|n't)\s+((need|have|ask|asks|you|to|ever)\s+){0,4})(enter|share|input|put).{0,15}upi\s*pin.{0,35}(refund|receive|cashback|reward|get)/i,
      /(refund|receive|cashback|reward).{0,35}(?<!(never|not|n't)\s+((need|have|ask|asks|you|to|ever)\s+){0,4})(enter|share|input|put).{0,15}upi\s*pin/i,
      /scan.{0,20}qr.{0,30}(to\s*)?(receive|get).{0,20}(money|payment|refund|cash)/i,
      /(रिफंड|कैशबैक|पैसे?\s*पाने).{0,50}(upi|यूपीआई)\s*(pin|पिन)/i,
    ],
  },
  {
    id: 'kyc_scam',
    label: 'Fake KYC update / account block threat',
    severity: 'high',
    patterns: [
      /kyc.{0,20}(update|expire|suspend|pending)/i,
      /(update|complete|verify).{0,15}(your\s*)?kyc.{0,60}(block|suspend|freez|deactivat|https?:|link|today|immediately)/i,
      /account.{0,25}(block|suspend|freez|frozen|deactivat).{0,30}(today|24\s*hours|immediately|hours)/i,
      /account.{0,25}(has been|is|will be)\s*(block|suspend|frozen|deactivat).{0,80}(click|https?:|www\.|update|verify|kyc|\bpan\b)/i,
      /pan\s*card.{0,20}(link|update)/i,
      /(click|tap).{0,15}link.{0,20}(update|verify|complete)\s*kyc/i,
      /(खाता|अकाउंट).{0,30}(बंद|ब्लॉक|सस्पेंड).{0,60}(kyc|केवाईसी|पैन|लिंक|तुरंत|आज)/i,
      /(kyc|केवाईसी).{0,30}(अपडेट\s*करें|अपडेट\s*करे|अधूर)/i,
      /(khata|account).{0,25}(band|block)\s*(ho|kar).{0,60}(kyc|pan|link|turant|aaj)/i,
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
      /work\s*from\s*home.{0,60}(earn|income|salary|per\s*day|daily|₹|rs\.?\s*\d|job)/i,
      /(earn|income|salary|job|hiring|₹|rs\.?\s*\d).{0,60}work\s*from\s*home/i,
      /part[- ]?time\s*job/i,
      /daily\s*(income|earning|payout)/i,
      /telegram.{0,20}(job|task|group)/i,
      /(like|subscribe|share).{0,20}(and earn|get paid|earn money)/i,
      /registration\s*fee/i,
      /earn.{0,30}(₹|rs\.?|inr)\s*[\d,]+.{0,30}(daily|per\s*day|a\s*day)/i,
      /(₹|rs\.?|inr)\s*[\d,\s-]+(daily|per\s*day).{0,40}(rating|review|liking|like|task)/i,
      /घर\s*(बैठे|से).{0,40}(कमाएं|कमाए|कमाई|कमाओ|नौकरी)/,
      /ghar\s*baithe.{0,40}(kama|earn|income)/i,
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
      /invest.{0,40}(get|earn|receive).{0,30}in\s*\d+\s*(days?|hours?|weeks?)/i,
      /(पैसा|पैसे|रकम)\s*(डबल|दोगुना)/,
      /crypto.{0,20}(invest|guaranteed|double)/i,
      /trading\s*(mentor|expert|guru).{0,25}(telegram|whatsapp)/i,
    ],
  },
  {
    id: 'lottery_scam',
    label: 'Lottery / lucky draw / prize scam',
    severity: 'medium',
    patterns: [
      /congratulations.{0,40}(won|winner|selected)/i,
      /lucky\s*draw/i,
      /kbc.{0,15}(lottery|lucky draw|winner)/i,
      /claim\s*your\s*prize/i,
      /lottery.{0,20}(winner|claim)/i,
      /reward\s*points?.{0,60}(expir|redeem).{0,80}(https?:|www\.|click|bit\.ly|today)/i,
      /(लॉटरी|इनाम|लकी\s*ड्रा).{0,30}(जीत|विजेता|लगी)/,
      /(जीत|विजेता).{0,30}(लॉटरी|इनाम)/,
      /(lottery|inaam|inam).{0,20}(jeet|lagi|laga)/i,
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
      /बिजली.{0,40}(काट\s*(दी|दिया|जा)|काटा\s*जा|कट\s*(जाएगा|जाएगी))/,
      /(bijli|bijlee).{0,50}(kaat|kat\s*(jay|jaa|diya|di\b)|cut\s*(ho|kar|diya|jay))/i,
    ],
  },
  {
    id: 'sextortion',
    label: 'Sextortion / video blackmail',
    severity: 'high',
    patterns: [
      /video\s*call.{0,25}(recorded|record)/i,
      /share.{0,25}(video|photos?).{0,25}(contacts|family|friends)/i,
      /(private|nude|intimate)\s*(video|photos?|pics?|clip).{0,100}(send|share|post|leak|upload|viral)/i,
      /pay.{0,20}\bor\b.{0,20}(leak|share|post|upload)/i,
      /(अश्लील|प्राइवेट|न्यूड)\s*(वीडियो|फोटो).{0,60}(वायरल|भेज)/,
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
    id: 'otp_theft',
    label: 'Request for your OTP / PIN / CVV',
    severity: 'high',
    // The lookbehind skips genuine bank advisories ("never share your OTP").
    patterns: [
      /(?<!(never|not|n't)\s+((ask|asks|asked|you|to|ever)\s+){0,4})\b(share|send|tell|forward|give|provide|read\s*out)\b(\s+(me|us|the|your|that|this|\d[\s-]?digit))*\s+(otp\b|one[- ]time\s*password|upi\s*pin|atm\s*pin|cvv\b|verification\s*code)(?!\s+(only\s+)?with\s+(the\s+|your\s+|our\s+)?(delivery|driver|rider|captain))/i,
      /(otp|ओटीपी)\s*(बताएं|बताइए|बताओ|भेजें|भेजिए|शेयर\s*करें)/i,
      /otp\s*(bataiye|batao|bataye|bata\s*do|bhejo|bhej\s*do|bhejiye)/i,
    ],
  },
  {
    id: 'remote_access',
    label: 'Remote screen-access app request',
    severity: 'high',
    patterns: [
      /(install|download|open)\s.{0,20}(any\s*desk|team\s*viewer|quick\s*support|rust\s*desk|screen\s*shar)/i,
      /(any\s*desk|team\s*viewer|quick\s*support|rust\s*desk).{0,50}(refund|kyc|bank|support executive|verification code|install)/i,
    ],
  },
  {
    id: 'malicious_apk',
    label: 'App file (APK) sent as a link or attachment',
    severity: 'high',
    patterns: [/\S\.apk\b/i, /(download|install)\s.{0,30}\bapk\b/i],
  },
  {
    id: 'challan_scam',
    label: 'Fake traffic challan / fine',
    severity: 'medium',
    patterns: [/(challan|traffic\s*fine).{0,80}(https?:|www\.|click|\.apk|pay\s*now)/i],
  },
  {
    id: 'family_emergency',
    label: '"New number" family emergency money request',
    severity: 'medium',
    patterns: [
      /(this is|it'?s)\s*my\s*new\s*(number|no\b).{0,100}(send|transfer|pay|money|gpay|phonepe|paytm|urgent)/i,
      /(mum|mom|dad|papa|mummy).{0,60}(phone\s*(broke|is broken|lost)|new\s*number).{0,100}(send|transfer|pay|money|urgent)/i,
    ],
  },
  {
    id: 'fake_customer_care',
    label: 'Fake customer care / callback scam',
    severity: 'low',
    patterns: [/customer\s*care.{0,20}(number|call)/i, /refund.{0,20}call.{0,20}(this )?number/i],
  },
];

// Links with a scheme or www, plus bare domains ("bit.ly/x", "sbi-kyc.top")
// since scam SMS usually omit the scheme. Not preceded by "@", so e-mail
// addresses and UPI ids are left alone.
const URL_RX =
  /\bhttps?:\/\/[^\s<>"']+|\bwww\.[^\s<>"']+|(?<![@\w.\/-])(?:[a-z0-9-]+\.)+(?:com|in|net|org|info|co|xyz|top|club|online|live|icu|buzz|rest|fit|cyou|gq|tk|sbs|cfd|click|shop|site|vip|ly|gy|gd|cc|me|ru|apk)(?![\w@-]|\.\w)(?:\/[^\s<>"']*)?/gi;
const PHONE_RX = /(?<!\d)(?:\+?91[\-\s]?)?[6-9](?:\d{9}|\d{4}[\s-]\d{5})(?!\d)/g;
const UPI_RX =
  /[a-zA-Z0-9.\-_]{2,256}@(ok[a-z]+|ybl|paytm|upi|ibl|axl|apl|hdfcbank|sbi|icici|axisbank|kotak|ptsbi|ptyes|pthdfc|ptaxis|freecharge)\b(?!\.[a-z])/gi;

/**
 * Canonical form used for matching only: folds look-alike Unicode (fullwidth,
 * "mathematical bold" letters), drops invisible characters and the Devanagari
 * nukta, and collapses line breaks so "." can span a wrapped message.
 */
export function normalizeText(text: string): string {
  return text
    .normalize('NFKC')
    .replace(/[\u00AD\u200B-\u200F\u2060\uFEFF\u093C]/g, '')
    .replace(/\s+/g, ' ');
}

export interface TextScanResult {
  matchedCategories: { id: string; label: string; severity: 'high' | 'medium' | 'low' }[];
  urls: string[];
  phoneNumbers: string[];
  upiIds: string[];
  highestSeverity: 'high' | 'medium' | 'low' | 'none';
}

export function scanText(raw: string): TextScanResult {
  const text = normalizeText(raw);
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
    urls: Array.from(new Set((text.match(URL_RX) || []).map((u) => u.replace(/[.,;:!?)\]}।]+$/, '')))),
    phoneNumbers: Array.from(new Set(text.match(PHONE_RX) || [])),
    upiIds: Array.from(new Set(text.match(UPI_RX) || [])),
    highestSeverity,
  };
}
