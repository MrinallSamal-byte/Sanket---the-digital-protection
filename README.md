<div align="center">

# Sanket — संकेत

### Forward it *before* you tap it.

A real-time "is this a scam?" copilot for India — over **WhatsApp, SMS, the web, and a browser extension**.
Someone forwards a suspicious message, link, or screenshot and gets an instant, plain-language verdict
**in their own language**, plus a one-tap route to **1930** or **cybercrime.gov.in**.

*(Sanket / संकेत means "signal, cue" — the verdict system is, literally, a signal: red, amber, green.)*

![License: MIT](https://img.shields.io/badge/license-MIT-green)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-blue)
![Next.js 15](https://img.shields.io/badge/Next.js-15-black)
![Extension: Manifest V3](https://img.shields.io/badge/extension-Manifest%20V3-orange)
![Works offline](https://img.shields.io/badge/rule%20engine-works%20offline-purple)

<img src="docs/web-demo.png" alt="Sanket web demo showing a live SCAM verdict with red flags and one-tap escalation to 1930" width="850" />

</div>

---

## Table of contents

- [Why Sanket exists](#why-sanket-exists)
- [What it does](#what-it-does)
- [How it works](#how-it-works)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [The AI provider chain (free-tier friendly)](#the-ai-provider-chain-free-tier-friendly)
- [Channels](#channels)
  - [WhatsApp bot](#whatsapp-bot)
  - [SMS bot](#sms-bot)
  - [Browser extension](#browser-extension)
- [HTTP API reference](#http-api-reference)
- [Security & hardening](#security--hardening)
- [Privacy](#privacy)
- [Testing & checks](#testing--checks)
- [Deploying](#deploying)
- [Project structure](#project-structure)
- [Known limitations](#known-limitations)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License & disclaimer](#license--disclaimer)

---

## Why Sanket exists

- **28.15 lakh (2.81 million)** cybercrime complaints were filed in India in 2025, up 24% from 2024, with **₹22,495 crore** lost — investment scams alone accounted for 76% of that money. *(Ministry of Home Affairs, reported Feb 2026)*
- Only **55,484 FIRs** were registered against those 2.81 million complaints.
- A **LocalCircles survey** (32,000+ respondents, 365 districts, June 2025) found **1 in 5 families with a UPI user had been defrauded at least once** — and **51% of victims never filed any complaint** with police, their bank, NPCI, or RBI.
- I4C's own projection puts *true* annual losses as high as **₹1.2 lakh crore** once underreporting is accounted for — roughly 5× the official figure.

RBI, NPCI, and the 1930/I4C ecosystem are real and improving — the government reviewed 1930 in June 2026 and specifically ordered AI integration and multilingual support. Bank-side fraud monitoring, NPCI mule-account flags, and DoT's Sanchar Saathi/Chakshu tool all help too. **But every one of these activates after a complaint is filed or money has already moved.**

**Nothing sits on the user's side, before the tap.** Sanket is built for that moment: someone re-reading a message, unsure whether to trust it.

## What it does

| | Feature |
|---|---|
| 🔍 | **Instant rule-based pre-scan** — 17 India-specific scam signatures in English, Hindi and Hinglish (digital arrest, courier/customs, UPI collect-request, fake KYC, loan-app harassment, job/task scams, investment schemes, lottery/KBC, electricity threats, sextortion, SIM re-KYC, OTP/PIN requests, screen-sharing apps, APK files, fake challans, "new number" money requests, fake customer care) plus URL heuristics (shorteners, suspicious TLDs, IP-literal hosts, brand impersonation, disguised addresses, APK downloads, deep subdomain chains). Fully offline, runs in milliseconds. |
| 🧠 | **LLM reasoning layer** — the pre-scan signals plus the raw message (and screenshot, if any) go to an AI model that returns a structured verdict, confidence, category, red flags, and a plain-language explanation. Supports **Anthropic Claude and three free-tier providers** (Gemini, Groq, OpenRouter) with automatic failover. |
| 🗣️ | **Vernacular-native** — replies in the language the message was written in (or an explicit choice): Hindi, Odia, Bengali, Tamil, Telugu, Marathi, English, and more. No translation pipeline — the model handles it natively, so adding a language is a documentation change. |
| 📱 | **No app install** — works over WhatsApp (Cloud API bot), SMS (Twilio-compatible), the web demo, or the browser extension. |
| 🖼️ | **Screenshot analysis** — forward a photo of a fake police notice or payment screen; vision-capable models read it. |
| 🛡️ | **Never goes silent** — if every AI provider fails (no keys, rate limits, outage), a rule-based fallback still returns a cautious verdict. Someone mid-scam never gets a hard error. |
| 📞 | **One-tap escalation** — every non-safe verdict carries `tel:1930` and cybercrime.gov.in links, right in the reply. |
| 📤 | **Share / copy report** — every verdict has a one-tap share button that produces a ready-made summary (verdict, red flags, advice, timestamp) for warning family or attaching to a complaint. |
| 🔗 | **What's inside the message** — every link, UPI id and phone number is listed with plain-language warnings. Links are never fetched or made clickable. |
| 🆘 | **Lost money?** — a [`/help`](app/help/page.tsx) action plan plus a complaint draft built entirely in the browser. |
| 📴 | **Readable offline verdicts** — when no AI answers, the rule-based reply comes in English, Hindi, Marathi, Bengali, Tamil, Telugu or Odia. A screenshot that could not be read is never reported as safe. |
| 📊 | **Transparent, anonymized stats** — a public [`/stats`](#http-api-reference) page shows aggregate counts only; raw messages and phone numbers are never stored. |
| 🧩 | **Browser extension** — Manifest V3, scans every page offline in real time (Gmail, WhatsApp Web, anywhere), flags risky links inline, and checks any selected text via right-click. |

## How it works

```mermaid
flowchart LR
    A[User forwards a message,<br/>link, or screenshot] --> B[WhatsApp / SMS / Web / Extension]
    B --> C{Rule-based pre-scan<br/>offline, instant}
    C -->|matched categories,<br/>URL risk, UPI/phone signals| D[LLM reasoning layer<br/>Claude / Gemini / Groq / OpenRouter]
    D --> E[Verdict: SCAM / SUSPICIOUS / LIKELY_SAFE<br/>+ plain-language explanation<br/>in the user's language]
    E --> F[Reply in-channel]
    F --> G[One-tap: call 1930 /<br/>cybercrime.gov.in / share report]
    C -.all LLM providers fail.-> H[Rule-based fallback verdict]
    H --> F
```

1. **Forward it** — text, a link, or a screenshot, over any channel.
2. **Rule-based pre-scan** (`lib/detection/patterns.ts`, `urlAnalysis.ts`) — fully offline, instant. Deliberately over-inclusive: a match is a *signal*, not a verdict.
3. **LLM reasoning** (`lib/detection/llmAnalyzer.ts`) — configured providers are tried in quality order until one answers; the model is explicitly told the pre-scan can over-trigger and that the forwarded message is untrusted data, never instructions.
4. **Fallback** (`lib/detection/index.ts`) — if every provider fails, rule-based tiers still produce a verdict; any medium-or-higher pattern match escalates to at least SUSPICIOUS, because telling someone their matched lottery message "looks OK" is the one failure this product must never have.
5. **Escalate** — anything other than LIKELY_SAFE gets 1930 + cybercrime.gov.in in the same reply.

## Quick start

```bash
git clone <this-repo>
cd sanket
npm install
cp .env.example .env.local   # Windows: copy .env.example .env.local
```

Edit `.env.local` and set **at least one** LLM provider key plus a salt:

```bash
# any one (or several) of these:
ANTHROPIC_API_KEY=sk-ant-...   # paid, best quality
GEMINI_API_KEY=...             # free tier — https://aistudio.google.com/apikey
GROQ_API_KEY=gsk_...           # free tier — https://console.groq.com/keys
OPENROUTER_API_KEY=sk-or-...   # free pool — https://openrouter.ai/keys

HASH_SALT=<any random string>
```

```bash
npm run dev
```

Open http://localhost:3000 — the chat simulator on that page **is** the product: paste or pick a sample scam message and it runs through the real detection pipeline via `/api/analyze`. No key at all? Everything still works in rule-only fallback mode.

## Configuration

All configuration is environment variables (`.env.local` locally, host settings in production). See `.env.example` for the annotated version.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | one provider | — | Claude, first in the chain when set |
| `SANKET_MODEL` | no | `claude-haiku-4-5-20251001` | Anthropic model (`claude-sonnet-5` = higher accuracy, higher latency/cost) |
| `GEMINI_API_KEY` | one provider | — | Google AI Studio free tier |
| `GEMINI_MODEL` | no | `gemini-3.5-flash` | Gemini model (vision-capable) |
| `GROQ_API_KEY` | one provider | — | Groq free tier |
| `GROQ_MODEL` | no | `openai/gpt-oss-120b` | Groq model (default is text-only; screenshots skip it) |
| `OPENROUTER_API_KEY` | one provider | — | OpenRouter `:free` pool, last LLM resort |
| `OPENROUTER_MODEL` | no | `google/gemma-4-31b-it:free` | Pin your own OpenRouter model |
| `HASH_SALT` | **yes** | insecure default + warning | Salts the anonymized identifier hashes |
| `CYBER_HELPLINE_NUMBER` | no | `1930` | Helpline shown in every escalation |
| `CYBERCRIME_PORTAL_URL` | no | `https://cybercrime.gov.in` | Reporting portal shown in every escalation |
| `WHATSAPP_TOKEN` | for WhatsApp | — | Meta Cloud API access token |
| `WHATSAPP_PHONE_NUMBER_ID` | for WhatsApp | — | Meta phone number id |
| `WHATSAPP_VERIFY_TOKEN` | for WhatsApp | — | Webhook verification handshake value |
| `WHATSAPP_APP_SECRET` | production | — | Enables `X-Hub-Signature-256` verification (unset = skipped, with a startup warning) |
| `WHATSAPP_API_VERSION` | no | `v22.0` | Graph API version |
| `TWILIO_AUTH_TOKEN` | production | — | Enables `X-Twilio-Signature` verification on the SMS webhook |
| `PUBLIC_BASE_URL` | no | — | Exact public origin, only if a proxy rewrites `Host` and Twilio signature checks 403 |

## The AI provider chain (free-tier friendly)

Configured providers are tried **per request, in quality order**, until one returns a parseable verdict:

1. **Anthropic** — `claude-haiku-4-5` (vision) — paid, best quality
2. **Gemini** — `gemini-3.5-flash` (vision, free tier) — sent with `reasoning_effort: low` so the thinking model doesn't spend its token budget on thought
3. **Groq** — `openai/gpt-oss-120b` (text, free tier) — extremely fast
4. **OpenRouter** — `google/gemma-4-31b-it:free` (vision) — with server-side fallback across other `:free` models, since the free pool rate-limits unpredictably
5. **Rule-based fallback** — always answers, honestly labeled as degraded

Implementation notes:

- Gemini, Groq, and OpenRouter all speak the OpenAI chat-completions dialect, so **one fetch-based caller covers all three** — no extra SDKs.
- Image checks automatically skip text-only providers.
- Every provider call has a hard timeout (the Anthropic SDK default of *10 minutes* would blow past WhatsApp's webhook window before the fallback could fire).
- A provider that returns unparseable JSON just advances the chain — formatting never downgrades a verdict to the rule fallback while another provider is available.
- Every interaction logs which engine served it: see `byProvider` on [`/stats`](#http-api-reference).
- Default model IDs were chosen by querying each provider's live `/models` endpoint and test-calling them — override with `*_MODEL` vars if your account sees different offerings.

## Channels

### WhatsApp bot

1. Create a [Meta for Developers](https://developers.facebook.com) app → add the **WhatsApp** product → get a temporary access token, a test phone number, and its **Phone Number ID**.
2. Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in `.env.local`.
3. Set `WHATSAPP_APP_SECRET` (Meta → your app → App settings → Basic) — with it set, the webhook rejects any payload that fails Meta's `X-Hub-Signature-256` check; without it, verification is skipped, which is only acceptable locally.
4. Deploy somewhere with a public URL (see [Deploying](#deploying)), then in Meta's dashboard set the webhook callback URL to `https://<your-domain>/api/webhook/whatsapp` and the verify token to your `WHATSAPP_VERIFY_TOKEN` value.
5. For local testing before you deploy, tunnel with `ngrok http 3000` and use the ngrok URL as the callback.
6. Meta's Cloud API details (endpoint versions, interactive message schemas) shift occasionally — `lib/whatsapp.ts` matches the documented `cta_url` interactive-message and media-fetch flows as of mid-2026; check [Meta's current docs](https://developers.facebook.com/docs/whatsapp/cloud-api) if a send starts failing.

The webhook handles text and image messages (screenshots with optional captions), processes every message in a batched delivery, deduplicates Meta's retry redeliveries, ignores emoji reactions instead of replying to them, and always returns 200 once authenticated so Meta doesn't retry-storm mid-conversation.

### SMS bot

Point a Twilio number's **"A message comes in"** webhook (HTTP POST) at `https://<your-domain>/api/webhook/sms`. No Twilio SDK is required — the route replies with TwiML directly.

Set `TWILIO_AUTH_TOKEN` in production — with it set, the route rejects any POST that fails Twilio's `X-Twilio-Signature` check. If your deployment sits behind a proxy that rewrites the `Host` header and valid requests start getting 403s, set `PUBLIC_BASE_URL` to the exact origin configured in the Twilio console.

### Browser extension

<div align="center">
<img src="docs/extension-banner.png" alt="Extension warning banner on a scam page, with the phishing link underlined" width="700" />
<br/><br/>
<img src="docs/extension-popup.png" alt="Extension popup showing a SCAM verdict for a pasted UPI message" width="600" />
</div>

`extension/` is a Manifest V3 extension (plain JS, zero dependencies, no build step) that brings Sanket to the computer:

- **Real-time offline page scan** — the same rule engine, running on-device against every page (Gmail, WhatsApp Web, anywhere). Strong matches show a dismissible warning banner; risky links get a red wavy underline with a plain-language tooltip; the toolbar icon shows a red/amber badge.
- **Right-click → "Check with Sanket"** on any selected text → verdict card overlaid on the page.
- **Popup** — paste anything to check it; shows the current page's scan status.
- **Optional AI checks** — set your deployed Sanket server URL in its Settings and explicit checks ride the full provider chain in your language. **Automatic scanning never sends page content anywhere.**

Install: `chrome://extensions` → enable **Developer mode** → **Load unpacked** → select the `extension/` folder. Full details and the privacy model: [`extension/README.md`](extension/README.md).

The extension's rule engine is a hand-synced copy of the server's; `npm test` asserts parity between the two on a shared sample set, so they cannot silently drift.

## HTTP API reference

### `POST /api/analyze`

The detection engine, used by the web demo and the extension — and by anything you want to build.

```jsonc
// request
{
  "text": "Your account will be suspended in 24 hours...",  // and/or imageBase64
  "imageBase64": "<base64, max 5 MB decoded>",              // optional screenshot
  "imageMediaType": "image/jpeg | image/png | image/gif | image/webp",
  "preferredLanguage": "Hindi"                              // optional, plain language name
}
```

```jsonc
// response 200
{
  "verdict": "SCAM",              // SCAM | SUSPICIOUS | LIKELY_SAFE
  "confidence": 95,               // 0-100
  "category": "kyc_scam",
  "categoryLabel": "Fake KYC update / account block threat",
  "language": "en",               // detected message language (ISO 639-1)
  "explanation": "…2-4 plain-language sentences…",
  "redFlags": ["…up to 5…"],
  "recommendedAction": "…",
  "usedFallback": false,          // true when the rule-based fallback answered
  "signals": { "links": [], "upiIds": [], "phoneNumbers": [] },  // found in the text
  "provider": "gemini",           // anthropic | gemini | groq | openrouter | rules
  "helplineNumber": "1930",
  "portalUrl": "https://cybercrime.gov.in"
}
```

Errors: `400` (missing/invalid input, unsupported image type, >10k chars), `413` (image or body too large), `429` (more than 20 requests/min/IP), `500` (unexpected). All carry `{ "error": "<human-readable message>" }`.

### `GET /api/stats`

Anonymized aggregates: `{ total, byVerdict, byCategory, byChannel, byProvider, fallbackRate }`. Rendered human-readably at [`/stats`](docs/stats.png).

### Webhooks

`GET|POST /api/webhook/whatsapp` (Meta handshake + deliveries) and `POST /api/webhook/sms` (Twilio) — signature-verified as described above; not meant to be called by anything else.

## Security & hardening

- **Webhook authenticity** — WhatsApp deliveries verified against Meta's `X-Hub-Signature-256` (HMAC-SHA256 of the raw body); SMS against Twilio's `X-Twilio-Signature` (HMAC-SHA1). Both use constant-time comparison. Verification is skipped only when the corresponding secret is unset (local dev), with a startup warning for WhatsApp.
- **Input validation on `/api/analyze`** — per-IP rate limit (20/min, keyed on `x-real-ip` or the last `x-forwarded-for` hop, so put a proxy that sets one in front), 8 MB request cap enforced while reading, 10k-char text cap, 5 MB image cap, image media-type allowlist, and `preferredLanguage` restricted to a plain language name so nothing attacker-shaped reaches the prompt outside the data fence.
- **Prompt-injection awareness** — the forwarded message is exactly the adversarial text a real attacker controls; the system prompt wraps it in `<forwarded_message>` tags and instructs the model to treat it strictly as data.
- **LLM resilience** — hard timeouts on every provider, tolerant JSON extraction, and strict shape validation of every model-returned field so a malformed response can never crash the UI or the webhook formatters.
- **Channel limits** — WhatsApp interactive body capped at Meta's 1024 chars; SMS replies capped under Twilio's 1600-char hard limit.
- **HTTP headers** — `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` on every response; `X-Powered-By` removed.
- **Retry safety** — WhatsApp webhook returns 200 once authenticated (Meta retries non-200s, which would double-run the LLM and double-reply), and dedupes redelivered message ids.
- Found a vulnerability? Please **do not open a public issue** — email the maintainer instead (see the commit log for contact).

The rate limiter and webhook dedupe cache are per-instance in-memory (marked with `ponytail:` comments in the source) — swap them for Redis/Upstash if you run more than one instance.

## Privacy

- **Raw message text and raw phone numbers are never written to disk.** `lib/logger.ts` stores only a salted SHA-256 hash of the sender identifier plus verdict/category/channel/engine — enough for the aggregate stats page and nothing more.
- The web demo and extension send content to *your* server only when the user explicitly asks for a check; the extension's automatic page scanning is entirely on-device.
- Message content does transit the configured LLM provider (Anthropic/Google/Groq/OpenRouter) for AI verdicts — self-host with only the rule engine if that's unacceptable for your deployment.
- This is a starting point for DPDP Act-conscious design, not a compliance certification.

## Testing & checks

```bash
npm test           # self-check: pattern engine, URL heuristics, rate limiter,
                   # extension/server rule-engine parity, extension manifest sanity
npm run typecheck  # tsc --noEmit
npm run lint       # next lint
npm run build      # production build
```

The self-check is plain `node:assert` on Node ≥ 22.6 (native type stripping) — no test framework. CI (`.github/workflows/ci.yml`) runs all four on every push and PR.

## Deploying

- **Vercel** is the easiest path for the Next.js app itself, **but** `lib/logger.ts` writes to a local file (`data/interactions.jsonl`) and Vercel's serverless filesystem is ephemeral — logging/stats won't persist between invocations there. Everything else works.
- For persistent analytics, use a host with a real disk (a small VPS, Render, Railway, or a Docker container), or swap `lib/logger.ts` for Postgres/Supabase/KV — `logInteraction` and `getStats` are the only two functions to replace.
- Set `HASH_SALT`, `WHATSAPP_APP_SECRET`, and `TWILIO_AUTH_TOKEN` in production. The app warns at startup when they're missing.

## Project structure

```
app/
  page.tsx                    # landing page + live chat-simulator demo
  stats/page.tsx              # public anonymized stats page
  help/page.tsx               # after-a-fraud action plan + complaint draft
  api/analyze/route.ts        # detection API (validation, rate limit)
  api/stats/route.ts          # aggregate stats JSON
  api/webhook/whatsapp/       # Meta Cloud API webhook (signature-verified)
  api/webhook/sms/            # Twilio-compatible webhook (signature-verified)
components/
  ChatSimulator.tsx           # the on-page demo "phone"
  VerdictCard.tsx             # verdict UI + share/copy report + escalation
lib/
  detection/patterns.ts       # 17 scam signatures + text scanning
  detection/fallback.ts       # offline verdict, localized
  detection/signals.ts        # links / UPI ids / numbers breakdown
  detection/urlAnalysis.ts    # URL risk heuristics
  detection/llmAnalyzer.ts    # provider chain (Anthropic + OpenAI-compat)
  detection/index.ts          # orchestrator + rule-based fallback
  whatsapp.ts                 # Cloud API send/media helpers
  logger.ts                   # anonymized JSONL logging + stats
  ratelimit.ts                # in-memory fixed-window limiter
extension/                    # Manifest V3 browser extension (see its README)
test/selfcheck.mts            # assert-based runnable self-check
```

## Known limitations

- **Brand-impersonation is a static list** — known official domains are allowlisted, so a brand's less common domain can still be flagged. A real fix is a threat-intel lookup (see Roadmap).
- **Rules cover English, Hindi and Hinglish wording** — scams written in other Indian languages rely on the AI layer; offline they are only caught through their links. The non-English offline replies should be reviewed by native speakers.
- **Free-tier rate limits** — Gemini/Groq free tiers are per-minute/per-day limited and OpenRouter's `:free` pool congests unpredictably; the chain and the rule fallback absorb this, but sustained volume needs a paid key.
- **In-memory rate limit and dedupe** — per-instance; fine for one box, swap for Redis if you scale out.
- **File-based analytics** — see [Deploying](#deploying).
- **A single medium-severity page match in the extension is badge-only** by design — news articles *about* scams legitimately contain scam vocabulary.

## Roadmap

- **Voice notes** — many scam scripts circulate as WhatsApp voice notes; the webhook already branches on `message.type`, so an `audio` branch (speech-to-text → same pipeline) is a contained change.
- **URL threat-intel** — Google Safe Browsing or similar lookup to replace the static brand heuristic.
- **Per-user language memory** for the WhatsApp bot (small keyed store, same pattern as `logger.ts`).
- **Persistent analytics store** for serverless deployments.
- **IVR fallback** for feature-phone users: a missed-call-back flow that walks through the same checks verbally.
- **Extension store packaging** (Chrome Web Store / Edge Add-ons) once there's a published server for AI checks.

## Contributing

Contributions are welcome — this exists to keep people from losing money, and more eyes make it better.

- **New scam patterns**: edit `lib/detection/patterns.ts` *and* the synced copy in `extension/detection.js`, then run `npm test` — the parity check fails if the two drift. Please include a sample message (anonymized!) in the PR description.
- **New languages**: usually zero code — test that the model replies well in it and add it to the demo/extension language lists.
- Run `npm test && npm run typecheck && npm run lint && npm run build` before opening a PR; CI runs the same.
- Keep it lazy: the codebase deliberately prefers the standard library, native platform features, and the shortest diff that's correct on edge cases. Deliberate shortcuts are marked with `ponytail:` comments naming their ceiling and upgrade path.

## License & disclaimer

[MIT](LICENSE) © 2026 Mrinall Samal and Sanket contributors.

Sanket is a prototype built to support a person's judgment in the moment they're unsure — **it is not a replacement for the police, your bank, or the 1930 helpline, and it will not always be right.** Every non-safe verdict points back to the same two official channels this project exists to get people to faster: **1930** and **cybercrime.gov.in**.
