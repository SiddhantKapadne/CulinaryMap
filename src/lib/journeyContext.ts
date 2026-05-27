import { geoDistance } from 'd3-geo';
import type { JourneyStop, StopRole } from '../types/journey';
import { toGeoCoords } from './geo';
import { parseYearSortKey } from './years';

const EARTH_RADIUS_KM = 6371;

const ROLE_LABELS: Record<StopRole, string> = {
  origin: 'Origin',
  transit: 'Transit',
  india_arrival: 'Arrived in India',
  adaptation: 'Adaptation in India',
  india_today: 'In India today',
};

export function roleLabel(role: StopRole): string {
  return ROLE_LABELS[role];
}

export function shortPlace(place: string): string {
  const part = place.split(',')[0]?.trim();
  return part || place;
}

export function legDistanceKm(from: JourneyStop, to: JourneyStop): number {
  const radians = geoDistance(toGeoCoords(from), toGeoCoords(to));
  return Math.round(radians * EARTH_RADIUS_KM);
}

export function formatDistanceKm(km: number): string {
  if (km >= 1000) return `${(km / 1000).toFixed(1).replace(/\.0$/, '')}k km`;
  return `${km.toLocaleString()} km`;
}

export function yearGapLabel(from: JourneyStop, to: JourneyStop): string {
  const a = parseYearSortKey(from.yearLabel);
  const b = parseYearSortKey(to.yearLabel);
  const gap = Math.abs(b - a);
  if (gap < 50) return 'a few decades';
  if (gap < 200) return `~${Math.round(gap / 10) * 10} years`;
  if (gap < 800) return `~${Math.round(gap / 50) * 50} years`;
  return `~${Math.round(gap / 100) * 100} years`;
}

export function legSummaryLine(prev: JourneyStop, current: JourneyStop): string {
  const km = formatDistanceKm(legDistanceKm(prev, current));
  const years = yearGapLabel(prev, current);
  return `${shortPlace(prev.place)} → ${shortPlace(current.place)} · ${km} · ${years}`;
}
