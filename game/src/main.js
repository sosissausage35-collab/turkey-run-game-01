// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the spawn pattern. ?shot=start|play|kitchen|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, LIVES, STEP } from './config.js';
import { createRandom } from './random.js';
import { createSeededWorld, EVENT_HIT, EVENT_OVER, EVENT_PICKUP, EVENT_GOLD, EVENT_HIDE, EVENT_SPOTTED, EVENT_ESCAPED } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_RESTART, ACTION_JUMP, ACTION_DASH, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createSoundBank } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createSeededWorld(seed);
const renderer = createRenderer(canvas);
const sounds = createSoundBank();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else {
      window.__shotReady = true;
      window.__debugState = () => ({
        screen: scene.screen,
        score: world.state.score,
        distance: Math.floor(world.state.distance),
        lives: world.state.lives,
        zone: world.state.zoneName,
        over: world.state.over,
        escaped: world.state.escaped,
      });
    }
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the changes.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    sounds.unlock();
    sounds.startMusic();
    sounds.gobble();
    announce(`Playing. ${LIVES} lives. Reach ${1200} metres to escape.`);
  }

  function endGame() {
    screen = SCREEN_OVER;
    sounds.stopMusic();
    if (world.state.escaped) {
      sounds.fanfare();
      announce(`Escaped! Score ${world.state.score}. Best ${Math.max(best, Math.floor(world.state.distance))}.`);
    } else {
      sounds.caught();
      announce(`Caught. Score ${world.state.score}. Best ${Math.max(best, Math.floor(world.state.distance))}.`);
    }
    if (Math.floor(world.state.distance) > best) {
      best = Math.floor(world.state.distance);
      saveBest(best);
    }
  }

  function handleActions(actions) {
    if (actions & ACTION_RESTART && (screen === SCREEN_OVER || screen === SCREEN_PLAY)) {
      startGame();
      return;
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      startGame();
    } else if (actions & ACTION_JUMP && screen === SCREEN_TITLE) {
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      sounds.stopMusic();
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      sounds.startMusic();
      announce('Playing.');
    }
    if (actions & ACTION_JUMP && screen === SCREEN_OVER) startGame();
  }

  function step(actions) {
    if (screen === SCREEN_TITLE) {
      world.step(STEP, { direction: 0, duck: false, jump: false, dash: false }, true);
      return;
    }
    const events = world.step(
      STEP,
      {
        direction: input.direction(),
        duck: input.ducking(),
        jump: Boolean(actions & ACTION_JUMP),
        dash: Boolean(actions & ACTION_DASH),
      },
      false,
    );
    const result = world.stepResult();
    if (result.jumped === 'jump') sounds.jump();
    else if (result.jumped === 'flap') sounds.flap();
    if (result.dashed) sounds.dash();
    if (events & EVENT_PICKUP) sounds.pickup();
    if (events & EVENT_GOLD) sounds.goldenPickup();
    if (events & EVENT_HIDE) sounds.hideRustle();
    if (events & EVENT_SPOTTED) sounds.spotted();
    if (events & EVENT_HIT) {
      sounds.hit();
      announce(world.state.lives === 1 ? 'Hit. 1 life left.' : `Hit. ${world.state.lives} lives left.`);
    }
    if (events & EVENT_OVER) endGame();
    else if (events & EVENT_ESCAPED) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    // One read of the edge-triggered actions per frame; the first step of
    // the frame spends the jump/dash, later steps in the same frame get none.
    const actions = input.takeActions();
    handleActions(actions);
    let spent = false;
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step(spent ? 0 : actions);
        spent = true;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      sounds.stopMusic();
      announce('Paused.');
    }
  });

  announce('Gobble Dash. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
