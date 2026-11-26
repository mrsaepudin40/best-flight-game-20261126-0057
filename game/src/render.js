// The renderer: golden-hour sky, sea, the volcanic island chain, the
// runway, the glowing rings, the plane and the cockpit frame. One canvas,
// one style: warm low sun, teal sea, green terraces, red-trimmed plane.
// The chase view keeps the plane low-centre and the world moving past it.
import { PALETTE, VIEW } from './config.js';
import { drawAircraft, drawWreck } from './aircraft.js';
import { drawHud } from './hud.js';
import { groundHeightAt, STRIPS } from './terrain.js';
import { nextRing } from './rings.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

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

function islandRidge(ctx, baseY, height, colour, peakX, peakSharp) {
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  ctx.lineTo(peakX - 260, baseY - height * 0.35);
  ctx.lineTo(peakX - 60, baseY - height * peakSharp);
  ctx.lineTo(peakX, baseY - height);
  ctx.lineTo(peakX + 70, baseY - height * peakSharp);
  ctx.lineTo(peakX + 300, baseY - height * 0.3);
  ctx.lineTo(VIEW.width, baseY);
  ctx.closePath();
  ctx.fill();
}

function drawVolcanoSmoke(ctx, peakX, peakY, time) {
  for (let i = 0; i < 3; i += 1) {
    const rise = ((time * 12 + i * 40) % 120) / 120;
    ctx.globalAlpha = 0.5 - rise * 0.4;
    ctx.fillStyle = '#e8e0d0';
    ctx.beginPath();
    ctx.arc(peakX + 18 + rise * 26, peakY - 14 - rise * 70, 12 + rise * 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawWorld(ctx, state, time, showRing) {
  const flight = state.flight;
  const altFactor = Math.max(0, Math.min(1, flight.altitude / 3500));
  const horizonY = VIEW.horizonY - altFactor * 36 + flight.pitch * 1.2;
  skyGradient(ctx);
  drawSun(ctx, time);
  drawClouds(ctx, state, time);

  // Far volcano ridge, then nearer green islands, then the sea band.
  const farY = horizonY + 62;
  islandRidge(ctx, farY, 150, PALETTE.islandFar, 330, 0.82);
  ctx.fillStyle = PALETTE.volcanoSnow;
  ctx.beginPath();
  ctx.moveTo(306, farY - 150);
  ctx.lineTo(330, farY - 150 + 0);
  ctx.lineTo(318, farY - 118);
  ctx.lineTo(342, farY - 118);
  ctx.closePath();
  ctx.fill();
  drawVolcanoSmoke(ctx, 330, farY - 150, time);
  islandRidge(ctx, farY + 46, 92, PALETTE.islandNear, 900, 0.6);

  // Sea with sun glitter.
  const sea = ctx.createLinearGradient(0, farY + 40, 0, VIEW.height - 118);
  sea.addColorStop(0, PALETTE.sea);
  sea.addColorStop(1, PALETTE.seaDeep);
  ctx.fillStyle = sea;
  ctx.fillRect(0, farY + 40, VIEW.width, VIEW.height - 118 - farY - 40);
  ctx.fillStyle = 'rgba(255, 217, 138, 0.35)';
  for (let i = 0; i < 14; i += 1) {
    const x = 880 + ((i * 67 + time * 8) % 320);
    const y = farY + 60 + i * 14;
    ctx.fillRect(x, y, 34 - i, 2);
  }

  // Near coastline: rice terraces on the left, a fishing village, a strip.
  const coastY = VIEW.height - 118;
  ctx.fillStyle = PALETTE.islandNear;
  ctx.beginPath();
  ctx.moveTo(0, coastY - 74);
  ctx.quadraticCurveTo(220, coastY - 120, 460, coastY - 70);
  ctx.quadraticCurveTo(700, coastY - 30, 900, coastY - 66);
  ctx.quadraticCurveTo(1120, coastY - 96, VIEW.width, coastY - 52);
  ctx.lineTo(VIEW.width, coastY);
  ctx.lineTo(0, coastY);
  ctx.closePath();
  ctx.fill();
  // Terrace stripes.
  ctx.strokeStyle = 'rgba(127, 176, 105, 0.9)';
  ctx.lineWidth = 5;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(20, coastY - 66 + i * 12);
    ctx.quadraticCurveTo(220, coastY - 104 + i * 12, 440, coastY - 62 + i * 12);
    ctx.stroke();
  }
  // Village lights.
  ctx.fillStyle = PALETTE.village;
  for (let i = 0; i < 9; i += 1) {
    const x = 960 + i * 30;
    const y = coastY - 58 - ((i * 37) % 22);
    ctx.fillRect(x, y, 7, 7);
  }

  // Every airstrip ahead, drawn as a lit runway.
  for (let i = 0; i < STRIPS.length; i += 1) drawStrip(ctx, state, i, coastY, time);
  if (showRing !== false) drawNextRing(ctx, state, horizonY);
}

function drawStrip(ctx, state, index, coastY, time) {
  const strip = STRIPS[index];
  if (!strip) return;
  const ahead = strip.nm - state.flight.distanceNm;
  if (ahead < -1 || ahead > 26) return;
  const scale = Math.max(0.25, 1 - ahead / 30);
  const x = VIEW.width / 2 + ahead * 26 - 130 * scale;
  const y = coastY - 44 * scale - 8;
  const w = 260 * scale;
  const h = 14 * scale + 4;
  ctx.fillStyle = PALETTE.runway;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#e8e8e8';
  for (let i = 0; i < 5; i += 1) ctx.fillRect(x + (w / 6) * (i + 0.5), y + h / 2 - 1, 10 * scale, 2);
  const blink = Math.sin(time * 5) > -0.4;
  ctx.fillStyle = blink ? PALETTE.runwayLight : '#7a6a2f';
  for (let i = 0; i <= 6; i += 1) {
    ctx.beginPath();
    ctx.arc(x + (w / 6) * i, y - 4, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + (w / 6) * i, y + h + 4, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(strip.name, x + w / 2, y - 12);
}

function drawNextRing(ctx, state, horizonY) {
  const ring = nextRing(state.rings);
  if (!ring) return;
  const ahead = ring.nm - state.flight.distanceNm;
  if (ahead < -0.5 || ahead > 14) return;
  const depth = Math.max(0.2, 1 - ahead / 15);
  const x = VIEW.width / 2 + (ring.lateralNm - state.flight.lateralNm) * 90 * depth + 60 * depth;
  const altDiff = ring.altitudeFt - state.flight.altitude;
  const y = 320 - altDiff * 0.04 * depth - ahead * 3;
  const radius = 40 + depth * 70;
  const pulse = 1 + Math.sin(Date.now() / 280 + ring.pulse) * 0.06;
  ctx.save();
  ctx.globalAlpha = 0.45 + depth * 0.5;
  ctx.strokeStyle = PALETTE.ring;
  ctx.lineWidth = 7 * depth + 2;
  ctx.beginPath();
  ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.ringCore;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RING', x, y - radius - 10);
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
    // The title screen hides the target ring: it would sit behind the title.
    drawWorld(ctx, state, time, screen !== SCREEN_TITLE);

    const flight = state.flight;
    if (screen === SCREEN_TITLE) {
      // Plane parked on the home strip, dawn light, title below the HUD.
      ctx.fillStyle = 'rgba(10, 14, 24, 0.45)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawAircraft(ctx, { ...flight, bank: 0, throttle: 0 }, 640, 560, 1.05, time);
      centreText(ctx, 'MERAPI RUN', 196, 84, PALETTE.text, 800);
      centreText(ctx, 'A FLIGHT GAME OVER THE VOLCANIC ISLANDS OF INDONESIA', 232, 20, PALETTE.sun, 700);
      ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
      ctx.fillRect(390, 258, 500, 150);
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.strokeRect(390.5, 258.5, 499, 149);
      centreText(ctx, `${state.mission.name} — ${state.mission.blurb.toUpperCase()}`, 296, 17, PALETTE.ring, 700);
      centreText(ctx, 'TAKE OFF · FLY THE RINGS · LAND TO BANK THE SORTIE', 328, 15, PALETTE.text, 600);
      centreText(ctx, 'ARROWS / WASD FLY · SHIFT THROTTLE · SPACE BRAKE · G GEAR', 358, 14, PALETTE.muted, 600);
      centreText(ctx, '1 RING RUN   2 ISLAND HOP   3 STORM DASH      M CYCLE MISSION', 386, 14, PALETTE.muted, 600);
      if (Math.sin(time * 3) > -0.2) centreText(ctx, 'PRESS ENTER OR CLICK TO FLY', 452, 22, PALETTE.sun, 700);
      if (best > 0) centreText(ctx, `BEST SCORE ${best}`, 484, 15, PALETTE.muted, 600);
      drawHud(ctx, state, state.mission, state.mission.timeLimit);
      return;
    }

    if (screen === SCREEN_OVER) {
      if (state.crashed) {
        drawWreck(ctx, 640, 560, 1.1, time);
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

    // Play and paused: the chase view.
    const planeY = 470 - flight.pitch * 2;
    drawAircraft(ctx, flight, 640, planeY, 1, time);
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
