// Rule-only verdict, used when no AI provider can answer. Pure (no I/O) so
// test/selfcheck.mts can exercise it directly - hence the ".ts" imports.
import { SCAM_PATTERNS } from './patterns.ts';
import type { AnalysisResult, PreScanResult } from '../types';

interface FallbackCopy {
  code: string;
  safe: string;
  risky: string;
  imageUnread: string;
  safeAction: string;
  riskyAction: string;
}

// {helpline} and {portal} are filled in so a custom .env configuration is
// honoured here too.
const COPY: Record<string, FallbackCopy> = {
  English: {
    code: 'en',
    safe: 'The AI checker is unavailable right now. The basic rule check found no known scam pattern, but that does not prove the message is safe. If it asks for money, an OTP or personal details, confirm it yourself first.',
    risky: 'This matches patterns commonly seen in Indian scams. Do not click links, share any OTP or PIN, or send money until you have confirmed it yourself through an official number.',
    imageUnread: 'The screenshot could not be read right now, so it has NOT been checked. Do not act on it yet. Paste the words from the screenshot as text, or try again later.',
    safeAction: 'When in doubt, call the company or person on a number you already know.',
    riskyAction: 'If you already lost money or shared an OTP/PIN, call {helpline} now or file at {portal}.',
  },
  Hindi: {
    code: 'hi',
    safe: 'AI जांच अभी उपलब्ध नहीं है। साधारण जांच में कोई जाना-पहचाना धोखाधड़ी पैटर्न नहीं मिला, पर इससे यह साबित नहीं होता कि संदेश सुरक्षित है। अगर इसमें पैसे, OTP या निजी जानकारी मांगी गई है, तो पहले खुद पुष्टि करें।',
    risky: 'यह संदेश भारत में आम धोखाधड़ी जैसा लगता है। जब तक आप आधिकारिक नंबर से खुद पुष्टि न कर लें, किसी लिंक पर क्लिक न करें, OTP या PIN न बताएं और पैसे न भेजें।',
    imageUnread: 'स्क्रीनशॉट अभी पढ़ा नहीं जा सका, इसलिए इसकी जांच नहीं हुई है। अभी कोई कदम न उठाएं। उसमें लिखे शब्द टाइप करके भेजें या बाद में दोबारा कोशिश करें।',
    safeAction: 'शक हो तो पहले से पता नंबर पर उस कंपनी या व्यक्ति को फ़ोन करें।',
    riskyAction: 'अगर पैसे जा चुके हैं या OTP/PIN बता दिया है, तो तुरंत {helpline} पर कॉल करें या {portal} पर शिकायत दर्ज करें।',
  },
  Marathi: {
    code: 'mr',
    safe: 'AI तपासणी सध्या उपलब्ध नाही. साध्या तपासणीत ओळखीचा फसवणुकीचा प्रकार आढळला नाही, पण त्यामुळे संदेश सुरक्षित ठरत नाही. पैसे, OTP किंवा वैयक्तिक माहिती मागितली असल्यास आधी स्वतः खात्री करा.',
    risky: 'हा संदेश भारतात नेहमी दिसणाऱ्या फसवणुकीसारखा आहे. अधिकृत क्रमांकावरून खात्री होईपर्यंत लिंकवर क्लिक करू नका, OTP किंवा PIN सांगू नका आणि पैसे पाठवू नका.',
    imageUnread: 'स्क्रीनशॉट सध्या वाचता आला नाही, त्यामुळे त्याची तपासणी झालेली नाही. त्यातील मजकूर टाइप करून पाठवा किंवा नंतर पुन्हा प्रयत्न करा.',
    safeAction: 'शंका असल्यास आधीपासून माहीत असलेल्या क्रमांकावर फोन करून खात्री करा.',
    riskyAction: 'पैसे गेले असतील किंवा OTP/PIN दिला असेल, तर लगेच {helpline} वर कॉल करा किंवा {portal} वर तक्रार करा.',
  },
  Bengali: {
    code: 'bn',
    safe: 'AI যাচাই এখন চালু নেই। সাধারণ পরীক্ষায় পরিচিত কোনো প্রতারণার ধরন পাওয়া যায়নি, তবে তাতে বার্তাটি নিরাপদ প্রমাণ হয় না। টাকা, OTP বা ব্যক্তিগত তথ্য চাইলে আগে নিজে যাচাই করুন।',
    risky: 'এই বার্তাটি ভারতে প্রচলিত প্রতারণার মতো। সরকারি বা অফিসিয়াল নম্বরে নিজে যাচাই না করা পর্যন্ত কোনো লিঙ্কে ক্লিক করবেন না, OTP বা PIN বলবেন না, টাকা পাঠাবেন না।',
    imageUnread: 'স্ক্রিনশটটি এখন পড়া যায়নি, তাই এটি যাচাই হয়নি। এর লেখাগুলো টাইপ করে পাঠান বা পরে আবার চেষ্টা করুন।',
    safeAction: 'সন্দেহ হলে আগে থেকে জানা নম্বরে ফোন করে নিশ্চিত হন।',
    riskyAction: 'টাকা চলে গেলে বা OTP/PIN দিয়ে থাকলে এখনই {helpline} নম্বরে ফোন করুন বা {portal}-এ অভিযোগ করুন।',
  },
  Tamil: {
    code: 'ta',
    safe: 'AI சரிபார்ப்பு இப்போது கிடைக்கவில்லை. எளிய சோதனையில் தெரிந்த மோசடி முறை எதுவும் தென்படவில்லை, ஆனால் அதனால் செய்தி பாதுகாப்பானது என்று பொருளல்ல. பணம், OTP அல்லது தனிப்பட்ட விவரம் கேட்டால் முதலில் நீங்களே உறுதிசெய்யுங்கள்.',
    risky: 'இது இந்தியாவில் அடிக்கடி நடக்கும் மோசடி போல் உள்ளது. அதிகாரப்பூர்வ எண்ணில் உறுதிசெய்யும் வரை இணைப்பைத் திறக்காதீர்கள், OTP அல்லது PIN சொல்லாதீர்கள், பணம் அனுப்பாதீர்கள்.',
    imageUnread: 'ஸ்கிரீன்ஷாட்டை இப்போது படிக்க முடியவில்லை, எனவே அது சரிபார்க்கப்படவில்லை. அதில் உள்ள வார்த்தைகளைத் தட்டச்சு செய்து அனுப்புங்கள் அல்லது பிறகு முயலுங்கள்.',
    safeAction: 'சந்தேகம் இருந்தால் உங்களுக்கு ஏற்கனவே தெரிந்த எண்ணில் அழைத்து உறுதிசெய்யுங்கள்.',
    riskyAction: 'பணம் போயிருந்தால் அல்லது OTP/PIN பகிர்ந்திருந்தால், உடனே {helpline} ஐ அழையுங்கள் அல்லது {portal} இல் புகார் செய்யுங்கள்.',
  },
  Telugu: {
    code: 'te',
    safe: 'AI తనిఖీ ప్రస్తుతం అందుబాటులో లేదు. సాధారణ పరీక్షలో తెలిసిన మోసం నమూనా కనిపించలేదు, కానీ దాని వల్ల సందేశం సురక్షితమని చెప్పలేము. డబ్బు, OTP లేదా వ్యక్తిగత వివరాలు అడిగితే ముందుగా మీరే నిర్ధారించుకోండి.',
    risky: 'ఇది భారతదేశంలో తరచుగా జరిగే మోసంలా ఉంది. అధికారిక నంబర్ ద్వారా నిర్ధారించుకునే వరకు లింక్ క్లిక్ చేయవద్దు, OTP లేదా PIN చెప్పవద్దు, డబ్బు పంపవద్దు.',
    imageUnread: 'స్క్రీన్‌షాట్‌ను ప్రస్తుతం చదవలేకపోయాము, కాబట్టి అది తనిఖీ కాలేదు. అందులోని పదాలను టైప్ చేసి పంపండి లేదా తర్వాత ప్రయత్నించండి.',
    safeAction: 'అనుమానం ఉంటే మీకు ముందే తెలిసిన నంబర్‌కు ఫోన్ చేసి నిర్ధారించుకోండి.',
    riskyAction: 'డబ్బు పోయినా లేదా OTP/PIN చెప్పినా, వెంటనే {helpline}కు కాల్ చేయండి లేదా {portal}లో ఫిర్యాదు చేయండి.',
  },
  Odia: {
    code: 'or',
    safe: 'AI ଯାଞ୍ଚ ଏବେ ଉପଲବ୍ଧ ନାହିଁ। ସାଧାରଣ ଯାଞ୍ଚରେ କୌଣସି ଜଣାଶୁଣା ଠକେଇ ଢଙ୍ଗ ମିଳିନାହିଁ, କିନ୍ତୁ ସେଥିରୁ ବାର୍ତ୍ତାଟି ସୁରକ୍ଷିତ ବୋଲି ପ୍ରମାଣ ହୁଏ ନାହିଁ। ଟଙ୍କା, OTP କିମ୍ବା ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ ମାଗିଲେ ପ୍ରଥମେ ନିଜେ ନିଶ୍ଚିତ ହୁଅନ୍ତୁ।',
    risky: 'ଏହା ଭାରତରେ ପ୍ରାୟ ଦେଖାଯାଉଥିବା ଠକେଇ ପରି ଲାଗୁଛି। ସରକାରୀ ନମ୍ବରରୁ ନିଜେ ନିଶ୍ଚିତ ନହେବା ପର୍ଯ୍ୟନ୍ତ ଲିଙ୍କ୍ କ୍ଲିକ୍ କରନ୍ତୁ ନାହିଁ, OTP କିମ୍ବା PIN କୁହନ୍ତୁ ନାହିଁ, ଟଙ୍କା ପଠାନ୍ତୁ ନାହିଁ।',
    imageUnread: 'ସ୍କ୍ରିନସଟ୍ ଏବେ ପଢ଼ି ହେଲା ନାହିଁ, ତେଣୁ ଏହାର ଯାଞ୍ଚ ହୋଇନାହିଁ। ସେଥିରେ ଥିବା ଲେଖା ଟାଇପ୍ କରି ପଠାନ୍ତୁ କିମ୍ବା ପରେ ପୁଣି ଚେଷ୍ଟା କରନ୍ତୁ।',
    safeAction: 'ସନ୍ଦେହ ହେଲେ ପୂର୍ବରୁ ଜାଣିଥିବା ନମ୍ବରକୁ ଫୋନ୍ କରି ନିଶ୍ଚିତ ହୁଅନ୍ତୁ।',
    riskyAction: 'ଟଙ୍କା ଚାଲିଯାଇଥିଲେ କିମ୍ବା OTP/PIN ଦେଇଥିଲେ, ତୁରନ୍ତ {helpline}କୁ କଲ୍ କରନ୍ତୁ କିମ୍ବା {portal}ରେ ଅଭିଯୋଗ କରନ୍ତୁ।',
  },
};

