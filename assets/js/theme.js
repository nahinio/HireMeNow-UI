/* ============================================================
   THEME.JS — Light / Dark Mode Toggle
   Persists choice to localStorage. Applies before render.
   ============================================================ */

(function () {
  const KEY = 'hmn_theme';
  const root = document.documentElement;

  /* Apply saved theme immediately (prevents flash) */
  const saved = localStorage.getItem(KEY);
  if (saved === 'light') root.setAttribute('data-theme', 'light');

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('theme-toggle');
    if (!btn) return;

    syncIcon();

    btn.addEventListener('click', () => {
      const isLight = root.getAttribute('data-theme') === 'light';
      if (isLight) {
        root.removeAttribute('data-theme');
        localStorage.setItem(KEY, 'dark');
      } else {
        root.setAttribute('data-theme', 'light');
        localStorage.setItem(KEY, 'light');
      }
      syncIcon();
    });

    function syncIcon() {
      const isLight = root.getAttribute('data-theme') === 'light';
      /* Show moon in light mode (to switch to dark), sun in dark mode (to switch to light) */
      btn.innerHTML = isLight
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
             <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
           </svg>`
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
             <circle cx="12" cy="12" r="5"/>
             <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
             <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
             <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
             <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
           </svg>`;
    }
  });
})();
