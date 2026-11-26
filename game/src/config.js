// Merapi Run — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const VIEW = { width: 1280, height: 720, horizonY: 300 };
export const STEP = 1 / 60;
export const BEST_KEY = 'merapi-run.best';

// Flight tuning: speeds in knots, altitudes in feet, distances in nautical miles.
export const PLANE = {
  stallSpeed: 58,
  cruiseSpeed: 118,
  maxSpeed: 168,
  minSpeed: 42,
  climbRate: 9.5,
  sinkRate: 7.0,
  turnRate: 34,
  bankMax: 52,
  throttleAccel: 26,
  drag: 6.5,
  brakeDrag: 26,
  fuelBurn: 0.55,
  fuelPerRing: 6,
  tankFull: 100,
};

export const MISSION_DEFS = [
  { id: 'ring-run', name: 'RING RUN', blurb: 'Fly 8 glowing rings against the clock', rings: 8, timeLimit: 240, wind: 0 },
  { id: 'island-hop', name: 'ISLAND HOP', blurb: 'Land on 3 airstrips in order, then come home', rings: 5, timeLimit: 420, wind: 0 },
  { id: 'storm-dash', name: 'STORM DASH', blurb: 'Rings in wind gusts and rain — hold your line', rings: 8, timeLimit: 260, wind: 1 },
];

export const RING_POINTS = 100;
export const LAND_POINTS = 250;
export const RING_RADIUS_FT = 260;

export const PALETTE = {
  skyTop: '#2b3a6e',
  skyMid: '#e8804a',
  skyLow: '#f7b267',
  sun: '#ffd98a',
  sea: '#1d5f7a',
  seaDeep: '#123f57',
  islandFar: '#5d4a7a',
  islandNear: '#2f6b4f',
  volcano: '#4a2f45',
  volcanoSnow: '#f2e8d5',
  terraces: '#7fb069',
  village: '#f4d58d',
  runway: '#3a3f4a',
  runwayLight: '#ffd166',
  ring: '#39d0ff',
  ringCore: '#e8fbff',
  planeBody: '#f4f1e6',
  planeWing: '#d94f3d',
  planeTrim: '#1f6f8b',
  panel: '#141a26',
  panelEdge: '#3d4a63',
  text: '#f5f1e6',
  muted: '#b8c0cf',
  warn: '#ff5a4e',
  good: '#5ee6a8',
  fuel: '#ffb703',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';
