// The turkey itself: Giblet, a bird who refuses to be dinner. Runs, jumps
// (with a second flap in the air), ducks, hides, and dashes. All movement is
// in screen space; the world scrolls past underneath.
import { FIELD, TURKEY } from './config.js';

export function createTurkey() {
  const turkey = {
    x: TURKEY.startX,
    y: FIELD.groundY - TURKEY.height,
    vx: 0,
    vy: 0,
    width: TURKEY.width,
    height: TURKEY.height,
    grounded: true,
    flapsLeft: 1,
    coyote: 0,
    jumpBuffer: 0,
    ducking: false,
    hidden: false,
    dashTime: 0,
    dashCooldown: 0,
    invulnerable: 0,
    runCycle: 0,
    facing: 1,
  };

  function reset() {
    turkey.x = TURKEY.startX;
    turkey.y = FIELD.groundY - TURKEY.height;
    turkey.vx = 0;
    turkey.vy = 0;
    turkey.width = TURKEY.width;
    turkey.height = TURKEY.height;
    turkey.grounded = true;
    turkey.flapsLeft = 1;
    turkey.coyote = 0;
    turkey.jumpBuffer = 0;
    turkey.ducking = false;
    turkey.hidden = false;
    turkey.dashTime = 0;
    turkey.dashCooldown = 0;
    turkey.invulnerable = 0;
    turkey.runCycle = 0;
    turkey.facing = 1;
  }

  function requestJump() {
    turkey.jumpBuffer = TURKEY.jumpBufferSeconds;
  }

  function requestDash() {
    if (turkey.dashCooldown <= 0 && turkey.dashTime <= 0) {
      turkey.dashTime = TURKEY.dashSeconds;
      turkey.dashCooldown = TURKEY.dashCooldownSeconds;
      return true;
    }
    return false;
  }

  // Returns 'jump' or 'flap' when a jump actually leaves the ground/air.
  function update(dt, direction, ducking, speed) {
    turkey.ducking = ducking && turkey.grounded;
    turkey.height = turkey.ducking ? TURKEY.duckHeight : TURKEY.height;
    if (turkey.ducking) turkey.y = FIELD.groundY - turkey.height;

    turkey.x += direction * TURKEY.moveSpeed * dt;
    turkey.x = Math.min(TURKEY.maxX, Math.max(TURKEY.minX, turkey.x));
    if (direction !== 0) turkey.facing = direction;

    turkey.coyote -= dt;
    turkey.jumpBuffer -= dt;
    turkey.dashCooldown -= dt;
    turkey.invulnerable -= dt;

    let jumped = null;
    if (turkey.jumpBuffer > 0) {
      if (turkey.grounded || turkey.coyote > 0) {
        turkey.vy = TURKEY.jumpVelocity;
        turkey.grounded = false;
        turkey.coyote = 0;
        turkey.jumpBuffer = 0;
        jumped = 'jump';
      } else if (turkey.flapsLeft > 0) {
        turkey.vy = TURKEY.doubleJumpVelocity;
        turkey.flapsLeft -= 1;
        turkey.jumpBuffer = 0;
        jumped = 'flap';
      }
    }

    const dashing = turkey.dashTime > 0;
    if (dashing) turkey.dashTime -= dt;

    turkey.vy += TURKEY.gravity * dt;
    turkey.y += turkey.vy * dt;
    if (turkey.y >= FIELD.groundY - turkey.height) {
      turkey.y = FIELD.groundY - turkey.height;
      turkey.vy = 0;
      if (!turkey.grounded) {
        turkey.grounded = true;
        turkey.coyote = TURKEY.coyoteSeconds;
        turkey.flapsLeft = 1;
      }
    } else if (turkey.grounded && turkey.vy !== 0) {
      turkey.grounded = false;
    }
    if (turkey.grounded) turkey.coyote = TURKEY.coyoteSeconds;

    // The run cycle drives the leg animation; dashing spins it faster.
    turkey.runCycle += dt * (dashing ? 26 : 14) * (speed / 280);
    return { jumped, dashing };
  }

  return { turkey, reset, requestJump, requestDash, update };
}
