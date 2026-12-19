// Shared by the build (Node) and the browser, so the static HTML and the live page always agree.

/**
 * Whole calendar months from a { year, month } start (month is 1-based) to a date. Never negative.
 * e.g. April 2025 -> 14 Nov 2026 = 19.
 */
export function monthsSince(start, now) {
  const months = (now.getFullYear() - start.year) * 12 + (now.getMonth() + 1 - start.month);
  return Math.max(months, 0);
}

/** "1 year 7 months", "11 months", "2 years". */
export function formatDuration(totalMonths) {
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (months > 0 || years === 0) parts.push(`${months} ${months === 1 ? 'month' : 'months'}`);
  return parts.join(' ');
}
