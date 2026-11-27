// Farmer Bram, the hunter. He never stops coming, but he can be fooled.
//   CHASE  — runs after the turkey, gap shrinking on every stumble.
//   SEARCH — the turkey slipped into the hay; he stops, looks around, loses ground.
//   CORNER — in the kitchen he throws carving knives from behind.
// The farmer is drawn only when close enough to see; his distance is the
// game's real health bar.
import { FARMER, FIELD } from './config.js';

export const FARMER_CHASE = 'chase';
export const FARMER_SEARCH = 'search';
export const FARMER_CORNER = 'corner';

export function createFarmer() {
  const farmer = {
    gapMetres: FARMER.startGapMetres,
    state: FARMER_CHASE,
    stateTime: 0,
    throwTimer: FARMER.throwEverySeconds,
    runCycle: 0,
    spottedFlash: 0,
  };

  function reset() {
    farmer.gapMetres = FARMER.startGapMetres;
    farmer.state = FARMER_CHASE;
    farmer.stateTime = 0;
    farmer.throwTimer = FARMER.throwEverySeconds;
    farmer.runCycle = 0;
    farmer.spottedFlash = 0;
  }

  // Screen x of the farmer, from the turkey's screen x and the gap.
  function screenX(turkeyX) {
    return turkeyX - farmer.gapMetres * 4 - 70;
  }

  function onScreen(turkeyX) {
    return screenX(turkeyX) > -120;
  }

  // Returns 'throw' when the farmer hurls a knife this step.
  function update(dt, zoneIndex, turkeyHidden, turkeyX, speed) {
    farmer.stateTime += dt;
    farmer.runCycle += dt * 13;
    farmer.spottedFlash = Math.max(0, farmer.spottedFlash - dt);

    if (turkeyHidden && farmer.state !== FARMER_SEARCH) {
      farmer.state = FARMER_SEARCH;
      farmer.stateTime = 0;
      farmer.spottedFlash = 0.4;
    }
    if (farmer.state === FARMER_SEARCH) {
      // Searching costs him ground; give up after a while and chase again.
      farmer.gapMetres += (FARMER.hideGainMetres / FARMER.searchSeconds) * dt;
      if (farmer.stateTime >= FARMER.searchSeconds) {
        farmer.state = FARMER_CHASE;
        farmer.stateTime = 0;
      }
      return null;
    }

    const inKitchen = zoneIndex === 2;
    if (inKitchen && farmer.state !== FARMER_CORNER) {
      farmer.state = FARMER_CORNER;
      farmer.stateTime = 0;
    } else if (!inKitchen && farmer.state === FARMER_CORNER) {
      farmer.state = FARMER_CHASE;
      farmer.stateTime = 0;
    }

    // Clean running lets the turkey slowly pull away again.
    if (farmer.gapMetres < FARMER.recoverToMetres) {
      farmer.gapMetres += FARMER.recoverMetresPerSecond * dt;
    }
    if (inKitchen) {
      farmer.gapMetres -= FARMER.kitchenPressureMetresPerSecond * dt;
    }

    farmer.throwTimer -= dt;
    const throwInterval = inKitchen ? FARMER.throwEverySeconds * 0.6 : FARMER.throwEverySeconds;
    if (farmer.throwTimer <= 0 && zoneIndex >= 1) {
      farmer.throwTimer = throwInterval;
      return 'throw';
    }
    return null;
  }

  function stumble() {
    farmer.gapMetres -= FARMER.stumbleCostMetres;
    farmer.spottedFlash = 0.5;
  }

  function knifeGraze() {
    farmer.gapMetres -= FARMER.knifeHitCostMetres;
    farmer.spottedFlash = 0.5;
  }

  function dashGain() {
    farmer.gapMetres += FARMER.dashGainMetres;
  }

  function caught() {
    return farmer.gapMetres <= FARMER.catchGapMetres;
  }

  return { farmer, reset, screenX, onScreen, update, stumble, knifeGraze, dashGain, caught };
}