// Devanagari is shared by Hindi and Marathi; Hindi is the safer default
// unless the caller asked for Marathi.
const SCRIPTS: [RegExp, string][] = [
  [/[\u0900-\u097F]/g, 'Hindi'],
  [/[\u0980-\u09FF]/g, 'Bengali'],
  [/[\u0B00-\u0B7F]/g, 'Odia'],
  [/[\u0B80-\u0BFF]/g, 'Tamil'],
  [/[\u0C00-\u0C7F]/g, 'Telugu'],
];

export function pickLanguage(text: string, preferred?: string): string {
  if (preferred && Object.hasOwn(COPY, preferred)) return preferred;
  const found = SCRIPTS.find(([rx]) => (text.match(rx)?.length ?? 0) >= 4);
  return found ? found[1] : 'English';
}

const RANK = { high: 3, medium: 2, low: 1 } as const;

export function fallbackVerdict(
  preScan: PreScanResult,
  opts: { text?: string; preferredLanguage?: string; hasImage?: boolean; helpline?: string; portal?: string } = {}
): AnalysisResult {
  const { text = '', preferredLanguage, hasImage = false, helpline = '1930', portal = 'cybercrime.gov.in' } = opts;
  const copy = COPY[pickLanguage(text, preferredLanguage)];

  const matched = SCAM_PATTERNS.filter((p) => preScan.matchedCategories.includes(p.id)).sort(
    (a, b) => RANK[b.severity] - RANK[a.severity]
  );
  const riskyUrls = preScan.urls.filter((u) => u.riskScore >= 50);
  const severity = preScan.highestSeverity;
  const highCount = matched.filter((p) => p.severity === 'high').length;

  let verdict: AnalysisResult['verdict'] = 'LIKELY_SAFE';
  let confidence = 55;
  // Any medium+ pattern match escalates: with no LLM to overrule the rules,
  // telling someone their matched lottery/job/KYC message "looks ok" is the
  // one failure this product must never have. Low-severity patterns are too
  // loose to escalate on alone (e.g. any mention of "customer care number").
  if (severity === 'high' || severity === 'medium' || riskyUrls.length) {
    verdict = 'SUSPICIOUS';
    confidence = 60;
  }
  if (severity === 'high' && (riskyUrls.length || highCount >= 2)) {
    verdict = 'SCAM';
    confidence = 65;
  }

  // Rules cannot see pictures. "Nothing matched" must never read as "safe"
  // when the thing to be checked was never looked at.
  const imageUnread = hasImage && verdict === 'LIKELY_SAFE';
  if (imageUnread) {
    verdict = 'SUSPICIOUS';
    confidence = 0;
  }

  const flagged = verdict !== 'LIKELY_SAFE' && !imageUnread;
  const action = verdict === 'LIKELY_SAFE' ? copy.safeAction : copy.riskyAction;

  return {
    verdict,
    confidence,
    category: flagged ? (matched[0]?.id ?? null) : null,
    categoryLabel: flagged ? (matched[0]?.label ?? null) : null,
    language: copy.code,
    explanation: imageUnread ? copy.imageUnread : verdict === 'LIKELY_SAFE' ? copy.safe : copy.risky,
    redFlags: flagged
      ? [...matched.map((p) => p.label), ...(riskyUrls.length ? ['Link that looks unsafe'] : [])].slice(0, 5)
      : [],
    recommendedAction: action.replace('{helpline}', helpline).replace('{portal}', portal),
    usedFallback: true,
    provider: 'rules',
  };
}
