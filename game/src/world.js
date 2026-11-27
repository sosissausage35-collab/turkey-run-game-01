// The world: one run of Gobble Dash. Holds the turkey, the farmer, every
// obstacle and pickup, the score, the lives and the distance, and steps them
// all forward in fixed 1/60 s steps. Events out: HIT, PICKUP, GOLD, HIDE,
// SPOTTED, OVER (caught) and ESCAPED.
import { ESCAPE_DISTANCE, FIELD, LIVES, PX_PER_METRE, SCORE, STEP, ZONES, TURKEY } from './config.js';
import { createRandom } from './random.js';
import { createTurkey } from './turkey.js';
import { createFarmer, FARMER_SEARCH } from './farmer.js';
import {
  createObstacles,
  overlaps,
  KIND_CORN,
  KIND_PIE,
  KIND_FEATHER,
  KIND_MUD,
  KIND_HAY,
  KIND_KNIFE_THROW,
  KIND_KNIFE_FALL,
} from './obstacles.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_GOLD = 8;
export const EVENT_HIDE = 16;
export const EVENT_SPOTTED = 32;
export const EVENT_ESCAPED = 64;

export function zoneIndexFor(distance) {
  for (let i = 0; i < ZONES.length; i += 1) {
    if (distance >= ZONES[i].from && distance < ZONES[i].to) return i;
  }
  return ZONES.length - 1;
}

