# Foodmap

Interactive **D3.js** orthographic globe tracing how ingredients traveled the world and rooted in Indian cuisine.

## Run locally

```bash
npm install
npm run dev
```

Open **http://localhost:5173/**

## How to use

1. Pick an ingredient in the left panel.
2. Click **Play journey** — the globe rotates to each stop and draws glowing great-circle arcs.
3. Click timeline stops to jump. Drag the globe when no journey is selected.
4. **Close** returns to auto-rotating idle mode.

## Stack

- Vite + React + TypeScript
- **D3** (`geoOrthographic`, `geoPath`, `geoInterpolate`, drag, transitions)
- **TopoJSON** world atlas (Natural Earth 110m via CDN)
- Journey data in `src/data/journeys.json`

## Project layout

```
src/components/D3Globe.tsx   ← SVG globe, arcs, markers
src/lib/geo.ts               ← great-circle arcs & rotation math
src/hooks/useJourneyPlayback.ts
```
# CulinaryMap
# CulinaryMap
