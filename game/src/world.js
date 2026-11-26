// The game state and its rules, with no drawing and no browser in it:
// take-off, rings, landings, crashes, fuel, the clock and the score.
// step() advances one fixed step and returns what happened as bit flags.
import { LAND_POINTS, PLANE, STEP } from './config.js';
import { createFlight, resetFlight, stepFlight, addFuel, takeoffSpeedReached } from './flight.js';
import { createTerrain, groundHeightAt, stripAt, nearestStrip } from './terrain.js';
import { createRings, nextRing, checkRing, ringsPassed, ringScore, refuelForRing } from './rings.js';
import { missionComplete, timeLeft, hopTargets } from './missions.js';

export const EVENT_RING = 1;
export const EVENT_LAND = 2;
export const EVENT_CRASH = 4;
export const EVENT_OVER = 8;
export const EVENT_TAKEOFF = 16;
export const EVENT_STALL = 32;

export function createWorld(random, mission) {
  const terrain = createTerrain(random);
  const rings = createRings(random, mission.rings, terrain);
  const flight = createFlight();
  const state = {
    flight,
    terrain,
    rings,
    mission,
    score: 0,
    ringsHit: 0,
    hopIndex: 0,
    elapsed: 0,
    crashed: false,
    crashReason: '',
    landed: false,
    finished: false,
    goalText: '',
    message: '',
    messageTimer: 0,
    windPhase: 0,
    takeoffGrace: 0,
  };
  resetFlight(flight, 120);
  updateGoal(state);

  function updateGoal(s) {
    if (s.mission.id === 'island-hop') {
      const targets = hopTargets();
      s.goalText = s.hopIndex < targets.length ? `LAND NEXT: ${targets[s.hopIndex].name}` : 'ALL STRIPS LANDED';
    } else {
      s.goalText = `RINGS ${s.ringsHit}/${s.mission.rings}`;
    }
  }

  function reset() {
    resetFlight(flight, 120);
    for (const ring of rings) ring.passed = false;
    state.score = 0;
    state.ringsHit = 0;
    state.hopIndex = 0;
    state.elapsed = 0;
    state.crashed = false;
    state.crashReason = '';
    state.landed = false;
    state.finished = false;
    state.message = '';
    state.messageTimer = 0;
    updateGoal(state);
  }

  function windGust() {
    if (state.mission.wind === 0) return 0;
    state.windPhase += STEP;
    return Math.sin(state.windPhase * 1.7) * 0.9 + Math.sin(state.windPhase * 3.1) * 0.4;
  }

  function step(dt, controls, harmless) {
    let events = 0;
    if (state.finished || state.crashed) return events;
    state.elapsed += dt;
    if (state.messageTimer > 0) state.messageTimer -= dt;

    const gust = windGust();
    const flightEvent = stepFlight(flight, controls, dt, gust);
    if (flightEvent === 'stall') events |= EVENT_STALL;

    if (flight.onGround && takeoffSpeedReached(flight)) {
      flight.onGround = false;
      flight.gearDown = false;
      // A grace window after rotation: the plane is still at runway
      // elevation for the first second, and the ground check below must
      // not read that as a gear-up runway strike.
      state.takeoffGrace = 1.5;
      events |= EVENT_TAKEOFF;
      state.message = 'AIRBORNE — GEAR UP, FLY THE RINGS';
      state.messageTimer = 3;
    }
    if (state.takeoffGrace > 0) state.takeoffGrace -= dt;

    // Rings.
    const ring = nextRing(rings);
    if (ring && checkRing(ring, flight)) {
      state.ringsHit = ringsPassed(rings);
      state.score += ringScore();
      addFuel(flight, refuelForRing());
      events |= EVENT_RING;
      state.message = `RING +${ringScore()}  ·  FUEL +${refuelForRing()}%`;
      state.messageTimer = 2.5;
      updateGoal(state);
    }

    // Ground contact: strip landing, terrain crash, or water ditching.
    const ground = groundHeightAt(terrain, flight.distanceNm);
    const strip = stripAt(terrain, flight.distanceNm);
    if (state.takeoffGrace <= 0 && flight.altitude <= Math.max(ground, strip ? strip.elevation : 0) + 2 && !flight.onGround) {
      const groundLevel = Math.max(ground, strip ? strip.elevation : 0);
      if (strip && flight.gearDown && flight.speed >= 55 && flight.speed <= 95 && Math.abs(flight.verticalSpeed) < 900) {
        flight.onGround = true;
        flight.altitude = strip.elevation;
        state.landed = true;
        events |= EVENT_LAND;
        if (state.mission.id === 'island-hop') {
          const targets = hopTargets();
          if (state.hopIndex < targets.length && targets[state.hopIndex].nm === strip.nm) {
            state.hopIndex += 1;
            state.score += LAND_POINTS;
            state.message = `LANDED ${strip.name} +${LAND_POINTS}`;
            updateGoal(state);
          } else {
            state.message = `LANDED ${strip.name} — WRONG STRIP, FLY ON`;
          }
        } else {
          state.score += LAND_POINTS;
          state.message = `LANDED ${strip.name} +${LAND_POINTS} — SORTIE BANKED, FUEL FULL`;
          addFuel(flight, 100);
          flight.onGround = false;
          flight.altitude = strip.elevation + 2;
          state.landed = false;
        }
        state.messageTimer = 3;
      } else {
        state.crashed = true;
        state.crashReason = strip
          ? 'TOO FAST, TOO STEEP, OR GEAR UP ON THE RUNWAY'
          : ground > 10
            ? 'FLEW INTO THE MOUNTAIN'
            : 'DITCHED IN THE SEA';
        events |= EVENT_CRASH | EVENT_OVER;
      }
    }

    // Out of fuel over water or terrain: glide down, then the ground decides.
    if (flight.fuel <= 0 && flight.altitude <= ground + 2 && !flight.onGround) {
      state.crashed = true;
      state.crashReason = 'OUT OF FUEL — GLIDED INTO THE GROUND';
      events |= EVENT_CRASH | EVENT_OVER;
    }

    if (missionComplete(state.mission, state)) {
      state.finished = true;
      state.score += Math.round(timeLeft(state.mission, state.elapsed)) * 2;
      events |= EVENT_OVER;
    } else if (timeLeft(state.mission, state.elapsed) <= 0) {
      state.finished = true;
      events |= EVENT_OVER;
    }
    return events;
  }

  // Switch sortie on the title screen: rebuild the ring set for the new
  // mission so its ring count matches, then reset the flight.
  function setMission(mission) {
    state.mission = mission;
    rings.length = 0;
    for (const ring of createRings(random, mission.rings, terrain)) rings.push(ring);
    reset();
  }

  // Mark the first `count` rings as already flown, so the staged counter
  // agrees with the ring list when the settle pass flies the next one.
  function markRingsPassed(count) {
    for (let i = 0; i < rings.length && i < count; i += 1) rings[i].passed = true;
    state.ringsHit = ringsPassed(rings);
  }

  // Deterministic staged states for screenshots: the same code path the
  // live game uses, with the plane placed where a real sortie would be.
  function placeForShot(name) {
    reset();
    if (name === 'start') {
      flight.onGround = true;
      flight.altitude = 120;
      flight.throttle = 0.35;
      flight.speed = 0;
      state.message = 'PRESS ENTER OR CLICK TO TAKE OFF';
      state.messageTimer = 99;
      return;
    }
    if (name === 'play') {
      markRingsPassed(2);
      const ring = nextRing(rings);
      flight.onGround = false;
      flight.gearDown = false;
      flight.distanceNm = ring ? ring.nm - 6.4 : 12.4;
      flight.altitude = 2350;
      flight.speed = 118;
      flight.throttle = 0.72;
      flight.bank = 28;
      flight.pitch = 2;
      flight.heading = 96;
      flight.fuel = 74;
      flight.lateralNm = 0.4;
      state.elapsed = 84;
      state.score = 240;
      updateGoal(state);
      return;
    }
    if (name === 'ring') {
      markRingsPassed(3);
      const ring = nextRing(rings);
      flight.onGround = false;
      flight.gearDown = false;
      // Park 0.8 nm short of the hoop: the settle pass must not fly
      // through it (that would mark it passed and the next hoop, 8 nm
      // away, would be the one on screen). The hoop fills the frame.
      flight.distanceNm = ring ? ring.nm - 0.8 : 22;
      flight.altitude = ring ? ring.altitudeFt : 1800;
      flight.speed = 126;
      flight.throttle = 0.8;
      flight.bank = -12;
      flight.pitch = 1;
      flight.heading = 90;
      flight.fuel = 61;
      flight.lateralNm = ring ? ring.lateralNm : 0;
      state.elapsed = 132;
      state.score = 300;
      state.message = 'THROUGH THE RING — HOLD YOUR LINE';
      state.messageTimer = 99;
      updateGoal(state);
      return;
    }
    // land
    markRingsPassed(5);
    flight.onGround = false;
    flight.gearDown = true;
    flight.distanceNm = 17.4;
    flight.altitude = 420;
    flight.speed = 78;
    flight.throttle = 0.32;
    flight.bank = 4;
    flight.pitch = -3;
    flight.heading = 90;
    flight.fuel = 48;
    flight.verticalSpeed = -420;
    state.elapsed = 196;
    state.score = 690;
    state.message = 'FINAL APPROACH — KALIURANG, GEAR DOWN';
    state.messageTimer = 99;
    updateGoal(state);
  }

  return { state, reset, step, placeForShot, setMission, nearestStrip: () => nearestStrip(flight.distanceNm) };
}
