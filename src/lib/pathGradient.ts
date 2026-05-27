import type { Selection } from 'd3';
import { theme } from './theme';

/** Register or update a user-space linear gradient for an SVG path stroke */
export function applyPathGradient(
  defs: Selection<SVGDefsElement, unknown, null, undefined>,
  gradientId: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): string {
  const id = gradientId.replace(/[^a-zA-Z0-9-_]/g, '');
  defs.select(`#${id}`).remove();

  const grad = defs
    .append('linearGradient')
    .attr('id', id)
    .attr('gradientUnits', 'userSpaceOnUse')
    .attr('x1', x1)
    .attr('y1', y1)
    .attr('x2', x2)
    .attr('y2', y2);

  grad.append('stop').attr('offset', '0%').attr('stop-color', theme.pathGradientStart);
  grad.append('stop').attr('offset', '100%').attr('stop-color', theme.pathGradientEnd);

  return `url(#${id})`;
}
