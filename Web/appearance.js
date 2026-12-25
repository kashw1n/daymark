// Resolve before the first paint. Appearance is independent of calendar data.
(() => {
  const native = window.webkit?.messageHandlers?.daymark;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const key = 'daymark.appearance';
  let choice = window.initialAppearance;
  if (!native) {
    try { choice = localStorage.getItem(key); } catch {}
  }
  if (!['light', 'dark', 'system'].includes(choice)) choice = 'light';

  function apply() {
    const dark = choice === 'dark' || (choice === 'system' && system.matches);
    document.documentElement.classList.toggle('dark', dark);
  }
  apply();
  system.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('appearance');
    select.value = choice;
    select.onchange = () => {
      choice = select.value;
      apply();
      if (native) native.postMessage({action:'appearance', choice});
      else {
        try { localStorage.setItem(key, choice); }
        catch { storageError('Could not save the appearance preference.'); }
      }
    };
  });
})();
