import type { JourneyStop } from '../types/journey';

/** Approximate sortable year for timeline spacing (negative = BCE) */
export function parseYearSortKey(yearLabel: string): number {
  const label = yearLabel.trim().toLowerCase();

  const bcRange = label.match(/(\d+)\s*[–-]\s*(\d+)\s*bc/);
  if (bcRange) {
    return -((Number(bcRange[1]) + Number(bcRange[2])) / 2);
  }

  const bcSingle = label.match(/(\d+)\s*bc/);
  if (bcSingle) return -Number(bcSingle[1]);

  const adYear = label.match(/(\d{3,4})\s*ad/);
  if (adYear) return Number(adYear[1]);

  const fourDigit = label.match(/\b(\d{3,4})s?\b/);
  if (fourDigit && !label.includes('century')) {
    const y = Number(fourDigit[1]);
    if (y < 500) return (y - 0.5) * 100;
    return y;
  }

  const ordinalCentury = label.match(/(\d+)(?:st|nd|rd|th)\s+c/);
  if (ordinalCentury) return (Number(ordinalCentury[1]) - 0.5) * 100;

  const wordCentury = label.match(/(\d+)(?:th|st)\s+century/);
  if (wordCentury) return (Number(wordCentury[1]) - 0.5) * 100;

  if (label.includes('early 17th')) return 1610;
  if (label.includes('late 18th') || label.includes('early 19th')) return 1790;
  if (label.includes('early 16th')) return 1510;
  if (label.includes('late 16th')) return 1580;
  if (label.includes('late 15th')) return 1490;
  if (label.includes('early middle')) return 650;
  if (label.includes('ancient')) return -2500;
  if (label.includes('modern')) return 1950;

  return 1500;
}

/** CSS spacing before each stop (rem), scaled by years since previous stop */
export function timelineSpacingsBeforeStops(stops: JourneyStop[]): number[] {
  const keys = stops.map((s) => parseYearSortKey(s.yearLabel));
  const MIN = 0.35;
  const MAX = 3.2;
  const rawGaps = stops.map((_, i) => {
    if (i === 0) return 0;
    const delta = Math.abs(keys[i] - keys[i - 1]);
    return Math.max(1, Math.log10(delta + 10) * 2.2);
  });

  const maxRaw = Math.max(...rawGaps.slice(1), 1);
  return rawGaps.map((g, i) =>
    i === 0 ? 0 : MIN + (g / maxRaw) * (MAX - MIN),
  );
}
