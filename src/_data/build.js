import { readFileSync } from 'node:fs';
import { monthsSince, formatDuration } from '../assets/js/lib/duration.js';

const site = JSON.parse(readFileSync(new URL('./site.json', import.meta.url), 'utf8'));

// Values computed once per build. The browser recomputes the duration on load,
// so it stays correct between deploys; this keeps the no-JavaScript HTML accurate too.
export default function () {
  const now = new Date();
  const months = monthsSince(site.careerStart, now);
  return {
    date: now.toISOString().slice(0, 10),
    year: now.getFullYear(),
    experienceMonths: months,
    experienceText: formatDuration(months),
  };
}
