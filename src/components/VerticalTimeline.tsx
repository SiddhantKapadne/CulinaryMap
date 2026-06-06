import { useEffect, useRef } from 'react';
import type { Journey } from '../types/journey';
import { timelineSpacingsBeforeStops } from '../lib/years';

interface VerticalTimelineProps {
  journey: Journey;
  activeStopIndex: number;
  onStopClick: (index: number) => void;
}

export function VerticalTimeline({
  journey,
  activeStopIndex,
  onStopClick,
}: VerticalTimelineProps) {
  const spacings = timelineSpacingsBeforeStops(journey.stops);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    itemRefs.current[activeStopIndex]?.scrollIntoView({
      block: 'center',
      inline: 'center',
      behavior: 'smooth',
    });
  }, [activeStopIndex, journey.id]);

  return (
    <nav className="vertical-timeline" aria-label={`${journey.name} timeline`}>
      <h2 className="vertical-timeline__title">{journey.name}</h2>
      <div className="vertical-timeline__scroll">
        <div className="vertical-timeline__inner">
          <div className="vertical-timeline__rail" aria-hidden />
          <ul className="vertical-timeline__list">
            {journey.stops.map((stop, i) => {
              const isActive = i === activeStopIndex;
              return (
                <li
                  key={stop.order}
                  ref={(el) => {
                    itemRefs.current[i] = el;
                  }}
                  className="vertical-timeline__item"
                  style={{ marginTop: `${spacings[i]}rem` }}
                >
                  <button
                    type="button"
                    className={`vertical-timeline__entry ${isActive ? 'vertical-timeline__entry--active' : ''}`}
                    onClick={() => onStopClick(i)}
                  >
                    <span className="vertical-timeline__year">{stop.yearLabel}</span>
                    <span className="vertical-timeline__tick" aria-hidden />
                    <span className="vertical-timeline__location">{stop.place}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </nav>
  );
}
