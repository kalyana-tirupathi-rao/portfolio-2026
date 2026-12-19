// "Copy address" button next to the email link. Hidden when the Clipboard API is unavailable.

export function initCopyEmail(button, { clipboard = navigator.clipboard } = {}) {
  if (!button || !clipboard?.writeText) return;
  const label = button.querySelector('[data-copy-label]');
  const status = button.parentElement.querySelector('[data-copy-status]');
  const original = label.textContent;
  let timer;

  button.addEventListener('click', async () => {
    clearTimeout(timer);
    try {
      await clipboard.writeText(button.dataset.copy);
      label.textContent = 'Copied';
      status.textContent = 'Email address copied to the clipboard.';
      button.dataset.state = 'copied';
    } catch {
      status.textContent = 'Could not copy. Select the address and copy it instead.';
    }
    timer = setTimeout(() => {
      label.textContent = original;
      status.textContent = '';
      delete button.dataset.state;
    }, 3000);
  });

  button.hidden = false;
}
