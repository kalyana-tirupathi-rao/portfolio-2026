// Contact form: validation, sending and status messages.
// Messages go to a Google Apps Script web app (apps-script/Code.gs) that emails them.
// Spam checks: a hidden honeypot field and the time taken to fill the form, both checked on the server.

export const LIMITS = { name: 100, email: 254, subject: 150, message: 5000, minMessage: 10 };
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TIMEOUT_MS = 15000;

const MESSAGES = {
  name: 'Enter your name.',
  emailMissing: 'Enter your email address.',
  email: 'Enter an email address like name@example.com.',
  messageMissing: 'Enter a message.',
  message: `Your message needs at least ${LIMITS.minMessage} characters.`,
};

/** Returns { valid, errors } where errors maps a field name to a message. */
export function validateContact(data) {
  const name = String(data.name ?? '').trim();
  const email = String(data.email ?? '').trim();
  const message = String(data.message ?? '').trim();
  const errors = {};
  if (!name) errors.name = MESSAGES.name;
  if (!email) errors.email = MESSAGES.emailMissing;
  else if (!EMAIL_PATTERN.test(email) || email.length > LIMITS.email) errors.email = MESSAGES.email;
  if (!message) errors.message = MESSAGES.messageMissing;
  else if (message.length < LIMITS.minMessage) errors.message = MESSAGES.message;
  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Posts the message. Uses a text/plain body so the browser sends a "simple" request
 * that Apps Script accepts without a CORS preflight.
 * Resolves to { ok: true } or { ok: false, error, fields? }; never rejects.
 */
export async function sendContact(endpoint, payload, { fetchImpl = fetch, timeoutMs = TIMEOUT_MS } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!response.ok) return { ok: false, error: 'server' };
    const result = await response.json();
    return result && result.ok ? { ok: true } : { ok: false, error: result?.error || 'server', fields: result?.fields };
  } catch (err) {
    return { ok: false, error: err?.name === 'AbortError' ? 'timeout' : 'network' };
  } finally {
    clearTimeout(timer);
  }
}

export function initContactForm(form, { fetchImpl = (...args) => fetch(...args), now = () => Date.now() } = {}) {
  if (!form) return null;
  const endpoint = form.dataset.endpoint;
  const email = form.dataset.email;
  const submit = form.querySelector('[data-submit]');
  const status = form.querySelector('[data-form-status]');
  const submitLabel = submit.textContent;
  const openedAt = now();
  let attempted = false;

  const field = (name) => form.elements.namedItem(name);
  const read = () => Object.fromEntries(['name', 'email', 'subject', 'message', 'website'].map((n) => [n, field(n).value]));

  function showErrors(errors) {
    for (const el of form.querySelectorAll('[data-error-for]')) {
      const name = el.dataset.errorFor;
      el.textContent = errors[name] || '';
      field(name).setAttribute('aria-invalid', String(Boolean(errors[name])));
    }
  }

  function setState(state, html = '') {
    form.dataset.state = state;
    const sending = state === 'sending';
    submit.disabled = sending;
    submit.textContent = sending ? 'Sending…' : submitLabel;
    form.setAttribute('aria-busy', String(sending));
    status.className = `form-status form-status--${state}`;
    status.innerHTML = html;
  }

  const fallback = `Please email me at <a href="mailto:${email}">${email}</a> instead.`;
  const failures = {
    rate_limited: `Too many messages were sent in a short time. ${fallback}`,
    timeout: `The message took too long to send. ${fallback}`,
    network: `Your message could not be sent. ${fallback}`,
    server: `Your message could not be sent. ${fallback}`,
  };

  form.addEventListener('input', () => {
    if (attempted) showErrors(validateContact(read()).errors);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.dataset.state === 'sending') return;
    attempted = true;
    const data = read();
    const { valid, errors } = validateContact(data);
    showErrors(errors);
    if (!valid) {
      setState('invalid', 'Please correct the highlighted fields.');
      form.querySelector('[aria-invalid="true"]').focus();
      return;
    }

    setState('sending', 'Sending your message…');
    const result = await sendContact(endpoint, {
      name: data.name.trim(),
      email: data.email.trim(),
      subject: data.subject.trim(),
      message: data.message.trim(),
      website: data.website,
      elapsed: now() - openedAt,
    }, { fetchImpl });

    if (result.ok) {
      form.reset();
      attempted = false;
      showErrors({});
      setState('success', 'Thank you. Your message has been sent to my inbox.');
      status.focus();
      return;
    }
    if (result.error === 'invalid' && result.fields?.length) {
      const serverErrors = Object.fromEntries(result.fields.map((f) => [f, validateContact({ ...data, [f]: '' }).errors[f]]));
      showErrors(serverErrors);
      setState('invalid', 'Please correct the highlighted fields.');
      return;
    }
    setState('error', failures[result.error] || failures.server);
    status.focus();
  });

  status.tabIndex = -1;
  setState('idle');
  return { read };
}
