// The four screenshot scenes behind ?shot=start|play|ring|land.
// Each one places the world with the same code the live game uses
// (world.placeForShot), then steps the flight model a few frames so the
// instruments settle, so the frame is what a real sortie looks like and
// the same seed always gives the same frame.
import { STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const SETTLE_STEPS = 12;

export function stageShot(name, world) {
  const known = name === 'play' || name === 'ring' || name === 'land' ? name : 'start';
  world.placeForShot(known);
  const idle = { pitchInput: 0, bankInput: 0, throttleDelta: 0, brake: false };
  for (let i = 0; i < SETTLE_STEPS; i += 1) {
    // On the title scene the world is parked; stepping would lift off, so
    // only the flying scenes get a settle pass.
    if (known !== 'start') world.step(STEP, idle, true);
  }
  if (known === 'start') return { screen: SCREEN_TITLE, best: 0 };
  return { screen: SCREEN_PLAY, best: world.state.score };
}

export function shotNames() {
  return ['start', 'play', 'ring', 'land'];
}
