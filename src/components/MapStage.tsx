import { useEffect, useState } from 'react';
import { D3Globe } from './D3Globe';
import { FlatWorldMap } from './FlatWorldMap';
import { JourneyContextPanel } from './JourneyContextPanel';
import type { Journey } from '../types/journey';

interface MapStageProps {
  journey: Journey | null;
  activeStopIndex: number;
  revealedArcs: number;
  isPlaying: boolean;
}

export function MapStage({
  journey,
  activeStopIndex,
  revealedArcs,
  isPlaying,
}: MapStageProps) {
  const [globeIsHero, setGlobeIsHero] = useState(true);
  const swapViews = () => setGlobeIsHero((v) => !v);

  useEffect(() => {
    setGlobeIsHero(true);
  }, [journey?.id]);

  return (
    <>
    <div className="stage__maps" data-globe-hero={globeIsHero}>
      <div
        className={`map-slot map-slot--globe ${globeIsHero ? 'is-hero' : 'is-mini'}`}
        role={globeIsHero ? undefined : 'button'}
        tabIndex={globeIsHero ? undefined : 0}
        onClick={globeIsHero ? undefined : swapViews}
        onKeyDown={(e) => {
          if (!globeIsHero && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            swapViews();
          }
        }}
        aria-label={globeIsHero ? undefined : 'Open globe view'}
      >
        <D3Globe
          journey={journey}
          activeStopIndex={activeStopIndex}
          revealedArcs={revealedArcs}
          isPlaying={isPlaying}
          slot={globeIsHero ? 'hero' : 'mini'}
        />
      </div>

      {journey && (
        <div
          className={`map-slot map-slot--flat ${globeIsHero ? 'is-mini' : 'is-hero'}`}
        >
          <FlatWorldMap
            journey={journey}
            slot={globeIsHero ? 'mini' : 'hero'}
            activeStopIndex={activeStopIndex}
            revealedArcs={revealedArcs}
            onSwapRequest={globeIsHero ? swapViews : undefined}
          />
        </div>
      )}
    </div>

    {journey && (
      <JourneyContextPanel
        journey={journey}
        activeStopIndex={activeStopIndex}
      />
    )}
    </>
  );
}
