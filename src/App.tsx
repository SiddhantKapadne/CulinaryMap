import { IngredientSelector } from './components/IngredientSelector';
import { VerticalTimeline } from './components/VerticalTimeline';
import { MapStage } from './components/MapStage';
import { useJourneyPlayback } from './hooks/useJourneyPlayback';
import './App.css';

function App() {
  const {
    journeys,
    journey,
    selectedId,
    activeStopIndex,
    revealedArcs,
    isPlaying,
    selectJourney,
    goToStop,
  } = useJourneyPlayback();

  return (
    <div className="app">
      <aside className="sidebar">
        <header className="sidebar__header">
          <h1 className="sidebar__title">India&apos;s Culinary Trail</h1>
          <p className="sidebar__subtitle">
            global flavours that travelled and influenced the Indian taste buds
            from time to time
          </p>
        </header>

        <IngredientSelector
          journeys={journeys}
          selectedId={selectedId}
          onSelect={selectJourney}
        />

        {journey && (
          <div className="sidebar__journey">
            <VerticalTimeline
              journey={journey}
              activeStopIndex={activeStopIndex}
              onStopClick={goToStop}
            />
          </div>
        )}

        <footer className="sidebar__footer">
          <p className="sidebar__credit">Siddhant Kapadne</p>
          <p className="sidebar__credit">ksiddhant46@gmail.com</p>
          <p className="sidebar__credit sidebar__credit--pill">
            <a
              className="portfolio-pill"
              href="https://www.siddhant.website/"
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="portfolio-pill__dot" aria-hidden />
              Portfolio
            </a>
          </p>
        </footer>
      </aside>

      <main className="stage">
        <MapStage
          journey={journey}
          activeStopIndex={activeStopIndex}
          revealedArcs={revealedArcs}
          isPlaying={isPlaying}
        />
      </main>

      <footer className="app-mobile-footer">
        <p className="sidebar__credit">Siddhant Kapadne</p>
        <p className="sidebar__credit">ksiddhant46@gmail.com</p>
        <p className="sidebar__credit sidebar__credit--pill">
          <a
            className="portfolio-pill"
            href="https://www.siddhant.website/"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="portfolio-pill__dot" aria-hidden />
            Portfolio
          </a>
        </p>
      </footer>
    </div>
  );
}

export default App;
