import { geoDistance, geoInterpolate } from 'd3-geo';

export interface LatLng {
  lat: number;
  lng: number;
}

/** GeoJSON order: [longitude, latitude] */
export function toGeoCoords({ lat, lng }: LatLng): [number, number] {
  return [lng, lat];
}

type Vec3 = [number, number, number];

export interface ElevatedArcOptions {
  segments?: number;
  /** Radial lift above unit sphere; ~0.12 reads clearly on orthographic globe */
  elevation?: number;
  /** Scale lift by great-circle distance between stops */
  distanceScale?: boolean;
}

function latLngToUnit({ lat, lng }: LatLng): Vec3 {
  const lam = (lng * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  return [cosPhi * Math.cos(lam), cosPhi * Math.sin(lam), Math.sin(phi)];
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function slerp(a: Vec3, b: Vec3, t: number): Vec3 {
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const omega = Math.acos(dot);
  if (omega < 1e-6) {
    return normalize([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]), a[2] + t * (b[2] - a[2])]);
  }
  const sinOmega = Math.sin(omega);
  const s0 = Math.sin((1 - t) * omega) / sinOmega;
  const s1 = Math.sin(t * omega) / sinOmega;
  return normalize([s0 * a[0] + s1 * b[0], s0 * a[1] + s1 * b[1], s0 * a[2] + s1 * b[2]]);
}

function unitToGeoCoords(v: Vec3): [number, number] {
  const n = normalize(v);
  const lat = (Math.asin(Math.max(-1, Math.min(1, n[2]))) * 180) / Math.PI;
  const lng = (Math.atan2(n[1], n[0]) * 180) / Math.PI;
  return [lng, lat];
}

/** Great-circle arc on the sphere surface (flat map / fallback) */
export function buildArcCoordinates(
  start: LatLng,
  end: LatLng,
  segments = 64,
): [number, number][] {
  const interpolate = geoInterpolate(toGeoCoords(start), toGeoCoords(end));
  return Array.from({ length: segments + 1 }, (_, i) =>
    interpolate(i / segments),
  );
}

/** Arc lifted above the sphere — bulges toward the viewer on the globe */
export function buildElevatedArcCoordinates(
  start: LatLng,
  end: LatLng,
  options: ElevatedArcOptions = {},
): [number, number][] {
  const segments = options.segments ?? 64;
  const baseElevation = options.elevation ?? 0.12;
  const v0 = latLngToUnit(start);
  const v1 = latLngToUnit(end);

  let k = baseElevation;
  if (options.distanceScale !== false) {
    const dist = geoDistance(toGeoCoords(start), toGeoCoords(end));
    k = baseElevation * (0.35 + 0.65 * Math.min(1, dist / (Math.PI / 2)));
  }

  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    const onSphere = slerp(v0, v1, t);
    const lift = 1 + k * Math.sin(Math.PI * t);
    const elevated: Vec3 = [onSphere[0] * lift, onSphere[1] * lift, onSphere[2] * lift];
    return unitToGeoCoords(elevated);
  });
}

/** D3 orthographic rotation to center a lat/lng on the front of the globe */
export function rotationForLatLng(lat: number, lng: number): [number, number, number] {
  return [-lng, -lat, 0];
}

export function lerpRotation(
  from: [number, number, number],
  to: [number, number, number],
  t: number,
): [number, number, number] {
  return [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t,
    from[2] + (to[2] - from[2]) * t,
  ];
}

/** Whether a lat/lng is on the front hemisphere for the current rotation */
export function isOnFrontHemisphere(
  lat: number,
  lng: number,
  rotate: [number, number, number],
): boolean {
  const centerLng = -rotate[0];
  const centerLat = -rotate[1];
  return geoDistance([lng, lat], [centerLng, centerLat]) < Math.PI / 2 - 0.001;
}

export function labelOffsetFromCenter(
  px: number,
  py: number,
  cx: number,
  cy: number,
  distance = 16,
): [number, number] {
  const dx = px - cx;
  const dy = py - cy;
  const len = Math.hypot(dx, dy) || 1;
  return [px + (dx / len) * distance, py + (dy / len) * distance];
}
