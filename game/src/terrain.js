// The island chain: volcano, coastline, rice terraces, fishing villages
// and the grass airstrips. Terrain is a function of distance along the
// route, so physics, rings and the renderer all agree on where the ground is.
import { pickInRange } from './random.js';

// Airstrips along the route, in nautical miles, with a name and elevation.
export const STRIPS = [
  { nm: 0, name: 'MERAPI FIELD', elevation: 120, lengthNm: 0.9 },
  { nm: 18, name: 'KALIURANG', elevation: 210, lengthNm: 0.8 },
  { nm: 36, name: 'PARANGTRITIS', elevation: 40, lengthNm: 0.8 },
  { nm: 55, name: 'BOROBUDUR', elevation: 260, lengthNm: 0.9 },
];

export function createTerrain(random) {
  const islands = [];
  // Volcano island first, then a spread of smaller islands down the route.
  islands.push({ centreNm: 9, widthNm: 11, peakFt: 5200, volcano: true });
  islands.push({ centreNm: 27, widthNm: 9, peakFt: 1800, volcano: false });
  islands.push({ centreNm: 46, widthNm: 10, peakFt: 2600, volcano: false });
  islands.push({ centreNm: 63, widthNm: 8, peakFt: 1200, volcano: false });
  const villages = [];
  for (const island of islands) {
    const count = 2 + Math.floor(random() * 3);
    for (let i = 0; i < count; i += 1) {
      villages.push({
        nm: island.centreNm + pickInRange(random, -island.widthNm / 2 + 1, island.widthNm / 2 - 1),
        side: random() < 0.5 ? -1 : 1,
        houses: 4 + Math.floor(random() * 6),
      });
    }
  }
  const clouds = [];
  for (let i = 0; i < 26; i += 1) {
    clouds.push({
      nm: random() * 70,
      y: 60 + random() * 150,
      scale: 0.6 + random() * 1.4,
      speed: 0.4 + random() * 0.8,
    });
  }
  return { islands, villages, clouds };
}

// Ground height in feet at a distance along the route. Sea is 0.
export function groundHeightAt(terrain, distanceNm) {
  let height = 0;
  for (const island of terrain.islands) {
    const d = (distanceNm - island.centreNm) / (island.widthNm / 2);
    if (Math.abs(d) >= 1) continue;
    const profile = Math.cos(d * Math.PI * 0.5);
    const peak = island.peakFt * profile * profile;
    if (peak > height) height = peak;
  }
  return height;
}

export function stripAt(terrain, distanceNm) {
  for (const strip of STRIPS) {
    if (Math.abs(distanceNm - strip.nm) <= strip.lengthNm / 2) return strip;
  }
  return null;
}

export function nearestStrip(distanceNm) {
  let best = STRIPS[0];
  for (const strip of STRIPS) {
    if (Math.abs(strip.nm - distanceNm) < Math.abs(best.nm - distanceNm)) best = strip;
  }
  return best;
}
