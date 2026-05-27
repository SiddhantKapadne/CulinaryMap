import { useCallback, useEffect, useRef } from 'react';
import {
  select,
  geoNaturalEarth1,
  geoPath,
  zoom,
  zoomIdentity,
  easeCubicInOut,
} from 'd3';
import type { ZoomBehavior } from 'd3';
import type { GeoPermissibleObjects, GeoProjection } from 'd3';
import { feature } from 'topojson-client';
import type { Journey } from '../types/journey';
import { buildArcCoordinates, buildElevatedArcCoordinates, toGeoCoords } from '../lib/geo';
import { theme } from '../lib/theme';
import { applyPathGradient } from '../lib/pathGradient';
import { projectCoords, transformForProjectedPoints } from '../lib/flatMapZoom';

const WORLD_URL =
  'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const ARC_ANIM_MS = 1400;
const ZOOM_ANIM_MS = 1400;

interface FlatWorldMapProps {
  journey: Journey;
  slot: 'hero' | 'mini';
  activeStopIndex: number;
  revealedArcs: number;
  onSwapRequest?: () => void;
}

interface ArcDatum {
  id: number;
  coords: [number, number][];
  complete: boolean;
}

export function FlatWorldMap({
  journey,
  slot,
  activeStopIndex,
  revealedArcs,
  onSwapRequest,
}: FlatWorldMapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const projectionRef = useRef<GeoProjection>(geoNaturalEarth1());
  const landRef = useRef<GeoPermissibleObjects | null>(null);
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const layerRef = useRef<SVGGElement | null>(null);
  const slotRef = useRef(slot);
  slotRef.current = slot;

  const fitProjection = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const isHero = slotRef.current === 'hero';
    const w = el.clientWidth || (isHero ? 800 : 200);
    const h = el.clientHeight || (isHero ? 600 : 96);

    projectionRef.current
      .scale((w / 5.2) * (isHero ? 0.82 : 1))
      .translate([w / 2, h / 2]);

    if (svgRef.current) {
      select(svgRef.current).attr('width', w).attr('height', h);
    }
  }, []);

  const drawArcs = useCallback(() => {
    const svg = svgRef.current;
    const land = landRef.current;
    const layer = layerRef.current;
    if (!svg || !layer) return;

    const isHero = slotRef.current === 'hero';
    const projection = projectionRef.current;
    const path = geoPath(projection);
    const g = select(layer);

    if (land) {
      g.select('.flat-map__land')
        .attr('d', path(land) ?? '')
        .attr('fill', theme.grayLand)
        .attr('stroke', 'none');
    }

    const arcData: ArcDatum[] = Array.from({ length: revealedArcs }, (_, i) => ({
      id: i,
      coords: isHero
        ? buildElevatedArcCoordinates(journey.stops[i], journey.stops[i + 1], {
            segments: 64,
            elevation: 0.05,
          })
        : buildArcCoordinates(journey.stops[i], journey.stops[i + 1], 24),
      complete: i < revealedArcs - 1,
    }));

    const defsSel = select(svg).select<SVGDefsElement>('defs');
    const defs = defsSel.empty() ? select(svg).append('defs') : defsSel;

    const arcGroup = g
      .select('.flat-map__arcs')
      .selectAll<SVGPathElement, ArcDatum>('path.flat-map__arc')
      .data(arcData, (d) => d.id);

    arcGroup.exit().remove();

    const arcEnter = arcGroup
      .enter()
      .append('path')
      .attr('class', 'flat-map__arc')
      .attr('fill', 'none')
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round')
      .attr('stroke-width', isHero ? 2 : 1.2);

    arcGroup
      .merge(arcEnter)
      .attr('d', (d) =>
        path({
          type: 'LineString',
          coordinates: d.coords,
        } as GeoPermissibleObjects) ?? '',
      )
      .attr('stroke', (d) => {
        const from = journey.stops[d.id];
        const to = journey.stops[d.id + 1];
        const p1 = projection(toGeoCoords(from));
        const p2 = projection(toGeoCoords(to));
        if (!p1 || !p2) return theme.pathGradientEnd;
        return applyPathGradient(
          defs,
          `flat-arc-${journey.id}-${d.id}`,
          p1[0],
          p1[1],
          p2[0],
          p2[1],
        );
      })
      .each(function (d) {
        const el = select(this);
        const len = (this as SVGPathElement).getTotalLength?.() ?? 0;
        if (len && !d.complete) {
          el.interrupt()
            .attr('stroke-dasharray', `${len} ${len}`)
            .attr('stroke-dashoffset', len)
            .transition()
            .duration(ARC_ANIM_MS)
            .ease(easeCubicInOut)
            .attr('stroke-dashoffset', 0);
        } else {
          el.interrupt()
            .attr('stroke-dasharray', null)
            .attr('stroke-dashoffset', null);
        }
      });

    const pointsGroup = g.select('.flat-map__points');
    const pointSel = pointsGroup
      .selectAll<SVGGElement, (typeof journey.stops)[0]>('g.flat-map__point')
      .data(journey.stops, (d) => String(d.order));

    pointSel.exit().remove();

    const pointEnter = pointSel
      .enter()
      .append('g')
      .attr('class', 'flat-map__point');

    pointEnter.append('circle').attr('fill', theme.pathGradientEnd);

    const merged = pointEnter.merge(pointSel);

    merged.each(function (d, i) {
      const p = projection(toGeoCoords(d));
      const marker = select(this);
      if (!p) {
        marker.style('display', 'none');
        return;
      }
      marker.style('display', null);
      const isActive = isHero && i === activeStopIndex;
      marker
        .select('circle')
        .attr('cx', p[0])
        .attr('cy', p[1])
        .attr('r', isHero ? 5 : 1);

      marker.selectAll('text').remove();
      const isMini = !isHero;
      const showLabel = isHero || (isMini && isActive);
      if (showLabel) {
        marker
          .append('text')
          .attr('class', `flat-map__label ${isMini ? 'flat-map__label--mini' : ''}`)
          .attr('x', p[0] + (isMini ? 3 : 8))
          .attr('y', p[1] - (isMini ? 3 : 6))
          .attr('fill', isActive ? theme.pathGradientEnd : theme.textDark)
          .attr('font-size', isMini ? 4 : isActive ? 10 : 8)
          .attr('font-weight', isActive ? 600 : 400)
          .text(isMini ? d.place.split(',')[0] : d.place);
      }
    });
  }, [journey, revealedArcs, activeStopIndex]);

  const zoomToActive = useCallback(() => {
    const svg = svgRef.current;
    const layer = layerRef.current;
    const zoomBehavior = zoomRef.current;
    if (!svg || !layer || !zoomBehavior || slotRef.current !== 'hero') return;

    const el = ref.current;
    if (!el) return;

    const w = el.clientWidth || 800;
    const h = el.clientHeight || 600;
    const projection = projectionRef.current;

    const visibleStops = journey.stops.slice(0, activeStopIndex + 1);
    const points = projectCoords(
      projection,
      visibleStops.map((s) => toGeoCoords(s)),
    );

    for (let i = 0; i < revealedArcs; i++) {
      points.push(
        ...projectCoords(
          projection,
          buildElevatedArcCoordinates(journey.stops[i], journey.stops[i + 1], {
            segments: 12,
            elevation: 0.03,
            distanceScale: false,
          }),
        ),
      );
    }

    const transform = transformForProjectedPoints(points, w, h, 28, 8);

    select(svg)
      .transition()
      .duration(ZOOM_ANIM_MS)
      .ease(easeCubicInOut)
      .call(zoomBehavior.transform, transform);
  }, [journey, activeStopIndex, revealedArcs]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const isHero = slot === 'hero';
    const w = el.clientWidth || (isHero ? 800 : 200);
    const h = el.clientHeight || (isHero ? 600 : 96);

    select(el).selectAll('svg').remove();
    zoomRef.current = null;
    landRef.current = null;

    const svg = select(el)
      .append('svg')
      .attr('class', 'flat-map__svg')
      .attr('width', w)
      .attr('height', h);

    svgRef.current = svg.node();
    svg.append('defs');

    const layer = svg.append('g').attr('class', 'flat-map__layer');
    layerRef.current = layer.node();

    layer.append('path').attr('class', 'flat-map__land');
    layer.append('g').attr('class', 'flat-map__arcs');
    layer.append('g').attr('class', 'flat-map__points');

    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 14])
      .filter((event) => {
        if (slotRef.current === 'mini') return false;
        return !event.ctrlKey && !event.button;
      })
      .on('zoom', (event) => {
        layer.attr('transform', event.transform.toString());
      });

    svg.call(zoomBehavior).on('dblclick.zoom', null);
    zoomRef.current = zoomBehavior;
    svg.call(zoomBehavior.transform, zoomIdentity);

    fitProjection();

    fetch(WORLD_URL)
      .then((res) => res.json())
      .then((world) => {
        const topo = world as {
          objects: { countries: Parameters<typeof feature>[1] };
        };
        landRef.current = feature(topo as never, topo.objects.countries) as GeoPermissibleObjects;
        drawArcs();
        if (slotRef.current === 'hero') zoomToActive();
      })
      .catch(console.error);

    const ro = new ResizeObserver(() => {
      fitProjection();
      drawArcs();
      if (slotRef.current === 'hero') zoomToActive();
    });
    ro.observe(el);

    return () => {
      ro.disconnect();
      svg.remove();
      svgRef.current = null;
      layerRef.current = null;
      zoomRef.current = null;
    };
  }, [journey.id, slot, fitProjection, drawArcs, zoomToActive]);

  useEffect(() => {
    fitProjection();
    drawArcs();
  }, [revealedArcs, activeStopIndex, fitProjection, drawArcs]);

  useEffect(() => {
    if (slot === 'hero') zoomToActive();
    else if (svgRef.current && zoomRef.current) {
      select(svgRef.current)
        .transition()
        .duration(400)
        .call(zoomRef.current.transform, zoomIdentity);
    }
  }, [slot, activeStopIndex, revealedArcs, zoomToActive]);

  return (
    <div
      ref={ref}
      className={`flat-map flat-map--${slot}`}
      role={slot === 'mini' ? 'button' : undefined}
      tabIndex={slot === 'mini' ? 0 : undefined}
      onClick={slot === 'mini' ? onSwapRequest : undefined}
      onKeyDown={(e) => {
        if (slot === 'mini' && (e.key === 'Enter' || e.key === ' ') && onSwapRequest) {
          e.preventDefault();
          onSwapRequest();
        }
      }}
      aria-label={
        slot === 'mini'
          ? 'World map overview — click to expand'
          : 'World map — drag to pan, scroll to zoom'
      }
    />
  );
}
