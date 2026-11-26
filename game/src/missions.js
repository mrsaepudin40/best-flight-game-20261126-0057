// The three sorties. Each one is the same flight model with a different
// goal, so a player who learns throttle and turn discipline in one mission
// carries it into the next.
import { MISSION_DEFS } from './config.js';
import { STRIPS } from './terrain.js';

export function missionList() {
  return MISSION_DEFS;
}

export function missionByIndex(index) {
  return MISSION_DEFS[((index % MISSION_DEFS.length) + MISSION_DEFS.length) % MISSION_DEFS.length];
}

// Island Hop landing order: the three strips after home, in route order.
export function hopTargets() {
  return STRIPS.slice(1);
}

export function missionGoalText(mission, state) {
  if (mission.id === 'ring-run') {
    return `RINGS ${state.ringsHit}/${mission.rings} — BEAT THE CLOCK`;
  }
  if (mission.id === 'island-hop') {
    const next = state.hopIndex < hopTargets().length ? hopTargets()[state.hopIndex].name : 'HOME';
    return `LAND NEXT: ${next}  (${state.hopIndex}/${hopTargets().length})`;
  }
  return `STORM RINGS ${state.ringsHit}/${mission.rings} — HOLD YOUR LINE`;
}

export function missionComplete(mission, state) {
  if (mission.id === 'ring-run' || mission.id === 'storm-dash') {
    return state.ringsHit >= mission.rings;
  }
  return state.hopIndex >= hopTargets().length;
}

export function timeLeft(mission, elapsed) {
  return Math.max(0, mission.timeLimit - elapsed);
}
