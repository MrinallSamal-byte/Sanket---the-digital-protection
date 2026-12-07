import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { detectScam } from '@/lib/detection';
import { sendWhatsAppCta, sendWhatsAppText, fetchWhatsAppMedia, markAsRead } from '@/lib/whatsapp';
import type { AnalysisResult } from '@/lib/types';

export const runtime = 'nodejs';

const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN;
const APP_SECRET = process.env.WHATSAPP_APP_SECRET;
const HELPLINE = process.env.CYBER_HELPLINE_NUMBER || '1930';
const PORTAL_URL = process.env.CYBERCRIME_PORTAL_URL || 'https://cybercrime.gov.in';

if (process.env.WHATSAPP_TOKEN && !APP_SECRET) {
  console.warn(
    '[sanket] WHATSAPP_APP_SECRET is not set - webhook signature verification is DISABLED. ' +
      'Anyone who finds the webhook URL can impersonate Meta. Set it before going to production.'
  );
}

/**
 * Meta signs every webhook delivery with HMAC-SHA256 of the raw body using
 * the app secret (X-Hub-Signature-256). Without this check, anyone who
 * discovers the URL can trigger paid LLM calls and make the bot message
 * arbitrary numbers. Verification is skipped only when no app secret is
 * configured (local dev).
 */
function verifySignature(rawBody: string, header: string | null): boolean {
  if (!APP_SECRET) return true;
  if (!header?.startsWith('sha256=')) return false;
  const expected = crypto.createHmac('sha256', APP_SECRET).update(rawBody).digest('hex');
  const given = header.slice('sha256='.length);
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  // compare BYTE lengths: a non-ASCII header would make timingSafeEqual throw
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Meta's webhook verification handshake. Configure this URL in
 * Meta for Developers > your app > WhatsApp > Configuration > Webhook,
 * using the same value here as WHATSAPP_VERIFY_TOKEN in your .env.
 */
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return new NextResponse('Forbidden', { status: 403 });
}

const VERDICT_EMOJI: Record<AnalysisResult['verdict'], string> = {
  SCAM: '\u{1F534}',
  SUSPICIOUS: '\u{1F7E1}',
  LIKELY_SAFE: '\u{1F7E2}',
};

function formatVerdict(result: AnalysisResult): string {
  const lines = [
    `${VERDICT_EMOJI[result.verdict]} *${result.verdict.replace('_', ' ')}* (${result.confidence}% confidence)`,
    '',
    result.explanation,
  ];
  if (result.redFlags.length) {
    lines.push('', `⚠️ ${result.redFlags.join(' • ')}`);
  }
  lines.push('', result.recommendedAction);
  if (result.verdict !== 'LIKELY_SAFE') {
    lines.push('', `\u{1F4DE} Call ${HELPLINE} (toll-free, 24x7) if you've already lost money or shared an OTP/PIN.`);
  }
  return lines.join('\n');
}

// ponytail: per-instance dedupe of Meta's retry redeliveries (insertion
// order = eviction order). Use a shared store if this ever runs
// multi-instance.
const seenMessageIds = new Set<string>();
function alreadySeen(id: string): boolean {
  if (seenMessageIds.has(id)) return true;
  seenMessageIds.add(id);
  if (seenMessageIds.size > 500) {
    for (const oldest of seenMessageIds) {
      seenMessageIds.delete(oldest);
      if (seenMessageIds.size <= 250) break;
    }
  }
  return false;
}

const HELP_TEXT =
  'I can check forwarded text, links, or screenshots. Please forward the suspicious message as text or a photo.';

const MEDIA_FAILED_TEXT =
  'I could not open that screenshot, so it has NOT been checked. Please send it again, or type out what it says.';

async function handleMessage(message: any): Promise<void> {
  if (!message?.id || !message.from || alreadySeen(message.id)) return;
  const from = message.from as string;
  void markAsRead(message.id);

  let text = '';
  let imageBase64: string | undefined;
  let imageMediaType: string | undefined;

  if (message.type === 'text') {
    text = message.text?.body ?? '';
  } else if (message.type === 'image') {
    text = message.image?.caption ?? '';
    try {
      const media = await fetchWhatsAppMedia(message.image.id);
      imageBase64 = media.base64;
      imageMediaType = media.mimeType;
    } catch (err) {
      // The id is already marked seen, so staying silent here would leave the
      // person with no reply at all. Check the caption, or say what happened.
      console.error('[sanket] media download failed:', err);
      await sendWhatsAppText(from, MEDIA_FAILED_TEXT);
      if (!text.trim()) return;
    }
  } else if (message.type === 'reaction') {
    return; // a thumbs-up on our own reply is not something to analyze or answer
  } else {
    await sendWhatsAppText(from, HELP_TEXT);
    return;
  }

  if (!text.trim() && !imageBase64) {
    await sendWhatsAppText(from, HELP_TEXT);
    return;
  }

  const result = await detectScam({ text, imageBase64, imageMediaType, channel: 'whatsapp', identifier: from });
  const replyText = formatVerdict(result);

  if (result.verdict !== 'LIKELY_SAFE') {
    await sendWhatsAppCta(from, replyText, 'File complaint', PORTAL_URL);
  } else {
    await sendWhatsAppText(from, replyText);
  }
}

/**
 * Incoming WhatsApp messages land here. Text and images (with optional
 * caption) are supported today; voice notes and documents are a clear
 * next step - see README > Roadmap.
 *
 * Once the payload is authenticated, this always returns 200: Meta retries
 * non-200 deliveries, which would re-run the LLM and double-reply
 * mid-conversation. Failures are logged, not surfaced to Meta.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text().catch(() => '');
  if (!verifySignature(rawBody, req.headers.get('x-hub-signature-256'))) {
    return new NextResponse('Invalid signature', { status: 401 });
  }

  let body: any;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ status: 'ignored' });
  }

  // A single delivery can batch multiple entries/changes/messages.
  for (const entry of body?.entry ?? []) {
    for (const change of entry?.changes ?? []) {
      for (const message of change?.value?.messages ?? []) {
        await handleMessage(message).catch((err) =>
          console.error('[sanket] WhatsApp message handling failed:', err)
        );
      }
    }
  }

  return NextResponse.json({ status: 'ok' });
}
