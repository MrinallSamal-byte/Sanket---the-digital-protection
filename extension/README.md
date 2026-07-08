# Sanket browser extension

Real-time scam protection in the browser: the same rule engine as the Sanket web app, running **fully offline** against every page you visit — Gmail, WhatsApp Web, anywhere messages appear — plus an optional AI deep-check against your own Sanket server.

## What it does

- **Automatic page scan (offline, on-device)** — watches page text for the 12 India-focused scam patterns (digital arrest, UPI collect-request, fake KYC, lottery/KBC, job scams…) and scores every link (brand impersonation, shorteners, suspicious TLDs, IP hosts). Strong matches show a dismissible warning banner; risky links get a red wavy underline with a plain-language tooltip; the toolbar icon shows a red/amber badge.
- **Right-click → "Check with Sanket"** — checks any selected text (an email, a DM, a forwarded message) and shows a verdict card on the page.
- **Popup** — paste anything, get a verdict; also shows the current page's scan status.

## Privacy model

- Automatic scanning never sends anything anywhere. It is pure local pattern matching.
- Text is sent over the network **only** when you explicitly check it (right-click or popup) **and** you have configured a Sanket server URL in Settings. No server URL → everything stays offline and you get the rule-based verdict.
- No browsing history is stored, no analytics, no third-party calls.

## Install (unpacked, for now)

1. Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**.
2. **Load unpacked** → select this `extension/` folder.
3. Optional: in the extension's Settings, set your deployed Sanket server URL to enable AI checks in your language.

## Architecture notes

- Manifest V3, plain JS, zero dependencies, no build step.
- `detection.js` is a hand-synced port of `lib/detection/patterns.ts` + `urlAnalysis.ts`; `npm test` at the repo root asserts parity between the two copies so they can't silently drift.
- A single medium-severity match is badge-only, not a banner — news articles *about* scams legitimately contain this vocabulary. Banners need high severity or corroborating signals, and dismissing one keeps it dismissed unless something worse appears.
- The extension's own banner text names scam categories; the scanner walks text nodes with a filter that skips `[data-sanket-ui]` subtrees so it can never trigger on itself.
