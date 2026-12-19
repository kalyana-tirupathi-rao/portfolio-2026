import { describe, it, expect } from 'vitest';
import { monthsSince, formatDuration } from '../src/assets/js/lib/duration.js';

const start = { year: 2025, month: 4 };

describe('experience duration', () => {
  it('counts whole calendar months since April 2025', () => {
    expect(monthsSince(start, new Date(2025, 3, 15))).toBe(0);
    expect(monthsSince(start, new Date(2026, 2, 1))).toBe(11);
    expect(monthsSince(start, new Date(2026, 10, 14))).toBe(19);
    expect(monthsSince(start, new Date(2026, 11, 19))).toBe(20);
  });

  it('never goes negative', () => {
    expect(monthsSince(start, new Date(2024, 0, 1))).toBe(0);
  });

  it('formats months as years and months', () => {
    expect(formatDuration(0)).toBe('0 months');
    expect(formatDuration(1)).toBe('1 month');
    expect(formatDuration(11)).toBe('11 months');
    expect(formatDuration(12)).toBe('1 year');
    expect(formatDuration(20)).toBe('1 year 8 months');
    expect(formatDuration(25)).toBe('2 years 1 month');
  });
});
