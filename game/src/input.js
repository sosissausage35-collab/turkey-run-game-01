// Keyboard and mouse input. Keys move, jump, duck and dash; a mouse click
// jumps (or starts the game), and holding the left or right third of the
// canvas walks that way. Actions are edge-triggered and consumed once.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_RESTART = 4;
export const ACTION_JUMP = 8;
export const ACTION_DASH = 16;

const KEY_ACTIONS = {
  Space: ACTION_JUMP,
  ArrowUp: ACTION_JUMP,
  KeyW: ACTION_JUMP,
  Enter: ACTION_CONFIRM,
  KeyP: ACTION_PAUSE,
  Escape: ACTION_PAUSE,
  KeyR: ACTION_RESTART,
  ShiftLeft: ACTION_DASH,
  ShiftRight: ACTION_DASH,
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseLeft = false;
  let mouseRight = false;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action !== undefined) {
      pressed.add(action);
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onPointerDown(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    if (x < 0.33) mouseLeft = true;
    else if (x > 0.67) mouseRight = true;
    else pressed.add(ACTION_JUMP);
  }

  function onPointerUp(event) {
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    if (x < 0.33) mouseLeft = false;
    else if (x > 0.67) mouseRight = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);

  return {
    // -1, 0 or 1: which way the turkey walks this frame.
    direction() {
      let dir = 0;
      if (held.has('ArrowLeft') || held.has('KeyA') || mouseLeft) dir -= 1;
      if (held.has('ArrowRight') || held.has('KeyD') || mouseRight) dir += 1;
      return dir;
    },
    ducking() {
      return held.has('ArrowDown') || held.has('KeyS');
    },
    // Edge-triggered actions since the last call; each is reported once.
    takeActions() {
      let actions = 0;
      for (const action of pressed) actions |= action;
      pressed.clear();
      return actions;
    },
  };
}
