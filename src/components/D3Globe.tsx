import { useEffect, useRef, useCallback } from 'react';
import {
  select,
  geoOrthographic,
  geoPath,
  geoGraticule10,
  drag,
  easeCubicInOut,
  timer,
} from 'd3';
import type { GeoPermissibleObjects } from 'd3';
import { feature } from 'topojson-client';
import type { Journey, JourneyStop } from '../types/journey';
import {
  buildElevatedArcCoordinates,
  rotationForLatLng,
  lerpRotation,
  toGeoCoords,
  isOnFrontHemisphere,
  labelOffsetFromCenter,
} from '../lib/geo';
import { theme } from '../lib/theme';
import { applyPathGradient } from '../lib/pathGradient';

const WORLD_URL =
  'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

interface D3GlobeProps {
  journey: Journey | null;
  activeStopIndex: number;
  revealedArcs: number;
  isPlaying: boolean;
  slot: 'hero' | 'mini';
}

interface ArcDatum {
  id: number;
  coords: [number, number][];
  complete: boolean;
}

export function D3Globe({
  journey,
  activeStopIndex,
  revealedArcs,
  isPlaying,
  slot,
}: D3GlobeProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const projectionRef = useRef(geoOrthographic());
  const landRef = useRef<GeoPermissibleObjects | null>(null);
  const rotationRef = useRef<[number, number, number]>([0, -20, 0]);
  const journeyRef = useRef(journey);
  const isPlayingRef = useRef(isPlaying);
  const userControlRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof timer> | null>(null);
  const pinchStartDistanceRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef<number | null>(null);
  const slotRef = useRef(slot);
  slotRef.current = slot;

  journeyRef.current = journey;
  isPlayingRef.current = isPlaying;

  const draw = useCallback(() => {
    const svg = svgRef.current;
    const land = landRef.current;
    if (!svg) return;

    const projection = projectionRef.current;
    const path = geoPath(projection);
    const sphere = { type: 'Sphere' } as GeoPermissibleObjects;

    const g = select(svg).select<SVGGElement>('.globe-root');

    const isHero = slot === 'hero';

    g.select('.globe-ocean')
      .attr('d', path(sphere) ?? '')
      .attr('fill', theme.ocean)
      .attr('stroke', 'none');

    g.select('.globe-graticule')
      .attr('d', path(geoGraticule10()) ?? '')
      .attr('stroke', theme.graticule)
      .attr('stroke-width', isHero ? 0.4 : 0.25)
      .attr('opacity', isHero ? 0.55 : 0.35);

    if (land) {
      g.select('.globe-land')
        .attr('d', path(land) ?? '')
        .attr('fill', theme.grayLand)
        .attr('stroke', 'none');
    }

    g.select('.globe-hit').attr('d', path(sphere) ?? '');

    const arcData: ArcDatum[] = journey
      ? Array.from({ length: revealedArcs }, (_, i) => ({
          id: i,
          coords: buildElevatedArcCoordinates(
            journey.stops[i],
            journey.stops[i + 1],
            {
              segments: isHero ? 64 : 32,
              elevation: isHero ? 0.14 : 0.05,
            },
          ),
          complete: i < revealedArcs - 1,
        }))
      : [];

    const defsSel = select(svg).select<SVGDefsElement>('defs');
    const defs = defsSel.empty()
      ? select(svg).append('defs')
      : defsSel;

    const arcGroup = g
      .select('.arcs')
      .selectAll<SVGPathElement, ArcDatum>('path.arc')
      .data(arcData, (d) => d.id);

    arcGroup.exit().remove();

    const arcEnter = arcGroup
      .enter()
      .append('path')
      .attr('class', 'arc')
      .attr('fill', 'none')
      .attr('stroke-width', slot === 'hero' ? 3.5 : 2)
      .attr('stroke-linecap', 'round')
      .attr('stroke-linejoin', 'round');

    arcGroup
      .merge(arcEnter)
      .attr('d', (d) =>
        path({
          type: 'LineString',
          coordinates: d.coords,
        } as GeoPermissibleObjects) ?? '',
      )
      .attr('stroke', (d) => {
        if (!journey) return theme.pathGradientEnd;
        const from = journey.stops[d.id];
        const to = journey.stops[d.id + 1];
        const p1 = projection(toGeoCoords(from));
        const p2 = projection(toGeoCoords(to));
        if (!p1 || !p2) return theme.pathGradientEnd;
        return applyPathGradient(
          defs,
          `globe-arc-${journey.id}-${d.id}`,
          p1[0],
          p1[1],
          p2[0],
          p2[1],
        );
      })
      .each(function (d) {
        const el = select(this);
        const len = (this as SVGPathElement).getTotalLength?.() ?? 0;
        if (len && !d.complete && isHero) {
          el.interrupt()
            .attr('stroke-dasharray', `${len} ${len}`)
            .attr('stroke-dashoffset', len)
            .transition()
            .duration(1400)
            .ease(easeCubicInOut)
            .attr('stroke-dashoffset', 0);
        } else {
          el.interrupt()
            .attr('stroke-dasharray', null)
            .attr('stroke-dashoffset', null);
        }
      });

    const activeStop =
      journey && isHero ? journey.stops[activeStopIndex] : null;
    const labelData: JourneyStop[] =
      activeStop &&
      isOnFrontHemisphere(activeStop.lat, activeStop.lng, rotationRef.current)
        ? [activeStop]
        : [];

    const [cx, cy] = projection.translate();
    const labelSel = g
      .select('.labels')
      .selectAll<SVGTextElement, JourneyStop>('text.stop-label')
      .data(labelData, (d) => d.order);

    labelSel
      .exit()
      .transition()
      .duration(350)
      .attr('opacity', 0)
      .remove();

    const labelEnter = labelSel
      .enter()
      .append('text')
      .attr('class', 'stop-label')
      .attr('opacity', 0);

    labelEnter
      .merge(labelSel)
      .each(function (d: JourneyStop) {
        const p = projection(toGeoCoords(d));
        const el = select(this);
        if (!p) {
          el.style('display', 'none');
          return;
        }
        const [lx, ly] = labelOffsetFromCenter(p[0], p[1], cx, cy, 18);
        el.attr('x', lx)
          .attr('y', ly)
          .attr('text-anchor', 'middle')
          .attr('dominant-baseline', 'middle')
          .attr('fill', theme.accent)
          .attr('font-size', 11)
          .attr('font-weight', 500)
          .text(d.place)
          .style('display', null)
          .transition()
          .duration(350)
          .attr('opacity', 1);
      });
  }, [journey, activeStopIndex, revealedArcs, slot]);

  const fitProjection = useCallback(() => {
    const el = wrapRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const h = el.clientHeight;
    const isHero = slotRef.current === 'hero';
    const dim = Math.min(w, h);

    projectionRef.current
      .scale(dim * (isHero ? 0.5 : 0.42))
      .translate([w / 2, h / 2])
      .clipAngle(90)
      .rotate(rotationRef.current);

    if (svgRef.current) {
      select(svgRef.current).attr('width', w).attr('height', h);
    }
    draw();
  }, [draw]);

  const rotateTo = useCallback(
    (lat: number, lng: number, duration = 1400) => {
      if (userControlRef.current) return;
      const svg = svgRef.current;
      if (!svg) return;

      select(svg).interrupt();
      const projection = projectionRef.current;
      const start = [...rotationRef.current] as [number, number, number];
      const end = rotationForLatLng(lat, lng);

      select(svg)
        .transition()
        .duration(duration)
        .ease(easeCubicInOut)
        .tween('rotate', () => (t) => {
          rotationRef.current = lerpRotation(start, end, t);
          projection.rotate(rotationRef.current);
          draw();
        });
    },
    [draw],
  );

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;

    const w = el.clientWidth || 700;
    const h = el.clientHeight || 700;

    const svg = select(el)
      .append('svg')
      .attr('class', 'd3-globe-svg')
      .attr('width', w)
      .attr('height', h);

    svgRef.current = svg.node();
    svg.append('defs');

    const root = svg.append('g').attr('class', 'globe-root');

    root
      .append('path')
      .attr('class', 'globe-ocean')
      .attr('fill', theme.ocean)
      .attr('stroke', 'none');

    root
      .append('path')
      .attr('class', 'globe-graticule')
      .attr('fill', 'none');

    root.append('path').attr('class', 'globe-land');

    root.append('g').attr('class', 'arcs');
    root.append('g').attr('class', 'labels');

    root
      .append('path')
      .attr('class', 'globe-hit')
      .attr('fill', 'transparent')
      .attr('stroke', 'none')
      .attr('cursor', 'grab');

    projectionRef.current
      .scale(Math.min(w, h) * 0.44)
      .translate([w / 2, h / 2])
      .clipAngle(90)
      .rotate(rotationRef.current);

    const applyDrag = (event: { dx: number; dy: number }) => {
      if (isPlayingRef.current || slotRef.current === 'mini') return;
      userControlRef.current = true;
      if (svgRef.current) select(svgRef.current).interrupt();
      const r = projectionRef.current.rotate();
      const k = 0.4;
      rotationRef.current = [r[0] + event.dx * k, r[1] - event.dy * k, r[2]];
      projectionRef.current.rotate(rotationRef.current);
      draw();
    };

    const dragBehavior = drag<SVGSVGElement, unknown>()
      .on('start', () => {
        select(el).classed('is-dragging', true);
      })
      .on('drag', applyDrag)
      .on('end', () => {
        select(el).classed('is-dragging', false);
      });

    svg.call(dragBehavior as never);

    const svgNode = svg.node();
    const getTouchDistance = (touches: TouchList) => {
      if (touches.length < 2) return 0;
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };
    const clamp = (value: number, min: number, max: number) =>
      Math.min(max, Math.max(min, value));

    const handleTouchStart = (event: TouchEvent) => {
      if (slotRef.current === 'mini' || isPlayingRef.current) return;
      if (event.touches.length !== 2) return;
      event.preventDefault();
      userControlRef.current = true;
      pinchStartDistanceRef.current = getTouchDistance(event.touches);
      pinchStartScaleRef.current = projectionRef.current.scale();
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (slotRef.current === 'mini' || isPlayingRef.current) return;
      if (event.touches.length !== 2) return;
      const startDistance = pinchStartDistanceRef.current;
      const startScale = pinchStartScaleRef.current;
      if (!startDistance || !startScale) return;
      event.preventDefault();
      const ratio = getTouchDistance(event.touches) / startDistance;
      const minDim = Math.min(el.clientWidth, el.clientHeight);
      const baseScale = minDim * 0.5;
      const nextScale = clamp(startScale * ratio, baseScale * 0.75, baseScale * 2.2);
      projectionRef.current.scale(nextScale);
      draw();
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (event.touches.length < 2) {
        pinchStartDistanceRef.current = null;
        pinchStartScaleRef.current = null;
      }
    };

    if (svgNode) {
      svgNode.addEventListener('touchstart', handleTouchStart, { passive: false });
      svgNode.addEventListener('touchmove', handleTouchMove, { passive: false });
      svgNode.addEventListener('touchend', handleTouchEnd);
      svgNode.addEventListener('touchcancel', handleTouchEnd);
    }

    fetch(WORLD_URL)
      .then((res) => res.json())
      .then((world) => {
        const topo = world as {
          objects: { countries: Parameters<typeof feature>[1] };
        };
        const countries = topo.objects.countries;
        landRef.current = feature(topo as never, countries) as GeoPermissibleObjects;
        fitProjection();
      })
      .catch(console.error);

    const ro = new ResizeObserver(fitProjection);
    ro.observe(el);
    fitProjection();

    return () => {
      ro.disconnect();
      timerRef.current?.stop();
      if (svgNode) {
        svgNode.removeEventListener('touchstart', handleTouchStart);
        svgNode.removeEventListener('touchmove', handleTouchMove);
        svgNode.removeEventListener('touchend', handleTouchEnd);
        svgNode.removeEventListener('touchcancel', handleTouchEnd);
      }
      svg.remove();
      svgRef.current = null;
    };
  }, [draw, fitProjection]);

  useEffect(() => {
    fitProjection();
  }, [slot, fitProjection]);

  useEffect(() => {
    userControlRef.current = false;
  }, [activeStopIndex, journey?.id]);

  useEffect(() => {
    if (isPlaying) userControlRef.current = false;
  }, [isPlaying]);

  useEffect(() => {
    if (slot !== 'hero' || !journey || userControlRef.current) return;
    const stop = journey.stops[activeStopIndex];
    if (stop) rotateTo(stop.lat, stop.lng);
  }, [journey, activeStopIndex, rotateTo, slot]);

  useEffect(() => {
    if (slot === 'hero') return;
    if (svgRef.current) select(svgRef.current).interrupt();
  }, [slot]);

  useEffect(() => {
    draw();
  }, [revealedArcs, draw, journey]);

  useEffect(() => {
    timerRef.current?.stop();
    if (isPlaying || slot !== 'hero' || journey) return;

    timerRef.current = timer((elapsed) => {
      if (userControlRef.current || isPlayingRef.current || journeyRef.current) return;
      const r = projectionRef.current.rotate();
      rotationRef.current = [(elapsed / 55) % 360, r[1], r[2]];
      projectionRef.current.rotate(rotationRef.current);
      draw();
    });

    return () => timerRef.current?.stop();
  }, [isPlaying, draw, slot, journey]);

  return (
    <div
      ref={wrapRef}
      className={`d3-globe-wrap d3-globe-wrap--${slot}`}
      aria-label="Interactive globe — drag to rotate"
    />
  );
}
