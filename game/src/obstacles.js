// Everything the turkey must dodge or collect, and the wave spawner that
// deals them out. Obstacles move left with the world; pickups drift with it.
// Kinds: fence (jump), haybale (jump, or duck behind it to hide), mud (slows),
// pumpkin (jump), oven (kitchen, jump), knife-fall (kitchen, move away),
// knife-throw (farmer's, jump over it), corn / pie / golden feather (score).
import { FIELD, SPAWN } from './config.js';

export const KIND_FENCE = 'fence';
export const KIND_HAY = 'hay';
export const KIND_MUD = 'mud';
export const KIND_PUMPKIN = 'pumpkin';
export const KIND_OVEN = 'oven';
export const KIND_KNIFE_FALL = 'knife-fall';
export const KIND_KNIFE_THROW = 'knife-throw';
export const KIND_CORN = 'corn';
export const KIND_PIE = 'pie';
export const KIND_FEATHER = 'feather';

const GROUND = FIELD.groundY;

// Wave tables per zone: [kind, weight]. The kitchen is all ovens and knives.
const ZONE_WAVES = [
  [KIND_FENCE, KIND_FENCE, KIND_HAY, KIND_MUD, KIND_CORN, KIND_CORN, KIND_PUMPKIN],
  [KIND_FENCE, KIND_HAY, KIND_HAY, KIND_MUD, KIND_PUMPKIN, KIND_PUMPKIN, KIND_CORN, KIND_PIE],
  [KIND_OVEN, KIND_OVEN, KIND_KNIFE_FALL, KIND_KNIFE_FALL, KIND_PUMPKIN, KIND_CORN, KIND_PIE, KIND_FEATHER],
];

const SIZES = {
  [KIND_FENCE]: { width: 46, height: 62 },
  [KIND_HAY]: { width: 78, height: 56 },
  [KIND_MUD]: { width: 120, height: 14 },
  [KIND_PUMPKIN]: { width: 52, height: 44 },
  [KIND_OVEN]: { width: 96, height: 92 },
  [KIND_KNIFE_FALL]: { width: 26, height: 64 },
  [KIND_KNIFE_THROW]: { width: 54, height: 22 },
  [KIND_CORN]: { width: 34, height: 40 },
  [KIND_PIE]: { width: 40, height: 30 },
  [KIND_FEATHER]: { width: 30, height: 44 },
};

function makeEntity(kind, x, extra = {}) {
  const size = SIZES[kind];
  const y =
    kind === KIND_KNIFE_FALL
      ? -70
      : kind === KIND_KNIFE_THROW
        ? GROUND - 60 // chest height: jump over it or duck under it
        : kind === KIND_MUD
          ? GROUND - size.height
          : kind === KIND_CORN || kind === KIND_PIE || kind === KIND_FEATHER
            ? GROUND - 130 - (extra.lift ?? 0)
            : GROUND - size.height;
  return { kind, x, y, width: size.width, height: size.height, active: true, vy: 0, ...extra };
}

export function createObstacles(random) {
  const items = [];
  let spawnTimer = 1.2;

  function reset() {
    items.length = 0;
    spawnTimer = 1.2;
  }

  function spawnWave(zoneIndex) {
    const table = ZONE_WAVES[zoneIndex];
    const kind = random.pick(table);
    const x = FIELD.width + random.range(40, 180);
    if (kind === KIND_CORN || kind === KIND_PIE || kind === KIND_FEATHER) {
      // Pickups come in a little arc of three.
      for (let i = 0; i < 3; i += 1) {
        items.push(makeEntity(kind, x + i * 52, { lift: Math.sin((i / 2) * Math.PI) * 46 }));
      }
      return;
    }
    items.push(makeEntity(kind, x));
    // A second fence sometimes rides along, far enough behind the first
    // that the turkey can land and jump again.
    if ((kind === KIND_FENCE || kind === KIND_PUMPKIN) && random.next() < 0.35) {
      items.push(makeEntity(KIND_FENCE, x + random.range(420, 560)));
    }
  }

  // A knife the farmer throws from behind the turkey, arcing at chest height.
  function throwKnife(fromX) {
    items.push(makeEntity(KIND_KNIFE_THROW, fromX, { vx: 620 }));
  }

  // A knife drops from the kitchen ceiling above a random x.
  function dropKnife() {
    const x = random.range(200, FIELD.width - 100);
    const knife = makeEntity(KIND_KNIFE_FALL, x, { vy: 420 });
    items.push(knife);
    return knife;
  }

  function update(dt, speed, zoneIndex) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnWave(zoneIndex);
      spawnTimer = random.range(SPAWN.minGapSeconds, SPAWN.maxGapSeconds) * (300 / speed);
    }
    for (const item of items) {
      if (!item.active) continue;
      if (item.kind === KIND_KNIFE_THROW) {
        item.x += (item.vx ?? 620) * dt; // straight at chest height
      } else if (item.kind === KIND_KNIFE_FALL) {
        item.y += (item.vy ?? 420) * dt;
      } else {
        item.x -= speed * dt;
      }
      if (item.x < -160 || item.y > FIELD.height + 80) item.active = false;
    }
  }

  return { items, reset, spawnWave, throwKnife, dropKnife, update };
}

// Axis-aligned overlap, with a little forgiveness on both boxes.
export function overlaps(a, b, shrink = 8) {
  return (
    a.x + shrink < b.x + b.width - shrink &&
    a.x + a.width - shrink > b.x + shrink &&
    a.y + shrink < b.y + b.height - shrink &&
    a.y + a.height - shrink > b.y + shrink
  );
}
