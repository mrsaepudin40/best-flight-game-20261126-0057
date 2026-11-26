// The bush plane, drawn in the chase view: high wing, red trim, floats
// under the fuselage, a spinning propeller blur and navigation lights.
// It banks with the flight model, so a turn is visible before the HUD says so.
import { PALETTE } from './config.js';

export function drawAircraft(ctx, flight, centreX, centreY, scale, time) {
  const bankRad = (flight.bank * Math.PI) / 180;
  const propSpin = flight.throttle > 0.05 && !flight.onGround ? 0.35 + flight.throttle : 0;
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(bankRad * 0.8);
  ctx.scale(scale, scale);

  // Propeller blur disc, ahead of the nose.
  if (propSpin > 0) {
    ctx.save();
    ctx.globalAlpha = 0.28 + propSpin * 0.3;
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.ellipse(118, 0, 8, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tailplane and fin.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-108, -4);
  ctx.lineTo(-138, -26);
  ctx.lineTo(-128, -2);
  ctx.lineTo(-138, 20);
  ctx.lineTo(-106, 6);
  ctx.closePath();
  ctx.fill();

  // Fuselage: a long tapered body, cream with a red cheatline.
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-118, -16);
  ctx.quadraticCurveTo(-40, -26, 62, -18);
  ctx.quadraticCurveTo(112, -12, 122, 0);
  ctx.quadraticCurveTo(112, 12, 62, 18);
  ctx.quadraticCurveTo(-40, 26, -118, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.planeWing;
  ctx.fillRect(-96, -4, 196, 7);
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.fillRect(-96, 3, 196, 2);

  // Cabin windows.
  ctx.fillStyle = '#1b2f45';
  ctx.beginPath();
  ctx.moveTo(18, -18);
  ctx.lineTo(58, -18);
  ctx.lineTo(52, -6);
  ctx.lineTo(22, -6);
  ctx.closePath();
  ctx.fill();

  // High wing across the top, wide enough to read as a wing, with struts.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-64, -24);
  ctx.lineTo(84, -24);
  ctx.lineTo(72, -56);
  ctx.lineTo(-52, -56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(-52, -52, 124, 5);
  ctx.strokeStyle = '#8a2f24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-30, -24);
  ctx.lineTo(-26, -2);
  ctx.moveTo(48, -24);
  ctx.lineTo(52, -2);
  ctx.stroke();

  // Floats for water landings.
  ctx.fillStyle = '#2b3a4a';
  ctx.beginPath();
  ctx.moveTo(-72, 30);
  ctx.lineTo(88, 30);
  ctx.lineTo(96, 38);
  ctx.lineTo(-64, 38);
  ctx.closePath();
  ctx.fill();

  // Navigation lights: red port, green starboard, blinking white tail.
  const blink = Math.sin(time * 6) > 0;
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(-52, -52, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4dff88';
  ctx.beginPath();
  ctx.arc(72, -52, 4, 0, Math.PI * 2);
  ctx.fill();
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-136, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// A small wreck: smoke puffs and a tilted fuselage, for the crash screen.
export function drawWreck(ctx, centreX, centreY, scale, time) {
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(-0.28);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5a5f6a';
  ctx.beginPath();
  ctx.moveTo(-90, -10);
  ctx.lineTo(70, -14);
  ctx.lineTo(90, 0);
  ctx.lineTo(60, 12);
  ctx.lineTo(-80, 14);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const puff = (time * 0.7 + i * 0.9) % 2.4;
    ctx.globalAlpha = Math.max(0, 0.55 - puff * 0.2);
    ctx.fillStyle = '#8b8f98';
    ctx.beginPath();
    ctx.arc(-40 + i * 26 - puff * 12, -26 - puff * 22, 10 + puff * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
