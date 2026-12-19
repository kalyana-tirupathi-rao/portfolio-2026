// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import fc from 'fast-check';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateContact, sendContact, initContactForm } from '../src/assets/js/contact.js';
import { site } from './helpers.js';

const validEmail = fc.tuple(fc.stringMatching(/^[a-z][a-z0-9.]{0,9}$/), fc.stringMatching(/^[a-z][a-z0-9-]{0,8}$/), fc.stringMatching(/^[a-z]{2,4}$/))
  .map(([l, d, t]) => `${l}@${d}.${t}`);
const blank = fc.constantFrom('', ' ', '\t', '  \n ');
const text = (min) => fc.string({ minLength: min, maxLength: 60 }).filter((s) => s.trim().length >= min);

describe('validateContact', () => {
  it('accepts any complete message', () => {
    fc.assert(fc.property(text(1), validEmail, text(10), (name, email, message) => {
      expect(validateContact({ name, email, message })).toEqual({ valid: true, errors: {} });
    }));
  });

  it('reports exactly the fields that are blank', () => {
    fc.assert(fc.property(fc.boolean(), fc.boolean(), fc.boolean(), blank, validEmail, text(10), (n, e, m, empty, email, message) => {
      const data = { name: n ? empty : 'Ada', email: e ? empty : email, message: m ? empty : message };
      const { valid, errors } = validateContact(data);
      expect(Object.keys(errors).sort()).toEqual([n && 'name', e && 'email', m && 'message'].filter(Boolean).sort());
      expect(valid).toBe(!n && !e && !m);
    }));
  });

  it('rejects malformed email addresses and short messages', () => {
    for (const email of ['ada', 'ada@', '@example.com', 'ada@example', 'a da@example.com']) {
      expect(validateContact({ name: 'Ada', email, message: 'Hello there, friend' }).errors.email, email).toBeDefined();
    }
    expect(validateContact({ name: 'Ada', email: 'ada@example.com', message: 'too short' }).errors.message).toMatch(/at least 10/);
  });
});

describe('sendContact', () => {
  const ok = (body) => Promise.resolve({ ok: true, json: () => Promise.resolve(body) });

  it('posts JSON as text/plain so no CORS preflight is needed', async () => {
    const fetchImpl = vi.fn(() => ok({ ok: true }));
    await expect(sendContact('https://x.test/exec', { a: 1 }, { fetchImpl })).resolves.toEqual({ ok: true });
    const [, init] = fetchImpl.mock.calls[0];
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toMatch(/^text\/plain/);
    expect(JSON.parse(init.body)).toEqual({ a: 1 });
  });

  it('turns failures into error codes instead of throwing', async () => {
    await expect(sendContact('u', {}, { fetchImpl: () => Promise.reject(new TypeError('Failed to fetch')) })).resolves.toEqual({ ok: false, error: 'network' });
    await expect(sendContact('u', {}, { fetchImpl: () => Promise.resolve({ ok: false }) })).resolves.toEqual({ ok: false, error: 'server' });
    await expect(sendContact('u', {}, { fetchImpl: () => ok({ ok: false, error: 'rate_limited' }) })).resolves.toMatchObject({ ok: false, error: 'rate_limited' });
    const hang = (_, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))));
    await expect(sendContact('u', {}, { fetchImpl: hang, timeoutMs: 10 })).resolves.toEqual({ ok: false, error: 'timeout' });
  });
});

describe('contact form behaviour', () => {
  let form;
  let clock;
  const html = readFileSync(resolve(site, 'index.html'), 'utf8');

  function fill(values) {
    for (const [name, value] of Object.entries(values)) form.elements.namedItem(name).value = value;
  }
  const submit = () => form.dispatchEvent(new Event('submit', { cancelable: true }));
  const flush = () => new Promise((r) => setTimeout(r, 0));

  beforeEach(() => {
    document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/, '').replace(/<\/html>\s*$/, '');
    form = document.querySelector('[data-contact-form]');
    clock = 0;
  });

  it('shows field errors, marks fields invalid and focuses the first one', () => {
    initContactForm(form, { fetchImpl: vi.fn(), now: () => clock });
    fill({ name: '', email: 'nope', message: 'hi' });
    submit();
    expect(form.querySelector('#cf-name').getAttribute('aria-invalid')).toBe('true');
    expect(form.querySelector('#cf-name-error').textContent).toBe('Enter your name.');
    expect(form.querySelector('#cf-email-error').textContent).toMatch(/like name@example.com/);
    expect(form.querySelector('#cf-message-error').textContent).toMatch(/at least 10/);
    expect(document.activeElement).toBe(form.querySelector('#cf-name'));
    expect(form.dataset.state).toBe('invalid');
  });

  it('disables the button while sending, then confirms and clears the form', async () => {
    let resolveFetch;
    const fetchImpl = vi.fn(() => new Promise((r) => { resolveFetch = r; }));
    initContactForm(form, { fetchImpl, now: () => clock });
    fill({ name: 'Ada', email: 'ada@example.com', subject: 'Role', message: 'Hello, I have a data engineering role.' });
    clock = 8000;
    submit();
    const button = form.querySelector('[data-submit]');
    expect(button.disabled).toBe(true);
    expect(button.textContent).toBe('Sending…');
    const sent = JSON.parse(fetchImpl.mock.calls[0][1].body);
    expect(sent).toMatchObject({ name: 'Ada', email: 'ada@example.com', subject: 'Role', website: '', elapsed: 8000 });

    resolveFetch({ ok: true, json: () => Promise.resolve({ ok: true }) });
    await flush(); await flush();
    expect(form.dataset.state).toBe('success');
    expect(button.disabled).toBe(false);
    expect(form.elements.namedItem('name').value).toBe('');
    expect(form.querySelector('[data-form-status]').textContent).toMatch(/sent/);
  });

  it('keeps the message and offers email when sending fails', async () => {
    initContactForm(form, { fetchImpl: () => Promise.reject(new TypeError('Failed to fetch')), now: () => clock });
    fill({ name: 'Ada', email: 'ada@example.com', message: 'Hello, I have a data engineering role.' });
    submit();
    await flush(); await flush();
    expect(form.dataset.state).toBe('error');
    expect(form.elements.namedItem('message').value).toMatch(/Hello/);
    expect(form.querySelector('[data-form-status] a').getAttribute('href')).toBe('mailto:kalyanatirupathirao@gmail.com');
  });
});
