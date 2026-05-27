import type { Journey } from '../types/journey';
import { legSummaryLine, roleLabel } from '../lib/journeyContext';

interface JourneyContextPanelProps {
  journey: Journey;
  activeStopIndex: number;
}

export function JourneyContextPanel({
  journey,
  activeStopIndex,
}: JourneyContextPanelProps) {
  const stop = journey.stops[activeStopIndex];
  const total = journey.stops.length;
  const progress = ((activeStopIndex + 1) / total) * 100;
  const prev = activeStopIndex > 0 ? journey.stops[activeStopIndex - 1] : null;

  return (
    <aside
      className="journey-context"
      aria-live="polite"
      aria-label="Current journey stop"
    >
      <div className="journey-context__header">
        <span className="journey-context__food-name">{journey.name}</span>
        <span className="journey-context__step">
          Step {activeStopIndex + 1} of {total}
        </span>
      </div>

      <div
        className="journey-context__progress"
        role="progressbar"
        aria-valuenow={activeStopIndex + 1}
        aria-valuemin={1}
        aria-valuemax={total}
      >
        <div
          className="journey-context__progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>

      {prev && (
        <p className="journey-context__leg">{legSummaryLine(prev, stop)}</p>
      )}

      <div className="journey-context__card" key={`${journey.id}-${activeStopIndex}`}>
        <span className="journey-context__role">{roleLabel(stop.role)}</span>
        <h2 className="journey-context__place">{stop.place}</h2>
        <p className="journey-context__year">{stop.yearLabel}</p>
        <p className="journey-context__actor">{stop.actor}</p>
      </div>

      <p className="journey-context__tagline">{journey.tagline}</p>
    </aside>
  );
}
