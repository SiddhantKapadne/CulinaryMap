import raw from '../data/journeys.json';
import type { Journey } from '../types/journey';

export const journeys = raw as Journey[];

export function getJourneyById(id: string): Journey | undefined {
  return journeys.find((j) => j.id === id);
}
