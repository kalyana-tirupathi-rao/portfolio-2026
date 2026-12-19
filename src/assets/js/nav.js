// Marks the nav link for the section currently in view.

export function initActiveNav(nav, { root = document } = {}) {
  if (!nav || !('IntersectionObserver' in window)) return;
  const links = new Map([...nav.querySelectorAll('a[data-nav]')].map((a) => [a.dataset.nav, a]));
  const sections = [...root.querySelectorAll('main > section')];
  if (!sections.length) return;

  function mark(id) {
    for (const [key, link] of links) {
      if (key === id) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  }

  // A thin band across the middle of the viewport decides which section is "current".
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) mark(links.has(entry.target.id) ? entry.target.id : null);
    }
  }, { rootMargin: '-45% 0px -54% 0px' });

  for (const section of sections) observer.observe(section);
}
