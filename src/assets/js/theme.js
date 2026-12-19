// Theme toggle. The saved choice is applied before first paint by the inline
// script in base.njk; with no saved choice the page follows the system setting.

const STORAGE_KEY = 'theme';

function currentTheme(root, media) {
  return root.dataset.theme || (media.matches ? 'dark' : 'light');
}

export function initThemeToggle(button, { root = document.documentElement, storage = window.localStorage, media = window.matchMedia('(prefers-color-scheme: dark)') } = {}) {
  if (!button) return;
  const label = button.querySelector('[data-theme-label]');

  function render() {
    const theme = currentTheme(root, media);
    const next = theme === 'dark' ? 'light' : 'dark';
    label.textContent = `Switch to ${next} theme`;
    button.dataset.current = theme;
  }

  button.addEventListener('click', () => {
    const next = currentTheme(root, media) === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try { storage.setItem(STORAGE_KEY, next); } catch { /* storage unavailable: choice lasts this visit */ }
    render();
  });
  media.addEventListener('change', render);

  button.hidden = false;
  render();
}
