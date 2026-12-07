// Labels around a verdict, in the language of the verdict itself, so a Hindi
// explanation doesn't sit under an English "SUSPICIOUS". Keyed by the ISO
// 639-1 code in AnalysisResult.language; anything else falls back to English.
export interface VerdictText {
  SCAM: string;
  SUSPICIOUS: string;
  LIKELY_SAFE: string;
  call: string;
  report: string;
  share: string;
  lostMoney: string;
}

const TEXT: Record<string, VerdictText> = {
  en: { SCAM: 'SCAM', SUSPICIOUS: 'SUSPICIOUS', LIKELY_SAFE: 'LIKELY SAFE', call: 'Call', report: 'File a complaint', share: 'Share result', lostMoney: 'Already paid? What to do now' },
  hi: { SCAM: 'धोखा', SUSPICIOUS: 'सावधान', LIKELY_SAFE: 'शायद सुरक्षित', call: 'कॉल करें', report: 'शिकायत दर्ज करें', share: 'परिणाम भेजें', lostMoney: 'पैसे चले गए? अभी क्या करें' },
  mr: { SCAM: 'फसवणूक', SUSPICIOUS: 'सावध रहा', LIKELY_SAFE: 'बहुधा सुरक्षित', call: 'कॉल करा', report: 'तक्रार नोंदवा', share: 'निकाल पाठवा', lostMoney: 'पैसे गेले? आता काय करावे' },
  bn: { SCAM: 'প্রতারণা', SUSPICIOUS: 'সন্দেহজনক', LIKELY_SAFE: 'সম্ভবত নিরাপদ', call: 'ফোন করুন', report: 'অভিযোগ করুন', share: 'ফলাফল পাঠান', lostMoney: 'টাকা চলে গেছে? এখন কী করবেন' },
  ta: { SCAM: 'மோசடி', SUSPICIOUS: 'எச்சரிக்கை', LIKELY_SAFE: 'பாதுகாப்பாக இருக்கலாம்', call: 'அழைக்க', report: 'புகார் செய்ய', share: 'முடிவைப் பகிர', lostMoney: 'பணம் போனதா? இப்போது என்ன செய்வது' },
  te: { SCAM: 'మోసం', SUSPICIOUS: 'జాగ్రత్త', LIKELY_SAFE: 'బహుశా సురక్షితం', call: 'కాల్ చేయండి', report: 'ఫిర్యాదు చేయండి', share: 'ఫలితం పంపండి', lostMoney: 'డబ్బు పోయిందా? ఇప్పుడు ఏం చేయాలి' },
  or: { SCAM: 'ଠକେଇ', SUSPICIOUS: 'ସାବଧାନ', LIKELY_SAFE: 'ସମ୍ଭବତଃ ସୁରକ୍ଷିତ', call: 'କଲ୍ କରନ୍ତୁ', report: 'ଅଭିଯୋଗ କରନ୍ତୁ', share: 'ଫଳାଫଳ ପଠାନ୍ତୁ', lostMoney: 'ଟଙ୍କା ଚାଲିଗଲା? ଏବେ କଣ କରିବେ' },
};

export function verdictText(language: string): VerdictText {
  return Object.hasOwn(TEXT, language) ? TEXT[language] : TEXT.en;
}
