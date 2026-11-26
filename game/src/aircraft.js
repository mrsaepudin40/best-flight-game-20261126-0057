// The bush plane, drawn in a 3/4 REAR chase view: the camera sits behind
// and slightly above the tail, so the nose points away up-screen and the
// tail is near and wide. That foreshortening is what makes it read as an
// airplane at one glance — a side-on hull reads as a boat, this cannot.
// Wings span wide left-right, the fin stands up at the near tail, the
// propeller is a small blur disc at the far nose. It banks with the
// flight model, so a turn is visible before the HUD says so.
import { PALETTE } from './config.js';

export function drawAircraft(ctx, flight, centreX, centreY, scale, time) {
  const bankRad = (flight.bank * Math.PI) / 180;
  const propSpin = flight.throttle > 0.05 && !flight.onGround ? 0.35 + flight.throttle : 0;
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(bankRad * 0.8);
  ctx.scale(scale, scale);

  // Soft shadow on the ground far below, only when airborne and low.
  if (!flight.onGround && flight.altitude < 900) {
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, 0.22 - flight.altitude / 4500);
    ctx.fillStyle = '#0a2030';
    ctx.beginPath();
    ctx.ellipse(0, 190 + (900 - flight.altitude) * 0.08, 150, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Main wings: wide, slightly swept back toward the viewer, red with
  // cream tips. The far (leading) edge is up-screen, the near edge low.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-26, -34);
  ctx.lineTo(-228, 6);
  ctx.lineTo(-228, 30);
  ctx.lineTo(-26, 34);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(26, -34);
  ctx.lineTo(228, 6);
  ctx.lineTo(228, 30);
  ctx.lineTo(26, 34);
  ctx.closePath();
  ctx.fill();
  // Cream wingtips and a sunlit strip along the leading edge.
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-228, 6);
  ctx.lineTo(-196, 2);
  ctx.lineTo(-196, 26);
  ctx.lineTo(-228, 30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(228, 6);
  ctx.lineTo(196, 2);
  ctx.lineTo(196, 26);
  ctx.lineTo(228, 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(-196, -30, 392, 5);
  // Wing underside shade.
  ctx.fillStyle = 'rgba(20, 20, 30, 0.18)';
  ctx.beginPath();
  ctx.moveTo(-228, 30);
  ctx.lineTo(-26, 34);
  ctx.lineTo(-26, 40);
  ctx.lineTo(-228, 36);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(228, 30);
  ctx.lineTo(26, 34);
  ctx.lineTo(26, 40);
  ctx.lineTo(228, 36);
  ctx.closePath();
  ctx.fill();

  // Fuselage: foreshortened — wide at the near tail, narrow at the far
  // nose. Cream top, red cheatline down each flank, dark belly.
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-14, -148);
  ctx.quadraticCurveTo(-34, -60, -44, 20);
  ctx.quadraticCurveTo(-48, 62, -40, 92);
  ctx.lineTo(40, 92);
  ctx.quadraticCurveTo(48, 62, 44, 20);
  ctx.quadraticCurveTo(34, -60, 14, -148);
  ctx.quadraticCurveTo(0, -158, -14, -148);
  ctx.closePath();
  ctx.fill();
  // Belly shade.
  ctx.fillStyle = 'rgba(31, 47, 69, 0.35)';
  ctx.beginPath();
  ctx.moveTo(-40, 92);
  ctx.lineTo(40, 92);
  ctx.quadraticCurveTo(44, 66, 42, 44);
  ctx.quadraticCurveTo(0, 62, -42, 44);
  ctx.closePath();
  ctx.fill();
  // Red cheatlines along both flanks.
  ctx.fillStyle = PALETTE.planeTrim;
  ctx.beginPath();
  ctx.moveTo(-42, 18);
  ctx.quadraticCurveTo(-34, -60, -15, -142);
  ctx.lineTo(-10, -138);
  ctx.quadraticCurveTo(-28, -56, -36, 20);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(42, 18);
  ctx.quadraticCurveTo(34, -60, 15, -142);
  ctx.lineTo(10, -138);
  ctx.quadraticCurveTo(28, -56, 36, 20);
  ctx.closePath();
  ctx.fill();

  // Cockpit windshield and side windows, near the far nose.
  ctx.fillStyle = '#16283d';
  ctx.beginPath();
  ctx.moveTo(-20, -118);
  ctx.lineTo(20, -118);
  ctx.lineTo(26, -92);
  ctx.lineTo(-26, -92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(-18, -114, 36, 4);
  ctx.fillStyle = '#16283d';
  ctx.beginPath();
  ctx.moveTo(-30, -88);
  ctx.lineTo(-14, -88);
  ctx.lineTo(-18, -66);
  ctx.lineTo(-32, -66);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(30, -88);
  ctx.lineTo(14, -88);
  ctx.lineTo(18, -66);
  ctx.lineTo(32, -66);
  ctx.closePath();
  ctx.fill();

  // Propeller blur disc at the far nose, with a spinner.
  if (propSpin > 0) {
    ctx.save();
    ctx.globalAlpha = 0.3 + propSpin * 0.3;
    ctx.fillStyle = '#dfe6ee';
    ctx.beginPath();
    ctx.ellipse(0, -152, 8, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#8a2f24';
  ctx.beginPath();
  ctx.arc(0, -150, 8, 0, Math.PI * 2);
  ctx.fill();

  // Tailplane: small stabilizers at the near tail.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-14, 62);
  ctx.lineTo(-104, 84);
  ctx.lineTo(-100, 98);
  ctx.lineTo(-10, 84);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(14, 62);
  ctx.lineTo(104, 84);
  ctx.lineTo(100, 98);
  ctx.lineTo(10, 84);
  ctx.closePath();
  ctx.fill();

  // Vertical fin: the tall blade at the near tail, red with a cream tip
  // and the registration flash. Seen from behind it stands straight up.
  ctx.fillStyle = PALETTE.planeWing;
  ctx.beginPath();
  ctx.moveTo(-16, 92);
  ctx.lineTo(-10, 6);
  ctx.lineTo(4, -6);
  ctx.lineTo(16, 92);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.planeBody;
  ctx.beginPath();
  ctx.moveTo(-10, 6);
  ctx.lineTo(4, -6);
  ctx.lineTo(7, 12);
  ctx.lineTo(-8, 22);
  ctx.closePath();
  ctx.fill();

  // Landing gear: two wheels on struts, only when the gear is down.
  if (flight.gearDown) {
    ctx.strokeStyle = '#2b3a4a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-30, 52);
    ctx.lineTo(-38, 104);
    ctx.moveTo(30, 52);
    ctx.lineTo(38, 104);
    ctx.stroke();
    ctx.fillStyle = '#14181f';
    ctx.beginPath();
    ctx.arc(-38, 108, 11, 0, Math.PI * 2);
    ctx.arc(38, 108, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6a7280';
    ctx.beginPath();
    ctx.arc(-38, 108, 4, 0, Math.PI * 2);
    ctx.arc(38, 108, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Navigation lights: red port, green starboard, blinking white tail.
  const blink = Math.sin(time * 6) > 0;
  ctx.fillStyle = '#ff4d4d';
  ctx.beginPath();
  ctx.arc(-228, 18, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4dff88';
  ctx.beginPath();
  ctx.arc(228, 18, 5, 0, Math.PI * 2);
  ctx.fill();
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 94, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// A wreck seen from the same rear angle: tilted fuselage, one bent wing,
// smoke puffs rising from the tail, for the crash screen.
export function drawWreck(ctx, centreX, centreY, scale, time) {
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(-0.22);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#5a5f6a';
  ctx.beginPath();
  ctx.moveTo(-16, -110);
  ctx.quadraticCurveTo(-34, -30, -40, 60);
  ctx.lineTo(36, 60);
  ctx.quadraticCurveTo(32, -30, 14, -110);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a4f5a';
  ctx.beginPath();
  ctx.moveTo(-24, -20);
  ctx.lineTo(-190, 30);
  ctx.lineTo(-170, 52);
  ctx.lineTo(-20, 22);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(24, -20);
  ctx.lineTo(150, -52);
  ctx.lineTo(160, -30);
  ctx.lineTo(28, 14);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const puff = (time * 0.7 + i * 0.9) % 2.4;
    ctx.globalAlpha = Math.max(0, 0.55 - puff * 0.2);
    ctx.fillStyle = '#8b8f98';
    ctx.beginPath();
    ctx.arc(-20 + i * 22 - puff * 12, -90 - puff * 26, 10 + puff * 9, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
