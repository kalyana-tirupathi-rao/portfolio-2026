// Turns the server-rendered pipeline diagram (links + a list of descriptions) into
// toggle buttons that show one description at a time. Arrow keys move between nodes.

export function initPipeline(root, { reducedMotion = false } = {}) {
  const map = root.querySelector('.pipeline__map');
  const details = root.querySelector('.pipeline__details');
  const links = [...root.querySelectorAll('a.pipeline__node')];
  if (!map || !details || links.length === 0) return null;

  details.id = details.id || 'pipeline-details';
  details.setAttribute('aria-live', 'polite');

  const buttons = links.map((link) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = link.className;
    button.dataset.node = link.dataset.node;
    button.dataset.stage = link.dataset.stage;
    button.setAttribute('aria-controls', details.id);
    button.setAttribute('aria-pressed', 'false');
    button.append(...link.childNodes);
    link.replaceWith(button);
    return button;
  });

  const panels = new Map([...root.querySelectorAll('[data-panel]')].map((p) => [p.dataset.panel, p]));

  function select(id) {
    const button = buttons.find((b) => b.dataset.node === id);
    if (!button) return;
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === button));
    for (const [key, panel] of panels) panel.hidden = key !== id;
    // Restart the batch animation: the "run" travels up to the selected stage.
    map.dataset.activeStage = button.dataset.stage;
    if (!reducedMotion) {
      map.classList.remove('is-running');
      void map.offsetWidth;
      map.classList.add('is-running');
    }
  }

  root.addEventListener('click', (event) => {
    const button = event.target.closest('button.pipeline__node');
    if (button) select(button.dataset.node);
  });

  root.addEventListener('keydown', (event) => {
    const index = buttons.indexOf(document.activeElement);
    if (index === -1) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    let next;
    if (step) next = (index + step + buttons.length) % buttons.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = buttons.length - 1;
    else return;
    event.preventDefault();
    buttons[next].focus();
    select(buttons[next].dataset.node);
  });

  root.classList.add('is-enhanced');
  select(buttons[0].dataset.node);
  map.classList.remove('is-running');
  return { select };
}
