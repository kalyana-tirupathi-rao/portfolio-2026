import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

export const root = resolve(import.meta.dirname, '..');
export const site = resolve(root, '_site');

/** Parse a built page. Run `npm run build` (npm test does) before the tests. */
export function loadPage(path) {
  const file = resolve(site, path.replace(/^\//, ''), path.endsWith('/') || path === '' ? 'index.html' : '');
  if (!existsSync(file)) throw new Error(`${file} not found: build the site first`);
  return new JSDOM(readFileSync(file, 'utf8')).window.document;
}

export const readJson = (path) => JSON.parse(readFileSync(resolve(root, path), 'utf8'));
