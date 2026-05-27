export type StopRole =
  | 'origin'
  | 'transit'
  | 'india_arrival'
  | 'adaptation'
  | 'india_today';

export interface JourneyStop {
  order: number;
  place: string;
  lat: number;
  lng: number;
  yearLabel: string;
  actor: string;
  role: StopRole;
}

export interface Journey {
  id: string;
  name: string;
  tagline: string;
  color: string;
  glow: string;
  stops: JourneyStop[];
}
