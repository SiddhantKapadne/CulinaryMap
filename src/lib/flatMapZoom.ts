import { zoomIdentity } from 'd3';
import type { ZoomTransform } from 'd3';
import type { GeoProjection } from 'd3';

/** D3 zoom transform that frames projected points inside the viewport */
export function transformForProjectedPoints(
  points: [number, number][],
  width: number,
  height: number,
  padding = 10,
  maxScale = 12,
): ZoomTransform {
  if (points.length === 0 || width <= 0 || height <= 0) {
    return zoomIdentity;
  }

  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;

  for (const [x, y] of points) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }

  const dx = Math.max(x1 - x0, 1);
  const dy = Math.max(y1 - y0, 1);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;

  const scale = Math.min(
    maxScale,
    Math.min((width - padding * 2) / dx, (height - padding * 2) / dy),
  );

  return zoomIdentity
    .translate(width / 2, height / 2)
    .scale(scale)
    .translate(-cx, -cy);
}

export function projectCoords(
  projection: GeoProjection,
  coordinates: [number, number][],
): [number, number][] {
  return coordinates
    .map((c) => projection(c))
    .filter((p): p is [number, number] => p != null);
}
