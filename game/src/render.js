// The renderer: golden-hour sky, a perspective ground plane that narrows
// to the horizon, a runway receding into the distance, glowing ring tunnels
// ahead, the plane and the cockpit frame. One canvas, one style: warm low
// sun, teal sea, green terraces, red-trimmed plane.
// The chase view keeps the plane low-centre and the world moving past it.
import { PALETTE, VIEW } from './config.js';
import { drawAircraft, drawWreck } from './aircraft.js';
import { drawHud } from './hud.js';
import { STRIPS } from './terrain.js';
import { nextRing } from './rings.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

// The world area runs to the top of the bottom HUD panel.
const GROUND_BOTTOM = 602;
const VP_X = 640;

function skyGradient(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW.horizonY + 40);
  gradient.addColorStop(0, PALETTE.skyTop);
  gradient.addColorStop(0.55, PALETTE.skyMid);
  gradient.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW.width, VIEW.horizonY + 40);
}

function drawSun(ctx, time) {
  const x = 980;
  const y = 168 + Math.sin(time * 0.1) * 4;
  const glow = ctx.createRadialGradient(x, y, 10, x, y, 150);
  glow.addColorStop(0, 'rgba(255, 217, 138, 0.95)');
  glow.addColorStop(0.35, 'rgba(255, 190, 90, 0.45)');
  glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 160, y - 160, 320, 320);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(x, y, 42, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, state, time) {
  ctx.fillStyle = 'rgba(255, 236, 210, 0.7)';
  for (const cloud of state.terrain.clouds) {
    const drift = ((cloud.nm - state.flight.distanceNm * 0.4 + time * cloud.speed) % 70 + 70) % 70;
    const x = (drift / 70) * VIEW.width;
    const y = 90 + (cloud.y % 110);
    const s = cloud.scale * 0.8;
    ctx.beginPath();
    ctx.ellipse(x, y, 52 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 34 * s, y + 4 * s, 36 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 36 * s, y + 5 * s, 32 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- Perspective projection -------------------------------------------
// Everything ahead is measured in nautical miles along the route.
// depthFrac: 0 at the plane, -> 1 far away. Ground points slide from the
// bottom edge of the world area up to the horizon as they recede.
function depthFrac(aheadNm) {
  return Math.max(0, aheadNm) / (Math.max(0, aheadNm) + 2.5);
}

function groundY(aheadNm, horizonY) {
  const f = depthFrac(aheadNm);
  return horizonY + (GROUND_BOTTOM - horizonY) * Math.pow(1 - f, 1.6);
}

function groundX(aheadNm, lateralNm, flight) {
  const f = depthFrac(aheadNm);
  return VP_X + (lateralNm - flight.lateralNm) * 520 * Math.pow(1 - f, 0.85);
}

function drawVolcano(ctx, horizonY, time, peakX, baseW, height, haze) {
  const peakY = horizonY - height;
  ctx.save();
  ctx.globalAlpha = 1 - haze * 0.55;
  ctx.fillStyle = PALETTE.volcano;
  ctx.beginPath();
  ctx.moveTo(peakX - baseW / 2, horizonY + 2);
  ctx.lineTo(peakX - 26, peakY + height * 0.22);
  ctx.lineTo(peakX, peakY);
  ctx.lineTo(peakX + 26, peakY + height * 0.22);
  ctx.lineTo(peakX + baseW / 2, horizonY + 2);
  ctx.closePath();
  ctx.fill();
  // Small snow cap hugging the peak.
  ctx.fillStyle = PALETTE.volcanoSnow;
  ctx.beginPath();
  ctx.moveTo(peakX - 15, peakY + height * 0.13);
  ctx.lineTo(peakX, peakY);
  ctx.lineTo(peakX + 15, peakY + height * 0.13);
  ctx.lineTo(peakX + 8, peakY + height * 0.2);
  ctx.lineTo(peakX, peakY + height * 0.16);
  ctx.lineTo(peakX - 8, peakY + height * 0.2);
  ctx.closePath();
  ctx.fill();
  // Smoke drifting off the crater.
  for (let i = 0; i < 3; i += 1) {
    const rise = ((time * 12 + i * 40) % 120) / 120;
    ctx.globalAlpha = (0.5 - rise * 0.4) * (1 - haze * 0.5);
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.arc(peakX + 18 + rise * 26, peakY - 10 - rise * 60, 10 + rise * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawGroundPlane(ctx, state, horizonY) {
  // Sea: hazy pale at the horizon, deep teal near the viewer.
  const sea = ctx.createLinearGradient(0, horizonY, 0, GROUND_BOTTOM);
  sea.addColorStop(0, '#8fb4bd');
  sea.addColorStop(0.35, PALETTE.sea);
  sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizonY, VIEW.width, GROUND_BOTTOM - horizonY);

  // Converging perspective lines: the ground rushing toward the plane.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.lineWidth = 1;
  for (let off = -6; off <= 6; off += 1.5) {
    ctx.beginPath();
    ctx.moveTo(VP_X, horizonY);
    ctx.lineTo(VP_X + off * 260, GROUND_BOTTOM);
    ctx.stroke();
  }
  // Distance bands, bunched near the horizon, spreading near the viewer.
  for (const d of [1.5, 3, 5, 8, 13]) {
    const y = groundY(d, horizonY);
    const f = depthFrac(d);
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.02 + (1 - f) * 0.07})`;
    ctx.lineWidth = 1 + (1 - f) * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(VIEW.width, y);
    ctx.stroke();
  }

  // Sun glitter: a golden path on the sea, converging toward the horizon.
  for (let i = 0; i < 10; i += 1) {
    const d = 1 + i * 1.6;
    const f = depthFrac(d);
    const y = groundY(d, horizonY);
    const w = 130 * (1 - f) + 14;
    ctx.fillStyle = `rgba(255, 217, 138, ${0.34 - f * 0.2})`;
    ctx.fillRect(VP_X + 300 * (1 - f) - w / 2, y, w, 2);
  }

  // Cloud shadows drifting over the sea.
  ctx.fillStyle = 'rgba(10, 32, 48, 0.12)';
  for (let i = 0; i < 6; i += 1) {
    const cloud = state.terrain.clouds[i * 4];
    if (!cloud) continue;
    const d = ((cloud.nm - state.flight.distanceNm * 0.4) % 30 + 30) % 30;
    if (d < 0.6) continue;
    const f = depthFrac(d);
    const x = groundX(d, (cloud.y % 5) - 2, state.flight);
    const y = groundY(d, horizonY);
    ctx.beginPath();
    ctx.ellipse(x, y, 120 * (1 - f) + 20, 12 * (1 - f) + 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawIslands(ctx, state, horizonY) {
  const dist = state.flight.distanceNm;
  for (const island of state.terrain.islands) {
    const dNear = Math.max(0, island.centreNm - island.widthNm / 2 - dist);
    const dFar = island.centreNm + island.widthNm / 2 - dist;
    if (dFar < 0 || dNear > 30) continue;
    const fNear = depthFrac(dNear);
    const fFar = depthFrac(dFar);
    const halfW = island.widthNm / 2;
    const yNear = groundY(dNear, horizonY);
    const yFar = groundY(dFar, horizonY);
    const xNearL = groundX(dNear, -halfW, state.flight);
    const xNearR = groundX(dNear, halfW, state.flight);
    const xFarL = groundX(dFar, -halfW * 0.7, state.flight);
    const xFarR = groundX(dFar, halfW * 0.7, state.flight);
    // Far islands fade into haze; near ones are solid green.
    const haze = Math.min(1, dFar / 24);
    ctx.fillStyle = haze > 0.55 ? PALETTE.islandFar : PALETTE.islandNear;
    ctx.globalAlpha = 1 - haze * 0.35;
    ctx.beginPath();
    ctx.moveTo(xNearL, yNear);
    ctx.lineTo(xFarL, yFar);
    ctx.lineTo(xFarR, yFar);
    ctx.lineTo(xNearR, yNear);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    // A ridge line along the island's spine.
    ctx.strokeStyle = haze > 0.55 ? 'rgba(93, 74, 122, 0.8)' : 'rgba(47, 107, 79, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(xFarL, yFar);
    ctx.lineTo((xFarL + xFarR) / 2, yFar - 26 * (1 - fFar) - 8);
    ctx.lineTo(xFarR, yFar);
    ctx.stroke();
    // Rice terraces on near islands: arcs that follow the perspective.
    if (haze < 0.5) {
      ctx.strokeStyle = 'rgba(127, 176, 105, 0.9)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i += 1) {
        const ty = yNear - 8 - i * 9 * (1 - fNear);
        ctx.beginPath();
        ctx.moveTo(xNearL + 20, ty);
        ctx.quadraticCurveTo(VP_X, ty - 14, xNearR - 20, ty);
        ctx.stroke();
      }
    }
  }
}

function drawStrip(ctx, state, index, horizonY, time, showLabel) {
  const strip = STRIPS[index];
  if (!strip) return;
  const dist = state.flight.distanceNm;
  // A strip whose far threshold is already behind the plane is gone:
  // without this guard the clamped near edge fabricates a runway that
  // starts under the plane and runs to the bottom of the frame.
  if (strip.nm + strip.lengthNm / 2 - dist < -0.5) return;
  const dNear = Math.max(0, strip.nm - strip.lengthNm / 2 - dist);
  if (dNear > 14) return;
  // The runway is drawn longer than its physics length so it visibly
  // recedes into the distance instead of ending in a stub.
  const dFar = Math.max(dNear + 6, strip.nm + strip.lengthNm / 2 - dist);
  if (dFar < 0 || dNear > 26) return;
  const halfW = 0.32;
  const yNear = groundY(dNear, horizonY);
  const yFar = groundY(dFar, horizonY);
  const xNearL = groundX(dNear, -halfW, state.flight);
  const xNearR = groundX(dNear, halfW, state.flight);
  const xFarL = groundX(dFar, -halfW, state.flight);
  const xFarR = groundX(dFar, halfW, state.flight);
  ctx.fillStyle = PALETTE.runway;
  ctx.beginPath();
  ctx.moveTo(xNearL, yNear);
  ctx.lineTo(xFarL, yFar);
  ctx.lineTo(xFarR, yFar);
  ctx.lineTo(xNearR, yNear);
  ctx.closePath();
  ctx.fill();
  // Centreline dashes, shrinking with distance.
  ctx.fillStyle = '#e8e8e8';
  const dashes = 6;
  for (let i = 0; i < dashes; i += 1) {
    const t = (i + 0.5) / dashes;
    const d = dNear + (dFar - dNear) * t;
    const y = groundY(d, horizonY);
    const x = groundX(d, 0, state.flight);
    const w = 16 * (1 - depthFrac(d)) + 3;
    ctx.fillRect(x - w / 2, y - 1, w, 2);
  }
  // Edge lights converging toward the vanishing point.
  const blink = Math.sin(time * 5) > -0.4;
  ctx.fillStyle = blink ? PALETTE.runwayLight : '#7a6a2f';
  for (let i = 0; i <= 5; i += 1) {
    const t = i / 5;
    const d = dNear + (dFar - dNear) * t;
    const y = groundY(d, horizonY);
    for (const side of [-1, 1]) {
      const x = groundX(d, side * halfW, state.flight);
      ctx.beginPath();
      ctx.arc(x, y, 3.5 * (1 - depthFrac(d)) + 1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Name above the far threshold — only the nearest strip is labelled,
  // only when it is close enough to read, and offset right so the plane
  // on the centreline never covers it.
  if (showLabel && dNear <= 8) {
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(strip.name, (xFarL + xFarR) / 2 + 120, yFar - 10);
  }
}

function drawNextRing(ctx, state, horizonY, planeY) {
  const ring = nextRing(state.rings);
  if (!ring) return;
  const flight = state.flight;
  const ahead = ring.nm - flight.distanceNm;
  if (ahead < -0.5 || ahead > 14) return;
  const f = depthFrac(Math.max(0.35, ahead));
  // Keep the hoop on screen: a ring past the frame edge is invisible and
  // unreadable, so clamp its centre to the frame.
  const rx0 = Math.min(250, 26 + 300 * (1 - f));
  let x = groundX(Math.max(0.35, ahead), ring.lateralNm, flight);
  x = Math.max(rx0 * 0.55, Math.min(VIEW.width - rx0 * 0.55, x));
  const y = planeY + (horizonY - planeY) * f - (ring.altitudeFt - flight.altitude) * 0.055 * (1 - f * 0.6);
  const rx = Math.min(250, 26 + 300 * (1 - f));
  const ry = rx * 0.52;
  const pulse = 1 + Math.sin(Date.now() / 280 + ring.pulse) * 0.05;

  // Tunnel depth: a fainter far face, joined to the near face.
  const aheadFar = Math.max(0.35, ahead) + 1.4;
  const fFar = depthFrac(aheadFar);
  const xFar = groundX(aheadFar, ring.lateralNm, flight);
  const yFar = planeY + (horizonY - planeY) * fFar - (ring.altitudeFt - flight.altitude) * 0.055 * (1 - fFar * 0.6);
  const rxFar = Math.min(250, 26 + 300 * (1 - fFar));
  const ryFar = rxFar * 0.52;
  ctx.save();
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(xFar, yFar, rxFar * pulse, ryFar * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    ctx.beginPath();
    ctx.moveTo(x + dx * rx * pulse, y + dy * ry * pulse);
    ctx.lineTo(xFar + dx * rxFar * pulse, yFar + dy * ryFar * pulse);
    ctx.stroke();
  }
  ctx.restore();

  // Near face: glowing hoop.
  ctx.save();
  ctx.globalAlpha = 0.5 + (1 - f) * 0.45;
  ctx.shadowColor = PALETTE.ring;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 7 * (1 - f) + 2;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * pulse, ry * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.ringCore;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y, rx * pulse, ry * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`RING  ·  ${Math.max(0, ahead).toFixed(1)} NM`, x, y - ry - 12);
  ctx.restore();
}

function drawRain(ctx, state, time) {
  if (state.mission.wind === 0) return;
  ctx.strokeStyle = 'rgba(200, 220, 240, 0.5)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 90; i += 1) {
    const x = ((i * 97 + time * 420) % (VIEW.width + 40)) - 20;
    const y = ((i * 61 + time * 640) % 620);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8, y + 18);
    ctx.stroke();
  }
}

function centreText(ctx, text, y, size, colour, weight) {
  ctx.fillStyle = colour;
  ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.width / 2, y);
}

function drawWorld(ctx, state, time, showRing, planeY) {
  const flight = state.flight;
  const altFactor = Math.max(0, Math.min(1, flight.altitude / 3500));
  const horizonY = VIEW.horizonY - altFactor * 36 + flight.pitch * 1.2;
  skyGradient(ctx);
  drawSun(ctx, time);
  drawClouds(ctx, state, time);

  // Merapi on the horizon, left of the sun, with a smaller cone right.
  drawVolcano(ctx, horizonY, time, 330, 540, 175, 0.15);
  drawVolcano(ctx, horizonY, time, 1010, 380, 110, 0.45);

  // Distance haze hugging the horizon.
  const haze = ctx.createLinearGradient(0, horizonY - 30, 0, horizonY + 70);
  haze.addColorStop(0, 'rgba(247, 178, 103, 0)');
  haze.addColorStop(0.5, 'rgba(247, 178, 103, 0.22)');
  haze.addColorStop(1, 'rgba(247, 178, 103, 0)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, horizonY - 30, VIEW.width, 100);

  drawGroundPlane(ctx, state, horizonY);
  drawIslands(ctx, state, horizonY);

  // Near foreground: grass verge at the very bottom of the frame.
  const verge = ctx.createLinearGradient(0, GROUND_BOTTOM - 46, 0, GROUND_BOTTOM);
  verge.addColorStop(0, 'rgba(47, 107, 79, 0)');
  verge.addColorStop(1, 'rgba(38, 92, 66, 0.9)');
  ctx.fillStyle = verge;
  ctx.fillRect(0, GROUND_BOTTOM - 46, VIEW.width, 46);

  // Every airstrip ahead, drawn as a runway receding to the horizon.
  let nearestStrip = -1;
  let nearestAhead = Infinity;
  for (let i = 0; i < STRIPS.length; i += 1) {
    const ahead = STRIPS[i].nm - state.flight.distanceNm;
    if (ahead > -0.5 && ahead < nearestAhead) {
      nearestAhead = ahead;
      nearestStrip = i;
    }
  }
  for (let i = 0; i < STRIPS.length; i += 1) {
    drawStrip(ctx, state, i, horizonY, time, i === nearestStrip);
  }
  if (showRing !== false) drawNextRing(ctx, state, horizonY, planeY);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let time = 0;

  function fit() {
    const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
    canvas.width = VIEW.width;
    canvas.height = VIEW.height;
    canvas.style.width = `${Math.floor(VIEW.width * scale)}px`;
    canvas.style.height = `${Math.floor(VIEW.height * scale)}px`;
  }
  fit();
  window.addEventListener('resize', fit);

  function draw(state, screen, best) {
    time += 1 / 60;
    ctx.clearRect(0, 0, VIEW.width, VIEW.height);
    const flight = state.flight;

    if (screen === SCREEN_TITLE) {
      // Parked on the home strip at dawn: runway receding ahead, the first
      // ring tunnel glowing in the distance, Merapi on the horizon — the
      // whole flight in one frame, HUD lit, title on top.
      drawWorld(ctx, state, time, true, 560);
      drawAircraft(ctx, { ...flight, bank: 0, throttle: 0 }, 640, 560, 1.0, time);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.28)';
      ctx.fillRect(0, 0, VIEW.width, 240);
      centreText(ctx, 'MERAPI RUN', 210, 78, PALETTE.text, 800);
      centreText(ctx, 'A FLIGHT GAME OVER THE VOLCANIC ISLANDS OF INDONESIA', 244, 20, PALETTE.sun, 700);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
      ctx.fillRect(390, 266, 500, 140);
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.strokeRect(390.5, 266.5, 499, 139);
      centreText(ctx, `${state.mission.name} — ${state.mission.blurb.toUpperCase()}`, 304, 17, PALETTE.ring, 700);
      centreText(ctx, 'TAKE OFF · FLY THE RINGS · LAND TO BANK THE SORTIE', 334, 15, PALETTE.text, 600);
      centreText(ctx, 'ARROWS / WASD FLY · SHIFT THROTTLE · SPACE BRAKE · G GEAR', 362, 14, PALETTE.muted, 600);
      centreText(ctx, '1 RING RUN   2 ISLAND HOP   3 STORM DASH      M CYCLE MISSION', 388, 14, PALETTE.muted, 600);
      if (Math.sin(time * 3) > -0.2) centreText(ctx, 'PRESS ENTER OR CLICK TO FLY', 452, 22, PALETTE.sun, 700);
      if (best > 0) centreText(ctx, `BEST SCORE ${best}`, 484, 15, PALETTE.muted, 600);
      drawHud(ctx, state, state.mission, state.mission.timeLimit);
      return;
    }

    drawWorld(ctx, state, time, true, 480);

    if (screen === SCREEN_OVER) {
      if (state.crashed) {
        drawWreck(ctx, 640, 520, 1.1, time);
        ctx.fillStyle = 'rgba(10, 14, 24, 0.55)';
        ctx.fillRect(0, 0, VIEW.width, VIEW.height);
        centreText(ctx, 'CRASHED', 210, 64, PALETTE.warn, 800);
        centreText(ctx, state.crashReason, 252, 20, PALETTE.text, 600);
      } else {
        centreText(ctx, state.finished && state.ringsHit >= state.mission.rings ? 'SORTIE COMPLETE' : 'TIME UP', 210, 64, PALETTE.good, 800);
        centreText(ctx, `${state.mission.name} — ${state.ringsHit} RINGS · SCORE ${state.score}`, 252, 20, PALETTE.text, 600);
      }
      centreText(ctx, `SCORE ${state.score}   ·   BEST ${Math.max(best, state.score)}`, 300, 22, PALETTE.text, 700);
      centreText(ctx, 'PRESS ENTER TO FLY AGAIN', 350, 20, PALETTE.sun, 700);
      drawHud(ctx, state, state.mission, 0);
      return;
    }

    // Play and paused: the chase view, plane big in frame.
    const planeY = 472 - flight.pitch * 2;
    drawAircraft(ctx, flight, 640, planeY, 1.15, time);
    drawRain(ctx, state, time);
    const remaining = Math.max(0, state.mission.timeLimit - state.elapsed);
    drawHud(ctx, state, state.mission, remaining);
    if (state.messageTimer > 0 && state.message) {
      ctx.fillStyle = 'rgba(10, 14, 24, 0.85)';
      ctx.fillRect(340, 152, 600, 34);
      centreText(ctx, state.message, 175, 16, PALETTE.sun, 700);
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(10, 14, 24, 0.6)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      centreText(ctx, 'PAUSED', 300, 56, PALETTE.text, 800);
      centreText(ctx, 'P TO RESUME', 350, 20, PALETTE.muted, 600);
    }
  }

  return { draw };
}
