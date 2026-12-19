// Structure, SEO and deployment checks on the built site.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { loadPage, readJson, site, root } from './helpers.js';

const PAGES = ['/', '/projects/azure-etl-replatforming/', '/projects/customer-feedback-analyser/', '/projects/facial-emotion-recognition/', '/404.html'];
const projects = readJson('src/_data/projects.json');

describe('pages', () => {
  it('builds a case study for every project', () => {
    for (const p of projects) expect(existsSync(resolve(site, 'projects', p.slug, 'index.html')), p.slug).toBe(true);
  });

  it('gives every page one h1, a unique title and a unique description', () => {
    const titles = new Set();
    const descriptions = new Set();
    for (const path of PAGES) {
      const doc = loadPage(path);
      expect(doc.querySelectorAll('h1').length, path).toBe(1);
      titles.add(doc.title);
      descriptions.add(doc.querySelector('meta[name="description"]').content);
      expect(doc.documentElement.lang).toBe('en-GB');
    }
    expect(titles.size).toBe(PAGES.length);
    expect(descriptions.size).toBe(PAGES.length);
  });

  it('links the résumé PDF from the hero and contact sections', () => {
    const { resumePdf } = readJson('src/_data/site.json');
    const doc = loadPage('/');
    const links = [...doc.querySelectorAll(`a[href="${resumePdf}"]`)];
    expect(links.length).toBe(2);
    for (const a of links) expect(a.hasAttribute('download')).toBe(true);
    const file = resolve(site, resumePdf.slice(1));
    expect(existsSync(file)).toBe(true);
    expect(readFileSync(file).subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('has a skip link, landmarks and the main sections', () => {
    const doc = loadPage('/');
    expect(doc.querySelector('a.skip-link').getAttribute('href')).toBe('#main');
    for (const sel of ['header', 'nav[aria-label="Main"]', 'main#main', 'footer']) expect(doc.querySelector(sel), sel).not.toBeNull();
    for (const id of ['work', 'experience', 'skills', 'credentials', 'interests', 'contact']) {
      expect(doc.querySelector(`main > section#${id}`), id).not.toBeNull();
    }
    const nav = [...doc.querySelectorAll('.site-nav a')].map((a) => a.getAttribute('href'));
    for (const href of nav) expect(doc.getElementById(href.split('#')[1]), href).not.toBeNull();
  });

  it('resolves every in-page and internal link', () => {
    for (const path of PAGES) {
      const doc = loadPage(path);
      for (const a of doc.querySelectorAll('a[href]')) {
        const href = a.getAttribute('href');
        if (/^(https?:|mailto:)/.test(href)) continue;
        const [file, hash] = href.split('#');
        const target = file ? loadPage(file) : doc;
        if (hash) expect(target.getElementById(hash), `${path}: ${href}`).not.toBeNull();
      }
    }
  });

  it('only references local assets that exist', () => {
    for (const path of PAGES) {
      const doc = loadPage(path);
      const refs = [
        ...[...doc.querySelectorAll('img[src], script[src]')].map((el) => el.getAttribute('src')),
        ...[...doc.querySelectorAll('link[href]')].map((el) => el.getAttribute('href')),
        ...[...doc.querySelectorAll('[srcset]')].flatMap((el) => el.getAttribute('srcset').split(',').map((s) => s.trim().split(' ')[0])),
      ].filter((ref) => ref.startsWith('/'));
      for (const ref of refs) expect(existsSync(resolve(site, ref.slice(1))), `${path}: ${ref}`).toBe(true);
    }
  });

  it('gives every image alt text and dimensions', () => {
    for (const path of PAGES) {
      for (const img of loadPage(path).querySelectorAll('img')) {
        expect(img.hasAttribute('alt'), img.src).toBe(true);
        expect(img.getAttribute('width'), img.src).toBeTruthy();
        expect(img.getAttribute('height'), img.src).toBeTruthy();
      }
    }
  });
});

describe('contact form', () => {
  it('has labelled fields, a honeypot and a status region', () => {
    const form = loadPage('/').querySelector('#contact-form');
    for (const name of ['name', 'email', 'subject', 'message']) {
      const field = form.querySelector(`[name="${name}"]`);
      expect(form.querySelector(`label[for="${field.id}"]`), name).not.toBeNull();
    }
    expect(form.querySelector('[name="website"]').getAttribute('tabindex')).toBe('-1');
    expect(form.querySelector('[role="status"]')).not.toBeNull();
    expect(form.dataset.endpoint).toMatch(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/);
  });
});

describe('search and social', () => {
  it('has canonical URLs, social metadata and a 1200x630 image', () => {
    for (const path of PAGES.slice(0, 4)) {
      const doc = loadPage(path);
      expect(doc.querySelector('link[rel="canonical"]').href).toBe(`https://www.ktrdata.in${path}`);
      expect(doc.querySelector('meta[property="og:image"]').content).toBe('https://www.ktrdata.in/assets/img/og.png');
      expect(doc.querySelector('meta[name="twitter:card"]').content).toBe('summary_large_image');
    }
    const png = readFileSync(resolve(site, 'assets/img/og.png'));
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
  });

  it('describes the person and the website in structured data', () => {
    const ld = JSON.parse(loadPage('/').querySelector('script[type="application/ld+json"]').textContent);
    const person = ld['@graph'].find((n) => n['@type'] === 'Person');
    const website = ld['@graph'].find((n) => n['@type'] === 'WebSite');
    expect(person.name).toBe('Kalyana Tirupathi Rao');
    expect(person.alternateName).toContain('KTR Data');
    expect(person.url).toBe('https://www.ktrdata.in/');
    expect(person.worksFor.name).toBe('Cliff IT Solutions');
    expect(person.sameAs).toContain('https://in.linkedin.com/in/kalyana-tirupathi-rao');
    expect(website.name).toBe('KTR Data');
    expect(website.alternateName).toContain('Kalyana Tirupathi Rao');
    expect(website.url).toBe('https://www.ktrdata.in/');
    expect(website.publisher['@id']).toBe(person['@id']);
  });

  it('leads the homepage title with the name and brand, with matching social tags', () => {
    const doc = loadPage('/');
    expect(doc.title).toMatch(/^Kalyana Tirupathi Rao \| KTR Data/);
    expect(doc.querySelectorAll('h1').length).toBe(1);
    expect(doc.querySelector('h1').textContent).toContain('Kalyana Tirupathi Rao');
    expect(doc.querySelector('meta[property="og:title"]').content).toBe(doc.title);
    expect(doc.querySelector('meta[name="twitter:title"]').content).toBe(doc.title);
    expect(doc.querySelector('meta[name="twitter:description"]').content).toBe(doc.querySelector('meta[name="description"]').content);
    expect(doc.querySelector('meta[property="og:url"]').content).toBe('https://www.ktrdata.in/');
  });

  it('keeps the 404 page out of search and lists real pages in the sitemap', () => {
    expect(loadPage('/404.html').querySelector('meta[name="robots"]').content).toBe('noindex');
    const sitemap = readFileSync(resolve(site, 'sitemap.xml'), 'utf8');
    expect(sitemap).toContain('<loc>https://www.ktrdata.in/</loc>');
    for (const p of projects) expect(sitemap).toContain(`<loc>https://www.ktrdata.in/projects/${p.slug}/</loc>`);
    expect(sitemap).not.toContain('404');
    expect(readFileSync(resolve(site, 'robots.txt'), 'utf8')).toContain('Sitemap: https://www.ktrdata.in/sitemap.xml');
  });
});

describe('security headers', () => {
  const vercel = JSON.parse(readFileSync(resolve(root, 'vercel.json'), 'utf8'));
  const csp = vercel.headers[0].headers.find((h) => h.key === 'Content-Security-Policy').value;

  it('allows exactly the inline scripts the pages contain', () => {
    for (const path of PAGES) {
      const doc = loadPage(path);
      for (const script of doc.querySelectorAll('script:not([src]):not([type="application/ld+json"])')) {
        const hash = createHash('sha256').update(script.textContent).digest('base64');
        expect(csp, `${path}: inline script hash changed, update vercel.json`).toContain(`'sha256-${hash}'`);
      }
      expect(doc.querySelector('[style]'), `${path}: inline style attribute blocked by CSP`).toBeNull();
    }
  });

  it('lets the contact form reach Apps Script and nothing else off-site', () => {
    expect(csp).toContain('connect-src \'self\' https://script.google.com https://script.googleusercontent.com');
    expect(csp).toContain("frame-ancestors 'none'");
  });
});
