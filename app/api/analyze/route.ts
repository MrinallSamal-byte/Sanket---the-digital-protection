import { NextRequest, NextResponse } from 'next/server';
import { detectScam } from '@/lib/detection';
import { rateLimit } from '@/lib/ratelimit';

export const runtime = 'nodejs';

// Read server-side and included in the response so the web demo (a client
// component) can reflect a custom .env configuration instead of hard-coding
// '1930' / cybercrime.gov.in - those two env vars are otherwise only
// visible to the WhatsApp/SMS webhook routes.
const HELPLINE = process.env.CYBER_HELPLINE_NUMBER || '1930';
const PORTAL_URL = process.env.CYBERCRIME_PORTAL_URL || 'https://cybercrime.gov.in';

// Real forwarded scam messages are a few hundred characters; 10k is already
// generous. The image cap mirrors Anthropic's 5MB per-image limit, measured
// in base64 characters (4/3 overhead).
const MAX_TEXT_CHARS = 10_000;
const MAX_IMAGE_BASE64_CHARS = 7_000_000;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);
// Language names only ("Hindi", "Odia"). Anything freer would let a caller
// smuggle instructions into the prompt, which sits OUTSIDE the
// <forwarded_message> data fence in llmAnalyzer.ts.
const MAX_BODY_BYTES = 8_000_000;
const BASE64_RX = /^[A-Za-z0-9+/]+={0,2}$/;
const LANGUAGE_RX = /^[A-Za-z][A-Za-z ()-]{1,39}$/;

/**
 * Reads the body while counting bytes. Content-Length alone is not a limit:
 * a chunked request carries none. Returns null once the cap is exceeded.
 */
async function readCapped(req: NextRequest): Promise<string | null> {
  const reader = req.body?.getReader();
  if (!reader) return '';
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf-8');
}

// This is a public endpoint that spends money (an LLM call) per request.
export async function POST(req: NextRequest) {
  // The client can prepend anything to x-forwarded-for; the entry added by the
  // nearest proxy (the last one) is the only one it cannot choose.
  const ip =
    req.headers.get('x-real-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',').pop()?.trim() || 'local';
  if (!rateLimit(`analyze:${ip}`, 20)) {
    return NextResponse.json(
      { error: 'Too many checks in a row. Please wait a minute and try again.' },
      { status: 429, headers: { 'Retry-After': '60' } }
    );
  }
  const raw = await readCapped(req).catch(() => '');
  if (raw === null) {
    return NextResponse.json(
      { error: 'That upload is too large. Screenshots up to 5 MB are supported.' },
      { status: 413 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Request body must be JSON.' }, { status: 400 });
  }
  const { text, imageBase64: rawImage, imageMediaType: rawType, preferredLanguage } = body ?? {};

  if (
    (text !== undefined && typeof text !== 'string') ||
    (rawImage !== undefined && typeof rawImage !== 'string')
  ) {
    return NextResponse.json({ error: 'text and imageBase64 must be strings.' }, { status: 400 });
  }
  const messageText = typeof text === 'string' ? text.trim() : '';
  const imageBase64 = typeof rawImage === 'string' ? rawImage : undefined;
  const imageMediaType = typeof rawType === 'string' ? rawType : undefined;
  if (!messageText && !imageBase64) {
    return NextResponse.json({ error: 'Provide a message to check, or an image of it.' }, { status: 400 });
  }
  if (messageText.length > MAX_TEXT_CHARS) {
    return NextResponse.json(
      { error: 'That message is too long to check in one go. Send the suspicious part on its own.' },
      { status: 400 }
    );
  }
  if (imageBase64 && imageBase64.length > MAX_IMAGE_BASE64_CHARS) {
    return NextResponse.json(
      { error: 'That image is too large. Screenshots up to 5 MB are supported.' },
      { status: 413 }
    );
  }
  if (imageBase64 && (typeof imageMediaType !== 'string' || !ALLOWED_IMAGE_TYPES.has(imageMediaType))) {
    return NextResponse.json(
      { error: 'Only JPEG, PNG, GIF, or WebP screenshots are supported.' },
      { status: 400 }
    );
  }
  if (imageBase64 && !BASE64_RX.test(imageBase64)) {
    return NextResponse.json({ error: 'imageBase64 is not valid base64.' }, { status: 400 });
  }
  const language =
    typeof preferredLanguage === 'string' && LANGUAGE_RX.test(preferredLanguage) ? preferredLanguage : undefined;

  try {
    const result = await detectScam({
      text: messageText,
      imageBase64,
      imageMediaType,
      preferredLanguage: language,
      channel: 'web',
    });

    return NextResponse.json({ ...result, helplineNumber: HELPLINE, portalUrl: PORTAL_URL });
  } catch (err) {
    console.error('[sanket] /api/analyze error:', err);
    return NextResponse.json(
      { error: 'Something went wrong while analyzing that message. Please try again.' },
      { status: 500 }
    );
  }
}
