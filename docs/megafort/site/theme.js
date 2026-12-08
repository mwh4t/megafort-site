(() => {
  const KEY = 'megafort-site-theme';
  const root = document.documentElement;
  const media = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)');

  function preferred() {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {}
    return media && media.matches ? 'light' : 'dark';
  }

  function apply(theme) {
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    const btn = document.querySelector('[data-theme-toggle]');
    if (btn) {
      btn.textContent = theme === 'dark' ? 'светлая тема' : 'тёмная тема';
      btn.setAttribute('aria-pressed', theme === 'light' ? 'true' : 'false');
    }
  }

  apply(preferred());

  document.addEventListener('DOMContentLoaded', () => {
    apply(preferred());
    const btn = document.querySelector('[data-theme-toggle]');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const next = root.dataset.theme === 'light' ? 'dark' : 'light';
      try {
        localStorage.setItem(KEY, next);
      } catch {}
      apply(next);
    });
  });

  if (media && media.addEventListener) {
    media.addEventListener('change', (e) => {
      try {
        if (localStorage.getItem(KEY)) return;
      } catch {}
      apply(e.matches ? 'light' : 'dark');
    });
  }
})();
