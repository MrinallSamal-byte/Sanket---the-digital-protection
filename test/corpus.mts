// Messages and links that the rule engine once got wrong. All numbers,
// domains and ids are made up.
export const CORPUS_SCAMS: [string, string][] = [
  ['kyc_scam', 'Dear customer your SBI YONO account has been blocked. Click https://yonosbi-update.com to update PAN'],
  ['kyc_scam', 'आपका बैंक खाता बंद हो जाएगा। तुरंत KYC अपडेट करें'],
  ['lottery_scam', 'आपने 25 लाख की लॉटरी जीती है। इनाम पाने के लिए 5000 रुपये जमा करें'],
  ['digital_arrest', 'मैं CBI से बोल रहा हूँ, आपके खिलाफ गिरफ्तारी वारंट है'],
  ['lottery_scam', 'Congratulations!\nYou have been\nselected for a cash prize'],
  ['digital_arrest', 'You are under digi\u200Btal arrest'],
  ['otp_theft', 'Please share the OTP you just received to cancel the transaction'],
  ['otp_theft', 'Sir apna OTP bataiye'],
  ['remote_access', 'Install AnyDesk so our support executive can help you with your refund'],
  ['malicious_apk', 'Download this to get your PM Kisan money: http://pmkisan-yojana.example/app.apk'],
  ['family_emergency', 'Hi mum, my phone broke, this is my new number. Can you send me 20000 urgently?'],
  ['electricity_scam', 'Aapka bijli connection aaj raat 9.30 baje kaat diya jayega'],
  ['courier_scam', 'Your parcel is held. Pay Rs 25 redelivery fee at indiapost-track.top'],
  ['challan_scam', 'Challan pending. Pay traffic fine now http://echallan-pay.example'],
  ['sextortion', 'We have your private video. Send money or we will send it to all your contacts'],
  ['job_scam', 'Earn Rs 3000-8000 daily by rating hotels on Google'],
  ['job_scam', 'Work from home and earn Rs 5000'],
  ['investment_scam', 'Invest 10000 and get 50000 in 7 days'],
  ['upi_collect_scam', 'Scan this QR code to receive your payment'],
  ['upi_collect_scam', 'Accept the collect request to get your refund'],
  ['lottery_scam', 'Your HDFC reward points expire today. Redeem: http://hdfcrewards.info'],
];

export const CORPUS_LEGIT: string[] = [
  '123456 is your OTP for NetBanking. Do not share it with anyone. Your bank never asks you to share OTP.',
  'Never share your UPI PIN to receive money.',
  "Don't share your OTP with anyone.",
  'Rs 500 debited from your account via UPI. If this was not you, call your bank.',
  'Your electricity bill of Rs 1200 is due on 15 Dec.',
  'I work from home on Fridays, see you Monday',
  'Your courier is on hold at the front desk, please collect it',
  'Can you accept my payment request for dinner?',
  'Dinner at 8 tonight? Bring the badminton racket.',
  'Your order is out for delivery. Share this OTP with the delivery agent: 4821',
  'किसी को भी अपना OTP न बताएं।',
];

export const RISKY_URLS: string[] = [
  'http://sbi-kyc-verify.xyz/update',
  'https://yonosbi-update.com',
  'https://sbi.co.in.evil.example/x',
  'http://hdfcrewards.info',
  'http://paytm.com@evil.example/',
  'https://xn--pytm-5ve.com',
  'http://files.example.org/bank.APK',
];

export const SAFE_URLS: string[] = [
  'https://www.onlinesbi.sbi',
  'https://netbanking.hdfcbank.com/netbanking',
  'https://www.icicibank.com',
  'https://www.axisbank.com',
  'https://www.rbi.org.in',
  'https://licindia.in',
  'https://www.npci.org.in',
  'https://music.amazon.in',
  'https://publicschool.edu',
  'https://policybazaar.com',
  'https://www.google.com',
];
