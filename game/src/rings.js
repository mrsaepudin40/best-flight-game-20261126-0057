// Target rings: glowing hoops strung along the route. Flying through one
// scores, tops the fuel up a little and chimes. Missing one costs time,
// never a life — the clock is the punishment.
import { PLANE, RING_POINTS, RING_RADIUS_FT } from './config.js';
import { pickInRange } from './random.js';

export function createRings(random, count, terrain) {
  const rings = [];
  for (let i = 0; i < count; i += 1) {
    const nm = 4 + i * (52 / Math.max(1, count - 1)) + pickInRange(random, -1.2, 1.2);
    rings.push({
      nm,
      altitudeFt: pickInRange(random, 900, 3200),
      lateralNm: pickInRange(random, -2.2, 2.2),
      passed: false,
      pulse: random() * Math.PI * 2,
    });
  }
  return rings;
}

export function nextRing(rings) {
  for (const ring of rings) {
    if (!ring.passed) return ring;
  }
  return null;
}

export function ringsPassed(rings) {
  let count = 0;
  for (const ring of rings) if (ring.passed) count += 1;
  return count;
}

// True when the plane is inside the hoop this step. The hoop is a vertical
// circle facing the route; distance along the route and lateral offset both
// have to be close, and altitude within the ring radius.
export function checkRing(ring, flight) {
  if (!ring || ring.passed) return false;
  const along = Math.abs(flight.distanceNm - ring.nm);
  const side = Math.abs(flight.lateralNm - ring.lateralNm);
  const vertical = Math.abs(flight.altitude - ring.altitudeFt);
  if (along < 0.35 && side < 0.9 && vertical < RING_RADIUS_FT) {
    ring.passed = true;
    return true;
  }
  return false;
}

export function ringScore() {
  return RING_POINTS;
}

export function refuelForRing() {
  return PLANE.fuelPerRing;
}
