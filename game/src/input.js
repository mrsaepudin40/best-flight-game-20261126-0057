// Keyboard + mouse input. Arrows/WASD pitch and bank, Shift/Ctrl throttle,
// Space airbrake, G gear, P pause, Enter/Space confirm, M cycles mission
// on the title screen, 1/2/3 picks a mission directly.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_GEAR = 4;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let mouseSteer = 0;
  let mousePitch = 0;

  function keyName(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    const key = keyName(event);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === 'Enter' || key === ' ') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'P' || key === 'Escape') actions |= ACTION_PAUSE;
    if (key === 'g' || key === 'G') actions |= ACTION_GEAR;
  });
  window.addEventListener('keyup', (event) => keys.delete(keyName(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    actions |= ACTION_CONFIRM;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    mouseSteer = (x - 0.5) * 2;
    mousePitch = (0.5 - y) * 2;
  });
  canvas.addEventListener('pointerup', () => {
    mouseSteer = 0;
    mousePitch = 0;
  });

  function pitchInput() {
    let value = 0;
    if (keys.has('ArrowUp') || keys.has('w')) value += 1;
    if (keys.has('ArrowDown') || keys.has('s')) value -= 1;
    return Math.max(-1, Math.min(1, value + mousePitch * 0.6));
  }

  function bankInput() {
    let value = 0;
    if (keys.has('ArrowLeft') || keys.has('a')) value -= 1;
    if (keys.has('ArrowRight') || keys.has('d')) value += 1;
    return Math.max(-1, Math.min(1, value + mouseSteer * 0.6));
  }

  return {
    controls(dt) {
      let throttleDelta = 0;
      if (keys.has('Shift')) throttleDelta += dt * 0.55;
      if (keys.has('Control')) throttleDelta -= dt * 0.55;
      return {
        pitchInput: pitchInput(),
        bankInput: bankInput(),
        throttleDelta,
        brake: keys.has(' '),
      };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    missionKey() {
      if (keys.has('1')) return 0;
      if (keys.has('2')) return 1;
      if (keys.has('3')) return 2;
      if (keys.has('m') || keys.has('M')) return -1;
      return null;
    },
    consumeMissionKey() {
      keys.delete('m');
      keys.delete('M');
    },
  };
}
