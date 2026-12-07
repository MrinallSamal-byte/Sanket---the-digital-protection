// Sanket content script: scans the visible page OFFLINE for scam patterns
// and risky links, shows a dismissible warning banner, and renders verdict
// overlays for context-menu / popup checks. No page content ever leaves the
// device from this file.
(function () {
  'use strict';
  if (window.top !== window) return; // top frame only (matches manifest)

  const D = globalThis.SanketDetect;
  const MAX_TEXT_CHARS = 200000;
  const MAX_LINKS_PER_PASS = 800;
  const RESCAN_DEBOUNCE_MS = 1500;

  let lastSignal = { level: 'none', categories: [], riskyLinkCount: 0 };
  let bannerKey = null; // what the visible banner says, to avoid re-rendering it
  let dismissedAtLevel = null; // once dismissed, only a HIGHER level re-shows the banner
  let scanTimer = null;

  // ---- text collection ----------------------------------------------------
  // TreeWalker instead of body.textContent so our own banner/overlay text
  // (which names scam categories!) can't feed back into the next scan.
  function collectText() {
    if (!document.body) return '';
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const tag = parent.tagName;
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') return NodeFilter.FILTER_REJECT;
        if (parent.closest('[data-sanket-ui]')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const chunks = [];
    let total = 0;
    let node;
    while ((node = walker.nextNode()) && total < MAX_TEXT_CHARS) {
      const value = node.nodeValue;
      if (value && value.trim()) {
        chunks.push(value);
        total += value.length;
      }
    }
    return chunks.join(' ').slice(0, MAX_TEXT_CHARS);
  }

  // ---- link scanning --------------------------------------------------------
  function scanLinks() {
    const links = document.querySelectorAll('a[href^="http"]:not([data-sanket-checked])');
    let checked = 0;
    for (const a of links) {
      if (checked++ >= MAX_LINKS_PER_PASS) break;
      a.setAttribute('data-sanket-checked', '1');
      const sig = D.analyzeUrl(a.href);
      if (sig.riskScore >= 50) {
        a.classList.add('sanket-risky-link');
        const reasons = [
          sig.brandImpersonation && `looks like it imitates "${sig.brandImpersonation}"`,
          sig.isShortener && 'shortened URL hides the destination',
          sig.suspiciousTld && 'domain ending often used in scams',
          sig.isIpAddress && 'raw IP address instead of a site name',
          sig.excessiveSubdomains && 'unusually long domain chain',
        ].filter(Boolean).join('; ');
        a.title = `Sanket warning: ${reasons}. Be careful before opening.`;
      }
    }
    return document.getElementsByClassName('sanket-risky-link').length;
  }

  // ---- banner -----------------------------------------------------------------
  const LEVEL_ORDER = { none: 0, medium: 1, high: 2 };

  function renderBanner(signal) {
    removeBanner();
    const banner = document.createElement('div');
    banner.id = 'sanket-banner';
    banner.setAttribute('data-sanket-ui', '1');
    banner.className = signal.level === 'high' ? 'sanket-banner-high' : 'sanket-banner-medium';
    banner.setAttribute('role', 'alert');

    const label = signal.categories.length
      ? signal.categories.map((c) => c.label).slice(0, 2).join(' / ')
      : 'risky links';
    const strong = document.createElement('strong');
    strong.textContent = signal.level === 'high' ? 'Likely scam content on this page. ' : 'Be careful on this page. ';
    const msg = document.createElement('span');
    msg.textContent =
      `Text here matches a known pattern (${label}). ` +
      'If this is a message someone sent you, do not click links, share OTPs/PINs, or pay anyone. ' +
      'Lost money already? Call 1930.';

    const report = document.createElement('a');
    report.href = 'https://cybercrime.gov.in';
    report.target = '_blank';
    report.rel = 'noopener noreferrer';
    report.textContent = 'cybercrime.gov.in';
    report.className = 'sanket-banner-link';

    const close = document.createElement('button');
    close.textContent = '×';
    close.setAttribute('aria-label', 'Dismiss Sanket warning');
    close.className = 'sanket-banner-close';
    close.addEventListener('click', () => {
      dismissedAtLevel = signal.level;
      removeBanner();
    });

    banner.append(strong, msg, report, close);
    document.documentElement.appendChild(banner);
    bannerKey = keyOf(signal);
  }

  const keyOf = (signal) => `${signal.level}:${signal.categories.map((c) => c.id).join(',')}`;

  function removeBanner() {
    document.getElementById('sanket-banner')?.remove();
    bannerKey = null;
  }

  // ---- verdict overlay (context menu / popup results) --------------------------
  function showOverlay(result, loading) {
    document.getElementById('sanket-overlay')?.remove();
    const box = document.createElement('div');
    box.id = 'sanket-overlay';
    box.setAttribute('data-sanket-ui', '1');
    box.setAttribute('role', 'status');

    if (loading) {
      box.className = 'sanket-overlay sanket-overlay-loading';
      box.textContent = 'Sanket: checking…';
      document.documentElement.appendChild(box);
      return;
    }

    const cls = { SCAM: 'scam', SUSPICIOUS: 'suspicious', LIKELY_SAFE: 'safe' }[result.verdict] || 'suspicious';
    box.className = `sanket-overlay sanket-overlay-${cls}`;

    const head = document.createElement('div');
    head.className = 'sanket-overlay-head';
    const title = document.createElement('strong');
    title.textContent = { SCAM: 'SCAM', SUSPICIOUS: 'SUSPICIOUS', LIKELY_SAFE: 'LIKELY SAFE' }[result.verdict] || 'SUSPICIOUS';
    const conf = document.createElement('span');
    conf.textContent = ` ${result.confidence}% confidence`;
    const close = document.createElement('button');
    close.textContent = '×';
    close.setAttribute('aria-label', 'Close');
    close.className = 'sanket-overlay-close';
    close.addEventListener('click', () => box.remove());
    head.append(title, conf, close);

    const body = document.createElement('p');
    body.textContent = result.explanation || '';
    const action = document.createElement('p');
    action.className = 'sanket-overlay-action';
    action.textContent = result.recommendedAction || '';

    box.append(head, body);
    if (Array.isArray(result.redFlags) && result.redFlags.length) {
      const flags = document.createElement('ul');
      for (const f of result.redFlags.slice(0, 5)) {
        const li = document.createElement('li');
        li.textContent = String(f);
        flags.appendChild(li);
      }
      box.appendChild(flags);
    }
    box.appendChild(action);

    if (result.verdict !== 'LIKELY_SAFE') {
      const links = document.createElement('div');
      links.className = 'sanket-overlay-links';
      const helpline = document.createElement('a');
      helpline.href = 'tel:1930';
      helpline.textContent = 'Call 1930';
      const portal = document.createElement('a');
      portal.href = 'https://cybercrime.gov.in';
      portal.target = '_blank';
      portal.rel = 'noopener noreferrer';
      portal.textContent = 'File at cybercrime.gov.in';
      links.append(helpline, portal);
      box.appendChild(links);
    }

    const source = document.createElement('p');
    source.className = 'sanket-overlay-source';
    source.textContent = result.source === 'server' ? 'Checked with Sanket AI' : 'Offline rule check (AI not configured or unreachable)';
    box.appendChild(source);

    document.documentElement.appendChild(box);
  }

  // ---- scan loop -------------------------------------------------------------
  function scan() {
    const text = collectText();
    const riskyLinkCount = scanLinks();
    const signal = D.pageSignal(D.scanText(text), riskyLinkCount);
    lastSignal = signal;

    chrome.runtime.sendMessage({ type: 'sanket-page-signal', level: signal.level }).catch(() => {});

    const worseThanDismissed = !dismissedAtLevel || LEVEL_ORDER[signal.level] > LEVEL_ORDER[dismissedAtLevel];
    if (!signal.showBanner) removeBanner();
    else if (worseThanDismissed && keyOf(signal) !== bannerKey) renderBanner(signal);
  }

  function scheduleScan() {
    clearTimeout(scanTimer);
    scanTimer = setTimeout(scan, RESCAN_DEBOUNCE_MS);
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'sanket-verdict') showOverlay(msg.result, false);
    else if (msg.type === 'sanket-checking') showOverlay(null, true);
    else if (msg.type === 'sanket-status') sendResponse(lastSignal);
  });

  chrome.storage.sync.get({ autoScan: true }, ({ autoScan }) => {
    if (!autoScan) return; // overlays for explicit checks still work above
    scan();
    new MutationObserver((mutations) => {
      // Ignore churn caused by our own UI - including adding or removing the
      // banner itself, whose mutation target is <html>, not our element.
      const isOurs = (n) => n instanceof Element && !!n.closest('[data-sanket-ui]');
      const ownChange = (m) =>
        isOurs(m.target) ||
        (m.type === 'childList' && [...m.addedNodes, ...m.removedNodes].every((n) => n instanceof Element && n.hasAttribute('data-sanket-ui')));
      if (mutations.every(ownChange)) return;
      scheduleScan();
    }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
  });
})();
