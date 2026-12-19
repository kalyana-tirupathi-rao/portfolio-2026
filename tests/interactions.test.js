// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { initSkills } from '../src/assets/js/skills.js';
import { initPipeline } from '../src/assets/js/pipeline.js';
import { initThemeToggle } from '../src/assets/js/theme.js';
import { initCopyEmail } from '../src/assets/js/copy-email.js';
import { site } from './helpers.js';

const html = readFileSync(resolve(site, 'index.html'), 'utf8');
beforeEach(() => {
  document.documentElement.innerHTML = html.replace(/^[\s\S]*?<html[^>]*>/, '').replace(/<\/html>\s*$/, '');
});

describe('skills linked to evidence', () => {
  it('highlights the jobs and projects for the selected skill, and toggles off', () => {
    const root = document.querySelector('[data-skills]');
    initSkills(root);
    const pyspark = [...root.querySelectorAll('.skill__button')].find((b) => b.textContent === 'PySpark');
    pyspark.click();
    expect(pyspark.getAttribute('aria-pressed')).toBe('true');
    const matched = [...root.querySelectorAll('.evidence__item.is-match')].map((i) => i.dataset.evidenceId);
    expect(matched.sort()).toEqual(['azure-etl', 'cliff']);
    expect(root.querySelector('[data-evidence-status]').textContent).toMatch(/^PySpark: used in/);
    pyspark.click();
    expect(root.querySelectorAll('.is-match').length).toBe(0);
  });
});

describe('pipeline diagram', () => {
  it('shows one description at a time and moves with arrow keys', () => {
    const root = document.querySelector('[data-pipeline]');
    initPipeline(root, { reducedMotion: true });
    const buttons = [...root.querySelectorAll('button.pipeline__node')];
    const visible = () => [...root.querySelectorAll('[data-panel]')].filter((p) => !p.hidden).map((p) => p.dataset.panel);
    expect(buttons.length).toBe(5);
    expect(visible()).toEqual(['teradata']);
    buttons[0].focus();
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(visible()).toEqual(['databricks']);
    expect(document.activeElement).toBe(buttons[4]);
    buttons[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(visible()).toEqual(['teradata']);
  });
});

describe('theme toggle', () => {
  it('switches theme and remembers the choice', () => {
    const storage = { setItem: vi.fn() };
    const media = { matches: false, addEventListener: () => {} };
    const button = document.querySelector('[data-theme-toggle]');
    initThemeToggle(button, { storage, media });
    expect(button.hidden).toBe(false);
    button.click();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(storage.setItem).toHaveBeenCalledWith('theme', 'dark');
    expect(button.textContent).toMatch(/Switch to light theme/);
  });
});

describe('copy email', () => {
  it('copies the address and announces it', async () => {
    const clipboard = { writeText: vi.fn(() => Promise.resolve()) };
    const button = document.querySelector('[data-copy]');
    initCopyEmail(button, { clipboard });
    button.click();
    await Promise.resolve(); await Promise.resolve();
    expect(clipboard.writeText).toHaveBeenCalledWith('kalyanatirupathirao@gmail.com');
    expect(document.querySelector('[data-copy-status]').textContent).toMatch(/copied/);
  });
});