export function createWorld(random) {
  const turkeyApi = createTurkey();
  const farmerApi = createFarmer();
  const obstacles = createObstacles(random);
  const state = {
    turkey: turkeyApi.turkey,
    farmer: farmerApi.farmer,
    items: obstacles.items,
    distance: 0,
    score: 0,
    lives: LIVES,
    zone: 0,
    zoneName: ZONES[0].name,
    banner: null,
    bannerTime: 0,
    speed: 280,
    escaped: false,
    over: false,
    overReason: null,
    time: 0,
    mudSlow: 0,
    knifeTimer: 0,
    best: 0,
  };

  function reset() {
    turkeyApi.reset();
    farmerApi.reset();
    obstacles.reset();
    state.distance = 0;
    state.score = 0;
    state.bonusScore = 0;
    state.lives = LIVES;
    state.zone = 0;
    state.zoneName = ZONES[0].name;
    state.banner = ZONES[0].banner;
    state.bannerTime = 2.6;
    state.speed = 280;
    state.escaped = false;
    state.over = false;
    state.overReason = null;
    state.time = 0;
    state.mudSlow = 0;
    state.knifeTimer = 2.5;
    state.lastJump = null;
    state.lastDash = false;
  }

  // Screenshot staging only: start a run part-way through, in the kitchen.
  function jumpToDistance(distance) {
    reset();
    state.distance = distance;
    state.zone = zoneIndexFor(distance);
    state.zoneName = ZONES[state.zone].name;
    state.banner = ZONES[state.zone].banner;
    state.bannerTime = 2.2;
    state.speed = 280 + Math.min(280, distance * 0.35);
  }

  function speedFor(distance) {
    return 280 + Math.min(280, distance * 0.35);
  }

  // One fixed step. `input` is { direction, duck, jump, dash }.
  // `attract` runs the title-screen demo: the turkey jogs in place, no danger.
  function step(dt, input, attract) {
    if (state.over || state.escaped) return 0;
    let events = 0;
    state.time += dt;

    const turkey = state.turkey;
    if (input.jump) turkeyApi.requestJump();
    let dashed = false;
    if (input.dash && turkeyApi.requestDash()) {
      dashed = true;
      farmerApi.dashGain();
    }
    const moved = turkeyApi.update(dt, input.direction, input.duck, state.speed);
    state.lastJump = moved.jumped;
    state.lastDash = dashed;

    if (attract) {
      // Title demo: keep the turkey jogging, scroll the farm, nothing hurts.
      state.distance += (state.speed * dt) / PX_PER_METRE;
      obstacles.update(dt, state.speed, 0);
      return 0;
    }

    // The world scrolls; mud slows the scroll and lets the farmer close in.
    const inMud = state.items.some((it) => it.active && it.kind === KIND_MUD && overlaps(turkey, it, 2));
    const slow = inMud ? 0.55 : 1;
    if (inMud) state.farmer.gapMetres -= 5 * dt;
    state.mudSlow -= dt;
    const effectiveSpeed = state.speed * slow * (dashed ? 1.6 : 1);
    state.distance += (effectiveSpeed * dt) / PX_PER_METRE;
    state.score = Math.floor(state.distance) * SCORE.perMetre + state.bonusScore;
    state.speed = speedFor(state.distance);

    // Zone changes bring a banner and a harder table.
    const zone = zoneIndexFor(state.distance);
    if (zone !== state.zone) {
      state.zone = zone;
      state.zoneName = ZONES[zone].name;
      state.banner = ZONES[zone].banner;
      state.bannerTime = 2.6;
    }
    state.bannerTime = Math.max(0, state.bannerTime - dt);

    obstacles.update(dt, effectiveSpeed, state.zone);

    // The farmer: chase, search, or corner — and throw knives.
    const throwEvent = farmerApi.update(dt, state.zone, turkey.hidden, turkey.x, state.speed);
    if (throwEvent === 'throw') {
      obstacles.throwKnife(farmerApi.screenX(turkey.x) + 60);
      events |= EVENT_SPOTTED;
    }
    // Falling knives rain in the kitchen.
    state.knifeTimer -= dt;
    if (state.zone === 2 && state.knifeTimer <= 0) {
      obstacles.dropKnife();
      state.knifeTimer = random.range(1.2, 2.4);
    }

    // Hiding: ducking behind a hay bale while the farmer is close.
    const behindHay = state.items.some(
      (it) => it.active && it.kind === KIND_HAY && overlaps(turkey, it, -14),
    );
    const wasHidden = turkey.hidden;
    turkey.hidden = Boolean(input.duck && behindHay && turkey.grounded);
    if (turkey.hidden && !wasHidden) events |= EVENT_HIDE;

    // Collisions.
    if (turkey.invulnerable <= 0) {
      for (const item of state.items) {
        if (!item.active) continue;
        // Tucked behind a hay bale, the turkey is hidden, not hit.
        if (item.kind === KIND_HAY && turkey.hidden) continue;
        if (item.kind === KIND_CORN || item.kind === KIND_PIE || item.kind === KIND_FEATHER) {
          if (overlaps(turkey, item, 4)) {
            item.active = false;
            state.bonusScore += item.kind === KIND_CORN ? SCORE.corn : item.kind === KIND_PIE ? SCORE.pie : SCORE.goldenFeather;
            events |= item.kind === KIND_FEATHER ? EVENT_GOLD : EVENT_PICKUP;
          }
          continue;
        }
        if (item.kind === KIND_MUD) continue; // mud only slows
        if (item.kind === KIND_KNIFE_THROW || item.kind === KIND_KNIFE_FALL) {
          if (overlaps(turkey, item, 6)) {
            item.active = false;
            farmerApi.knifeGraze();
            state.lives -= 1;
            turkey.invulnerable = 1.4;
            events |= EVENT_HIT;
          }
          continue;
        }
        if (overlaps(turkey, item, 10)) {
          item.active = false;
          farmerApi.stumble();
          state.lives -= 1;
          turkey.invulnerable = 1.4;
          events |= EVENT_HIT;
        }
      }
    }

    if (state.lives <= 0) {
      state.over = true;
      state.overReason = 'caught';
      return events | EVENT_OVER;
    }
    if (farmerApi.caught()) {
      state.over = true;
      state.overReason = 'caught';
      return events | EVENT_OVER;
    }
    if (state.distance >= ESCAPE_DISTANCE) {
      state.escaped = true;
      return events | EVENT_ESCAPED;
    }
    return events;
  }

  // The step's sound cues, read by main.js after each step.
  function stepResult() {
    return { jumped: state.lastJump ?? null, dashed: state.lastDash ?? false };
  }

  reset();
  return { state, reset, jumpToDistance, step, stepResult, farmerApi, turkeyApi, obstacles };
}

// A world seeded for one run.
export function createSeededWorld(seed) {
  return createWorld(createRandom(seed));
}
