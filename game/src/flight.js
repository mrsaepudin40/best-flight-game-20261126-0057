// Flight physics: throttle, pitch, bank, speed, stall and fuel.
// Pure numbers in, pure numbers out — no drawing, no browser, no sound.
// Pitch is degrees nose-up (positive climbs). Bank is degrees of roll;
// a banked plane turns, and a hard bank bleeds speed. Throttle is 0..1.
import { PLANE } from './config.js';

export function createFlight() {
  return {
    speed: 0,
    altitude: 0,
    heading: 90,
    pitch: 0,
    bank: 0,
    throttle: 0,
    fuel: PLANE.tankFull,
    gearDown: true,
    onGround: true,
    stalled: false,
    distanceNm: 0,
    lateralNm: 0,
    verticalSpeed: 0,
  };
}

export function resetFlight(flight, startAltitude) {
  flight.speed = 0;
  flight.altitude = startAltitude;
  flight.heading = 90;
  flight.pitch = 0;
  flight.bank = 0;
  flight.throttle = 0;
  flight.fuel = PLANE.tankFull;
  flight.gearDown = true;
  flight.onGround = true;
  flight.stalled = false;
  flight.distanceNm = 0;
  flight.lateralNm = 0;
  flight.verticalSpeed = 0;
}

// controls: { pitchInput: -1..1, bankInput: -1..1, throttleDelta, brake }
// Returns an event string ('stall' | 'fuel-empty' | '') for the caller.
export function stepFlight(flight, controls, dt, windGust) {
  const gust = windGust || 0;
  flight.throttle = Math.max(0, Math.min(1, flight.throttle + controls.throttleDelta));
  if (controls.brake) flight.throttle = Math.max(0, flight.throttle - dt * 0.8);

  const targetBank = controls.bankInput * PLANE.bankMax;
  flight.bank += (targetBank - flight.bank) * Math.min(1, dt * 3.2);
  const targetPitch = controls.pitchInput * 14;
  flight.pitch += (targetPitch - flight.pitch) * Math.min(1, dt * 2.6);

  const turn = -flight.bank * (PLANE.turnRate / PLANE.bankMax) * dt * (flight.speed / 120);
  flight.heading = (flight.heading + turn + gust * dt * 6 + 360) % 360;
  flight.lateralNm += Math.sin(((flight.heading - 90) * Math.PI) / 180) * (flight.speed * dt / 3600) * 8;

  const thrust = flight.throttle * PLANE.throttleAccel;
  const drag = PLANE.drag * (flight.speed / PLANE.maxSpeed) + (controls.brake ? PLANE.brakeDrag : 0);
  const bankBleed = Math.abs(flight.bank) * 0.16;
  flight.speed += (thrust - drag - bankBleed) * dt;
  if (flight.speed < 0) flight.speed = 0;
  if (flight.speed > PLANE.maxSpeed) flight.speed = PLANE.maxSpeed;

  flight.stalled = !flight.onGround && flight.speed < PLANE.stallSpeed && flight.pitch > 4;
  let climb = flight.pitch * PLANE.climbRate * (flight.speed / 110);
  if (flight.stalled) climb = -PLANE.sinkRate * 2.2;
  if (flight.onGround && flight.speed < 62) climb = 0;
  flight.verticalSpeed = climb * 60;
  flight.altitude += climb * dt * 10;
  if (flight.altitude < 0) flight.altitude = 0;

  flight.distanceNm += (flight.speed * dt / 3600) * Math.cos(((flight.heading - 90) * Math.PI) / 180);

  if (!flight.onGround && flight.fuel > 0) {
    flight.fuel -= (PLANE.fuelBurn * (0.35 + flight.throttle)) * dt;
    if (flight.fuel <= 0) {
      flight.fuel = 0;
      flight.throttle = 0;
      return 'fuel-empty';
    }
  }
  if (flight.stalled) return 'stall';
  return '';
}

export function addFuel(flight, amount) {
  flight.fuel = Math.min(PLANE.tankFull, flight.fuel + amount);
}

export function takeoffSpeedReached(flight) {
  return flight.onGround && flight.speed >= 62;
}
