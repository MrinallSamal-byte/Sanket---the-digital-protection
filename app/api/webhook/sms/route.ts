import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { detectScam } from '@/lib/detection';
import type { AnalysisResult } from '@/lib/types';

export const runtime = 'nodejs';

const HELPLINE = process.env.CYBER_HELPLINE_NUMBER || '1930';
const PORTAL_URL = process.env.CYBERCRIME_PORTAL_URL || 'https://cybercrime.gov.in';
// Twilio rejects outbound SMS bodies over 1600 characters outright.
const MAX_SMS_CHARS = 1500;

const VERDICT_TAG: Record<AnalysisResult['verdict'], string> = {
  SCAM: 'SCAM LIKELY',
  SUSPICIOUS: 'BE CAREFUL',
  LIKELY_SAFE: 'LOOKS OK',
};

function formatForSms(result: AnalysisResult): string {
  const parts = [`[${VERDICT_TAG[result.verdict]}] ${result.explanation}`];
  if (result.verdict !== 'LIKELY_SAFE') {
    parts.push(`Lost money or shared an OTP? Call ${HELPLINE} now or visit ${PORTAL_URL}`);
  }
  return parts.join(' ').slice(0, MAX_SMS_CHARS);
}

function escapeXml(input: string): string {
  return input
    // control characters are illegal in XML 1.0 and would void the whole reply
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function twiml(message: string, status = 200): NextResponse {
  const xml = `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${escapeXml(message)}</Message></Response>`;
  return new NextResponse(xml, { status, headers: { 'Content-Type': 'text/xml' } });
}

/**
 * Twilio signs each webhook with HMAC-SHA1 of the exact public URL plus the
 * alphabetically-sorted POST params, base64-encoded, in X-Twilio-Signature.
 * Without this check anyone who finds the URL can trigger paid LLM calls.
 * Verification is skipped only when TWILIO_AUTH_TOKEN is not configured
 * (local dev). If your app sits behind a proxy that rewrites Host, set
 * PUBLIC_BASE_URL to the exact origin configured in the Twilio console.
 */
function verifyTwilioSignature(req: NextRequest, form: FormData): boolean {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token) return true;

  const signature = req.headers.get('x-twilio-signature') || '';
  const reqUrl = new URL(req.url);
  const proto = req.headers.get('x-forwarded-proto') ?? reqUrl.protocol.replace(':', '');
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? reqUrl.host;
  const base = process.env.PUBLIC_BASE_URL?.replace(/\/$/, '') || `${proto}://${host}`;
  const url = `${base}${reqUrl.pathname}${reqUrl.search}`;

  const params = Array.from(form.entries())
    .map(([k, v]) => [k, String(v)] as const)
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const payload = url + params.map(([k, v]) => k + v).join('');
  const expected = crypto.createHmac('sha1', token).update(payload).digest('base64');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    if (!verifyTwilioSignature(req, form)) {
      return new NextResponse('Invalid signature', { status: 403 });
    }

    const text = String(form.get('Body') || '').trim();
    const from = String(form.get('From') || '');

    if (!text) {
      return twiml('Please forward the suspicious message text and I will check it for you.');
    }

    const result = await detectScam({ text, channel: 'sms', identifier: from });
    return twiml(formatForSms(result));
  } catch (err) {
    console.error('[sanket] SMS webhook error:', err);
    return twiml(`Sorry, the checker is temporarily down. If you already lost money, call ${HELPLINE}.`);
  }
}
