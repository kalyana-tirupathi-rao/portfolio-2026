// Content rules from the brief, checked against the built pages.
import { describe, it, expect, beforeAll } from 'vitest';
import { loadPage, readJson } from './helpers.js';

const PAGES = ['/', '/projects/azure-etl-replatforming/', '/projects/customer-feedback-analyser/', '/projects/facial-emotion-recognition/', '/404.html'];
let home;
let text;

beforeAll(() => {
  home = loadPage('/');
  text = home.body.textContent.replace(/\s+/g, ' ');
});

describe('content accuracy', () => {
  it('contains no unverified metrics, client names or filler', () => {
    for (const path of PAGES) {
      const t = loadPage(path).body.textContent;
      expect(t, path).not.toMatch(/30%|99\.9%|pepsi|APAC|aspiring|passionate|cutting-edge|leverag/i);
    }
  });

  it('shows the experience duration exactly once', () => {
    const durations = home.querySelectorAll('[data-duration]');
    expect(durations.length).toBe(1);
    expect(durations[0].textContent).toMatch(/^\d+ (year|month)/);
    expect(text).not.toMatch(/19\+|\d+\+ months/);
  });

  it('keeps the confidentiality statement on the Azure project', () => {
    const note = 'Client identity, datasets, code and quantitative results are not shared because the work is confidential.';
    expect(text).toContain(note);
    expect(loadPage('/projects/azure-etl-replatforming/').body.textContent).toContain(note);
  });

  it('labels the pipeline diagram as illustrative', () => {
    expect(home.querySelector('[data-pipeline]').textContent).toContain("Illustrative, not the client's architecture");
  });

  it('credits the open-source emotion model and disowns the 66% figure', () => {
    const page = loadPage('/projects/facial-emotion-recognition/').body.textContent;
    expect(page).toContain("Adapted from Peter Cunha's open-source Emotion app");
    expect(page).toContain('mini-Xception');
    expect(page).toMatch(/66% test accuracy on FER-2013; that figure is theirs, not a result of my work/);
  });

  it('labels AWS Academy items as training badges', () => {
    const aws = [...home.querySelectorAll('.cert')].filter((c) => c.textContent.includes('AWS Academy'));
    expect(aws.length).toBe(2);
    for (const item of aws) expect(item.querySelector('.cert__type').textContent).toBe('Training badge');
    expect(text).toContain('The AWS Academy items are training badges, not AWS professional certifications.');
  });

  it('keeps professional and academic experience separate', () => {
    const tracks = home.querySelectorAll('#experience .track');
    expect(tracks.length).toBe(2);
    expect(tracks[0].textContent).toContain('Cliff IT Solutions');
    expect(tracks[0].textContent).not.toMatch(/Internship/);
    expect(tracks[1].textContent).toContain('IIIT Hyderabad');
    expect(tracks[1].textContent).toContain('Edureka');
  });

  it('distinguishes the ongoing M.Tech from the completed B.Tech', () => {
    const items = [...home.querySelectorAll('.education__item')];
    const mtech = items.find((e) => e.textContent.includes('M.Tech'));
    const btech = items.find((e) => e.textContent.includes('B.Tech'));
    expect(mtech.querySelector('.education__status').textContent).toBe('In progress');
    expect(mtech.textContent).toContain('2027');
    expect(btech.querySelector('.education__status').textContent).toBe('Completed');
    expect(btech.textContent).toContain('2025');
  });

  it('shows the F1 improvement from 0.59 to 0.68 as text, not only as bars', () => {
    const chart = loadPage('/projects/customer-feedback-analyser/').querySelector('.chart');
    const values = [...chart.querySelectorAll('.chart__value')].map((v) => v.textContent);
    expect(values[0]).toContain('F1 0.59');
    expect(values.at(-1)).toContain('F1 0.68');
    expect(chart.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  it('gives every skill at least one piece of evidence that exists', () => {
    const skills = readJson('src/_data/skills.json');
    for (const group of skills.groups) {
      for (const skill of group.skills) {
        expect(skill.evidence.length, skill.name).toBeGreaterThan(0);
        for (const id of skill.evidence) expect(skills.evidence[id], `${skill.name} -> ${id}`).toBeDefined();
      }
    }
  });

  it('leaves the résumé button out until a PDF is provided', () => {
    expect(readJson('src/_data/site.json').resumePdf).toBeNull();
    expect(home.querySelector('a[href$=".pdf"]')).toBeNull();
  });
});

describe('links', () => {
  it('links to LinkedIn, Credly, GitHub and email', () => {
    const hrefs = [...home.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('https://in.linkedin.com/in/kalyana-tirupathi-rao');
    expect(hrefs).toContain('https://www.credly.com/users/kalyana-tirupathi-rao/badges');
    expect(hrefs).toContain('https://github.com/kalyana-tirupathi-rao');
    expect(hrefs).toContain('mailto:kalyanatirupathirao@gmail.com');
  });

  it('keeps both live demos and their code links', () => {
    const hrefs = [...home.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('https://clothing-review-analyser.streamlit.app/');
    // The emotion demo's address has an "s" that the repository name does not.
    expect(hrefs).toContain('https://facials-emotion-recognition.streamlit.app/');
    expect(hrefs).toContain('https://github.com/kalyana-tirupathi-rao/clothing-review-analyser');
    expect(hrefs).toContain('https://github.com/kalyana-tirupathi-rao/facial-emotion-recognition');
  });

  it('opens external links in a new tab safely and says so', () => {
    for (const path of PAGES) {
      for (const a of loadPage(path).querySelectorAll('a[href^="http"]')) {
        expect(a.getAttribute('target'), a.href).toBe('_blank');
        expect(a.getAttribute('rel'), a.href).toContain('noopener');
        expect(a.textContent, a.href).toContain('(opens in a new tab)');
      }
    }
  });
});
