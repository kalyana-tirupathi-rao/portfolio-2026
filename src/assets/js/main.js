import { monthsSince, formatDuration } from './lib/duration.js';
import { initThemeToggle } from './theme.js';
import { initPipeline } from './pipeline.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Keep the experience duration correct between deploys.
for (const el of document.querySelectorAll('[data-duration]')) {
  const start = { year: Number(el.dataset.startYear), month: Number(el.dataset.startMonth) };
  el.textContent = formatDuration(monthsSince(start, new Date()));
}

initThemeToggle(document.querySelector('[data-theme-toggle]'));

const pipeline = document.querySelector('[data-pipeline]');
if (pipeline) initPipeline(pipeline, { reducedMotion });
