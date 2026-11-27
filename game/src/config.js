// Gobble Dash — tuning and world constants. One place for every number the
// other modules share, so the game can be balanced without hunting through code.
export const STEP = 1 / 60;
export const BEST_KEY = 'gobble-dash-best-distance';

// Logical canvas size. The renderer scales it to the window.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

// How many pixels of scrolling make one metre of escape.
export const PX_PER_METRE = 12;

// The finish line: reach the woods and the turkey is free.
export const ESCAPE_DISTANCE = 1200;

// The turkey's body box (standing) and its ducked box.
export const TURKEY = {
  width: 64,
  height: 58,
  duckHeight: 34,
  startX: 240,
  minX: 110,
  maxX: 430,
  moveSpeed: 320,
  jumpVelocity: -760,
  doubleJumpVelocity: -640,
  gravity: 2100,
  coyoteSeconds: 0.1,
  jumpBufferSeconds: 0.12,
  dashSeconds: 0.35,
  dashCooldownSeconds: 2.2,
  dashBoost: 340,
};

// The farmer starts this many metres behind the turkey.
export const FARMER = {
  startGapMetres: 90,
  catchGapMetres: 0,
  stumbleCostMetres: 18,
  knifeHitCostMetres: 12,
  hideGainMetres: 26,
  dashGainMetres: 7,
  // While the turkey runs clean, the gap drifts back toward this value.
  recoverToMetres: 55,
  recoverMetresPerSecond: 1.2,
  // In the kitchen the farmer hunts harder and the gap shrinks on its own.
  kitchenPressureMetresPerSecond: 0.9,
  throwEverySeconds: 3.2,
  searchSeconds: 2.0,
};

// Zones the run passes through as the distance grows.
export const ZONES = [
  {
    name: 'The Farmyard',
    from: 0,
    to: 350,
    skyTop: '#f8c97a',
    skyBottom: '#f49a4b',
    ground: '#8a5a33',
    grass: '#7a9b3f',
    banner: 'THE FARMYARD — run, Giblet, run!',
  },
  {
    name: 'The Barn',
    from: 350,
    to: 750,
    skyTop: '#f2a95e',
    skyBottom: '#d97b3f',
    ground: '#7d4f2c',
    grass: '#8a7a35',
    banner: 'THE BARN — the farmer is gaining!',
  },
  {
    name: 'The Kitchen',
    from: 750,
    to: ESCAPE_DISTANCE,
    skyTop: '#f3ddba',
    skyBottom: '#e8b478',
    ground: '#a9713f',
    grass: '#c98d4e',
    banner: 'THE KITCHEN — dodge the oven and the knives!',
  },
];

// Spawn pacing: seconds between obstacle waves, shrinking as speed rises.
// The time gap is scaled so the *pixel* gap stays fair: a jump covers about
// 200 px (400 px at top speed) and the turkey needs room to land and jump
// again, so waves are never closer than ~430 px front to front even after
// the spawn position's own random spread.
export const SPAWN = { minGapSeconds: 1.9, maxGapSeconds: 2.6, minPxGap: 430 };

// Points: a metre of running and each pickup.
export const SCORE = { perMetre: 10, corn: 50, pie: 100, goldenFeather: 200 };
export const LIVES = 3;
