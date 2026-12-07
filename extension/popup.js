// Popup: paste-to-check plus the current page's scan status. All checks go
// through the service worker so popup and context menu share one code path.
const $ = (id) => document.getElementById(id);

const VERDICT_META = {
  SCAM: { label: 'SCAM', cls: 'scam' },
  SUSPICIOUS: { label: 'SUSPICIOUS', cls: 'suspicious' },
  LIKELY_SAFE: { label: 'LIKELY SAFE', cls: 'safe' },
};

function renderResult(result) {
  const meta = VERDICT_META[result.verdict] || VERDICT_META.SUSPICIOUS;
  const box = $('result');
  box.hidden = false;
  box.className = meta.cls;
  $('verdict-label').textContent = meta.label;
  $('verdict-confidence').textContent = `${result.confidence}% confidence`;
  $('explanation').textContent = result.explanation || '';
  $('action').textContent = result.recommendedAction || '';
  const flags = $('flags');
  flags.replaceChildren();
  for (const f of (result.redFlags || []).slice(0, 5)) {
    const li = document.createElement('li');
    li.textContent = String(f);
    flags.appendChild(li);
  }
  $('escalate').hidden = result.verdict === 'LIKELY_SAFE';
  $('source').textContent =
    result.source === 'server' ? 'Checked with Sanket AI' : 'Offline rule check (set a server URL in Settings for AI checks)';
}

$('check').addEventListener('click', async () => {
  const text = $('input').value.trim();
  if (!text) return;
  $('check').disabled = true;
  $('error').hidden = true;
  $('check').textContent = 'Checking…';
  try {
    const result = await chrome.runtime.sendMessage({ type: 'sanket-check-text', text });
    if (!result) throw new Error('no response');
    renderResult(result);
  } catch {
    $('result').hidden = true;
    $('error').textContent = 'The check did not run. Close this popup and try again.';
    $('error').hidden = false;
  } finally {
    $('check').disabled = false;
    $('check').textContent = 'Check it';
  }
});

$('input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('check').click();
});

$('open-options').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

// Current-page status, if our content script is running there.
chrome.tabs.query({ active: true, currentWindow: true }).then(async ([tab]) => {
  if (!tab?.id) return;
  try {
    const signal = await chrome.tabs.sendMessage(tab.id, { type: 'sanket-status' });
    if (!signal) return;
    const el = $('page-status');
    el.hidden = false;
    if (signal.level === 'none') {
      el.textContent = 'This page: no known scam patterns detected.';
      el.className = 'status ok';
    } else {
      const names = signal.categories.map((c) => c.label).slice(0, 2).join(', ') || 'risky links';
      el.textContent = `This page: warning signs found (${names}).`;
      el.className = `status ${signal.level === 'high' ? 'bad' : 'warn'}`;
    }
  } catch {
    // no content script on this tab (chrome:// etc.) - just omit the status line
  }
});
