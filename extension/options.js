const DEFAULTS = { serverUrl: '', language: 'auto', autoScan: true };

chrome.storage.sync.get(DEFAULTS, (s) => {
  document.getElementById('serverUrl').value = s.serverUrl;
  document.getElementById('language').value = s.language;
  document.getElementById('autoScan').checked = s.autoScan;
});

document.getElementById('save').addEventListener('click', () => {
  let serverUrl = document.getElementById('serverUrl').value.trim();
  // only http(s) origins make sense; anything else would just fail later
  if (serverUrl && !/^https?:\/\//i.test(serverUrl)) serverUrl = 'https://' + serverUrl;
  chrome.storage.sync.set(
    {
      serverUrl,
      language: document.getElementById('language').value,
      autoScan: document.getElementById('autoScan').checked,
    },
    () => {
      document.getElementById('serverUrl').value = serverUrl;
      const saved = document.getElementById('saved');
      saved.style.visibility = 'visible';
      setTimeout(() => (saved.style.visibility = 'hidden'), 1500);
    }
  );
});
