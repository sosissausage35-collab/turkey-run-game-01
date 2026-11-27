// The screenshot scenes behind ?shot=start|play|kitchen|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps,
// steered by a simple autopilot, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { EVENT_OVER, EVENT_ESCAPED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { KIND_KNIFE_FALL, KIND_KNIFE_THROW, KIND_CORN, KIND_PIE, KIND_FEATHER } from './obstacles.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 20;
const KITCHEN_SECONDS = 7;
const END_LIMIT_SECONDS = 600;
const SAMPLE = 1 / 30;
const HORIZON = 0.7;

const PICKUPS = new Set([KIND_CORN, KIND_PIE, KIND_FEATHER]);

// Seconds until the turkey, running at its current speed, reaches an item.
function timeToReach(state, item) {
  const rel = item.x - (state.turkey.x + state.turkey.width);
  if (rel <= 0) return 0;
  return rel / state.speed;
}

// Will the turkey, jumping now, clear this ground obstacle?
function jumpClears(state, item) {
  const reach = timeToReach(state, item);
  // Air time of a full jump is about 0.72 s; the turkey must still be up
  // when its front passes the obstacle's far edge.
  const airTime = 0.72;
  const passTime = (item.x + item.width - state.turkey.x) / state.speed;
  return reach < airTime && passTime > 0.15;
}

// Steer the turkey: jump ground obstacles, sidestep falling knives, chase
// the nearest pickup when it is safe, and hide in hay when the farmer closes.
function autopilot(state, careless) {
  const turkey = state.turkey;
  let direction = 0;
  let duck = false;
  let jump = false;

  if (careless) {
    // A hurried player who never jumps and never ducks.
    return { direction: 0, duck: false, jump: false, dash: false };
  }

  // Falling knife above the turkey: step away from its landing x.
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE_FALL) continue;
    if (item.y > -40 && item.y < turkey.y + 40 && Math.abs(item.x - turkey.x) < 90) {
      direction = item.x + item.width / 2 > turkey.x + turkey.width / 2 ? -1 : 1;
    }
  }
  // A thrown knife comes from behind, at chest height: duck under it on the
  // ground, or flap over it when already in the air (ducking only works
  // while grounded, so an airborne turkey must go over, not under).
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_KNIFE_THROW) continue;
    const closing = turkey.x - (item.x + item.width);
    if (closing > -118 && closing < 260) {
      if (turkey.grounded) duck = true;
      else if (turkey.flapsLeft > 0) jump = true;
    }
  }
  // Nearest ground obstacle ahead: jump it, or hide behind hay.
  let nearest = null;
  for (const item of state.items) {
    if (!item.active || PICKUPS.has(item.kind)) continue;
    if (item.kind === KIND_KNIFE_FALL || item.kind === KIND_KNIFE_THROW) continue;
    if (item.kind === 'mud') continue;
    if (item.x + item.width < turkey.x) continue;
    if (nearest === null || item.x < nearest.x) nearest = item;
  }
  if (nearest !== null) {
    const reach = timeToReach(state, nearest);
    if (nearest.kind === 'hay' && state.farmer.gapMetres < 45 && reach < 0.35) {
      duck = true; // slip into the hay and let him search
    } else if (turkey.grounded) {
      // Edge-triggered: ask for the jump once, while still on the ground.
      // Asking every step would spend the flap at once and leave a stale
      // jump buffered for the landing.
      if (reach < 0.45 && jumpClears(state, nearest)) jump = true;
    } else if (turkey.flapsLeft > 0 && turkey.vy > 0 && reach < 0.35) {
      jump = true; // flap to stay up over the obstacle while coming down
    }
  }
  // Chase the nearest pickup on the ground line when nothing threatens:
  // never steer into an obstacle that is about to arrive.
  const obstacleNear = nearest !== null && timeToReach(state, nearest) < 1.2;
  if (!jump && !duck && !obstacleNear) {
    let pickup = null;
    for (const item of state.items) {
      if (!item.active || !PICKUPS.has(item.kind)) continue;
      if (pickup === null || item.x < pickup.x) pickup = item;
    }
    if (pickup !== null && pickup.x > turkey.x + turkey.width) direction = 1;
    else if (pickup !== null && pickup.x + pickup.width < turkey.x) direction = -1;
  }
  // Dash when the farmer is breathing down the turkey's neck.
  const dash = state.farmer.gapMetres < 18 && turkey.dashCooldown <= 0;
  return { direction, duck, jump, dash };
}

function runFor(world, seconds, careless) {
  let events = 0;
  for (let i = 0; i < seconds / STEP; i += 1) {
    const input = autopilot(world.state, careless);
    events = world.step(STEP, input, false);
    if (events & (EVENT_OVER | EVENT_ESCAPED)) break;
  }
  return events;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best distance to show. Unknown names stage the title screen.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, false);
    return { screen: SCREEN_PLAY, best: Math.floor(world.state.distance) };
  }
  if (name === 'kitchen') {
    world.jumpToDistance(790);
    runFor(world, KITCHEN_SECONDS, false);
    const over = world.state.over;
    return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: Math.floor(world.state.distance) };
  }
  if (name === 'end') {
    runFor(world, END_LIMIT_SECONDS, true);
    return { screen: SCREEN_OVER, best: Math.floor(world.state.distance) };
  }
  for (let i = 0; i < START_SECONDS / STEP; i += 1) {
    world.step(STEP, { direction: 0, duck: false, jump: false, dash: false }, true);
  }
  return { screen: SCREEN_TITLE, best: 0 };
}
