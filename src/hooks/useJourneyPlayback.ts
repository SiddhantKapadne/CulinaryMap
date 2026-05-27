import { useCallback, useEffect, useRef, useState } from 'react';
import type { Journey, JourneyStop } from '../types/journey';
import { journeys } from '../lib/journeys';

const READ_MS = 2200;
const FLY_MS = 1400;

function delay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const id = window.setTimeout(resolve, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(id);
        reject(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

export function useJourneyPlayback() {
  const [selectedId, setSelectedId] = useState<string | null>('chili-pepper');
  const [activeStopIndex, setActiveStopIndex] = useState(0);
  const [revealedArcs, setRevealedArcs] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  const journey: Journey | null =
    selectedId ? journeys.find((j) => j.id === selectedId) ?? null : null;

  const play = useCallback(async () => {
    if (!journey) return;
    abortRef.current?.abort();
    const ac = new AbortController();
    abortRef.current = ac;
    setIsPlaying(true);

    try {
      setActiveStopIndex(0);
      setRevealedArcs(0);

      for (let i = 0; i < journey.stops.length; i++) {
        setActiveStopIndex(i);
        if (i > 0) {
          setRevealedArcs(i);
          await delay(FLY_MS, ac.signal);
        }
        await delay(READ_MS, ac.signal);
      }
    } catch {
      /* aborted */
    } finally {
      if (!ac.signal.aborted) setIsPlaying(false);
    }
  }, [journey]);

  const selectJourney = useCallback((id: string) => {
    abortRef.current?.abort();
    setIsPlaying(false);
    setSelectedId(id);
    setActiveStopIndex(0);
    setRevealedArcs(0);
    setPlayKey((k) => k + 1);
  }, []);

  useEffect(() => {
    if (!selectedId || !journey) return;
    play();
  }, [selectedId, journey?.id, playKey, play]);

  const clearJourney = useCallback(() => {
    abortRef.current?.abort();
    setIsPlaying(false);
    setSelectedId(null);
    setActiveStopIndex(0);
    setRevealedArcs(0);
  }, []);

  const goToStop = useCallback(
    (index: number) => {
      if (!journey) return;
      const clamped = Math.max(0, Math.min(index, journey.stops.length - 1));
      abortRef.current?.abort();
      setIsPlaying(false);
      setActiveStopIndex(clamped);
      setRevealedArcs(clamped);
    },
    [journey],
  );

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const activeStop: JourneyStop | null = journey?.stops[activeStopIndex] ?? null;

  return {
    journeys,
    journey,
    selectedId,
    activeStopIndex,
    activeStop,
    revealedArcs,
    isPlaying,
    selectJourney,
    clearJourney,
    goToStop,
  };
}
