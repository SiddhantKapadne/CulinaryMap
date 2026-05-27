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
          <h1 className="sidebar__title">India&apos;s Culinary journey</h1>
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
            <p className="sidebar__ingredient">{journey.name}</p>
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
      </footer>
    </div>
  );
}

export default App;
