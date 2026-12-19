// Turns each skill into a toggle. Selecting one highlights the jobs and projects
// (in the "Where it was used" list) that provide evidence for it.

export function initSkills(root) {
  if (!root) return null;
  const items = [...root.querySelectorAll('[data-evidence-id]')];
  const status = root.querySelector('[data-evidence-status]');
  const buttons = [];

  for (const skill of root.querySelectorAll('.skill[data-evidence]')) {
    const name = skill.querySelector('.skill__name');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'skill__button';
    button.setAttribute('aria-pressed', 'false');
    button.dataset.evidence = skill.dataset.evidence;
    button.textContent = name.textContent;
    name.replaceWith(button);
    buttons.push(button);
  }

  const labelFor = (id) => items.find((i) => i.dataset.evidenceId === id)?.querySelector('a')?.textContent ?? id;

  function select(button) {
    const active = button && button.getAttribute('aria-pressed') !== 'true' ? button : null;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === active));
    const ids = active ? active.dataset.evidence.split(' ') : [];
    for (const item of items) {
      const match = ids.includes(item.dataset.evidenceId);
      item.classList.toggle('is-match', match);
      item.classList.toggle('is-dim', Boolean(active) && !match);
    }
    root.classList.toggle('has-selection', Boolean(active));
    status.textContent = active
      ? `${active.textContent}: used in ${ids.map(labelFor).join(', ')}.`
      : 'Select a skill to highlight where I used it.';
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('.skill__button');
    if (button) select(button);
  });

  root.classList.add('is-enhanced');
  select(null);
  return { select };
}
