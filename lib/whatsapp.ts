const API_VERSION = process.env.WHATSAPP_API_VERSION || 'v22.0';
const TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

function url(pathSegment: string): string {
  return `https://graph.facebook.com/${API_VERSION}/${pathSegment}`;
}

function requireCreds() {
  if (!TOKEN || !PHONE_NUMBER_ID) {
    throw new Error('WHATSAPP_TOKEN and WHATSAPP_PHONE_NUMBER_ID must be set to send WhatsApp messages.');
  }
}

async function post(body: unknown) {
  requireCreds();
  const res = await fetch(url(`${PHONE_NUMBER_ID}/messages`), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`WhatsApp send failed (${res.status}): ${errText}`);
  }
  return res.json();
}

export async function sendWhatsAppText(to: string, body: string): Promise<void> {
  await post({
    messaging_product: 'whatsapp',
    to,
    type: 'text',
    text: { body, preview_url: false },
  });
}

/**
 * Sends the verdict as body text plus a single CTA URL button (Meta only
 * allows one URL button per interactive message - see Meta's "Interactive
 * Call-to-Action URL Button Messages" docs). Falls back to a plain-text
 * message with the link spelled out if the interactive send fails, since a
 * delivered verdict matters more than the rich formatting.
 */
export async function sendWhatsAppCta(to: string, bodyText: string, buttonText: string, ctaUrl: string): Promise<void> {
  try {
    await post({
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'interactive',
      interactive: {
        type: 'cta_url',
        // Meta caps interactive body text at 1024 chars; overflow would
        // fail the send and force the plain-text fallback needlessly.
        body: { text: bodyText.slice(0, 1024) },
        action: {
          name: 'cta_url',
          parameters: { display_text: buttonText.slice(0, 20), url: ctaUrl },
        },
      },
    });
  } catch (err) {
    console.error('[sanket] interactive CTA send failed, falling back to plain text:', err);
    await sendWhatsAppText(to, `${bodyText}\n\n${buttonText}: ${ctaUrl}`);
  }
}

export async function markAsRead(messageId: string): Promise<void> {
  try {
    await post({ messaging_product: 'whatsapp', status: 'read', message_id: messageId });
  } catch (err) {
    console.error('[sanket] mark-as-read failed (non-fatal):', err);
  }
}

/**
 * WhatsApp media is a two-step fetch: resolve the media ID to a short-lived
 * CDN URL, then download the bytes from that URL - both calls need the
 * same bearer token. See Meta Cloud API > Media docs. This is what lets
 * Sanket analyze forwarded screenshots (fake police notices, payment
 * screens, etc), not just text.
 */
export async function fetchWhatsAppMedia(mediaId: string): Promise<{ base64: string; mimeType: string }> {
  requireCreds();
  const metaRes = await fetch(url(mediaId), {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (!metaRes.ok) throw new Error(`Failed to resolve media ${mediaId}: ${metaRes.status}`);
  const meta = await metaRes.json();
  if (!meta?.url) throw new Error(`Media ${mediaId} resolved without a download URL.`);

  const fileRes = await fetch(meta.url, {
    headers: { Authorization: `Bearer ${TOKEN}` },
  });
  if (!fileRes.ok) throw new Error(`Failed to download media ${mediaId}: ${fileRes.status}`);
  const buffer = Buffer.from(await fileRes.arrayBuffer());

  return { base64: buffer.toString('base64'), mimeType: meta.mime_type || 'image/jpeg' };
}
