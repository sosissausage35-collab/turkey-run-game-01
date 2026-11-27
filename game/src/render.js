// Everything the player sees: the farm and the kitchen, the turkey, Farmer
// Bram, the obstacles, the HUD and the title / pause / end screens. All art
// is drawn with canvas shapes — no images, no fonts from the network.
import { FIELD, ZONES, ESCAPE_DISTANCE, PX_PER_METRE } from './config.js';
import {
  KIND_FENCE,
  KIND_HAY,
  KIND_MUD,
  KIND_PUMPKIN,
  KIND_OVEN,
  KIND_KNIFE_FALL,
  KIND_KNIFE_THROW,
  KIND_CORN,
  KIND_PIE,
  KIND_FEATHER,
} from './obstacles.js';
import { FARMER_SEARCH, FARMER_CORNER } from './farmer.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GROUND = FIELD.groundY;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  window.addEventListener('resize', fit);

  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function ellipse(x, y, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function text(str, x, y, size, color, align = 'left', weight = 'bold') {
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  // ---- background -------------------------------------------------------

  function drawClouds(scroll, color) {
    ctx.fillStyle = color;
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 340 - scroll * 0.15) % 1500 + 1500) % 1500 - 110;
      const cy = 60 + (i % 3) * 55;
      ellipse(cx, cy, 52, 22, color);
      ellipse(cx + 38, cy + 6, 40, 18, color);
      ellipse(cx - 38, cy + 8, 36, 16, color);
    }
  }

  function drawFarmBackdrop(zone, distancePx) {
    const z = ZONES[zone];
    const sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, z.skyTop);
    sky.addColorStop(1, z.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, GROUND);

    // Low autumn sun.
    ellipse(1120, 110, 52, 52, '#fff3c4');
    ellipse(1120, 110, 40, 40, '#ffe98a');
    drawClouds(distancePx, 'rgba(255,255,255,0.85)');

    // Rolling hills and the barn on the horizon.
    ctx.fillStyle = '#b07a3e';
    ctx.beginPath();
    ctx.moveTo(0, GROUND);
    for (let x = 0; x <= FIELD.width; x += 80) {
      ctx.lineTo(x, GROUND - 46 - Math.sin((x + distancePx * 0.4) / 260) * 22);
    }
    ctx.lineTo(FIELD.width, GROUND);
    ctx.closePath();
    ctx.fill();

    const barnX = 880 - ((distancePx * 0.5) % 1600);
    ctx.fillStyle = '#a33327';
    ctx.fillRect(barnX, GROUND - 150, 150, 110);
    ctx.fillStyle = '#7e241b';
    ctx.beginPath();
    ctx.moveTo(barnX - 12, GROUND - 148);
    ctx.lineTo(barnX + 75, GROUND - 205);
    ctx.lineTo(barnX + 162, GROUND - 148);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(barnX + 58, GROUND - 84, 34, 44);
    ctx.strokeStyle = '#f3e2c7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(barnX + 58, GROUND - 84);
    ctx.lineTo(barnX + 92, GROUND - 40);
    ctx.moveTo(barnX + 92, GROUND - 84);
    ctx.lineTo(barnX + 58, GROUND - 40);
    ctx.stroke();

    // Fence posts on the hill line, in the distance: posts only, no rails,
    // so nothing horizontal crosses the turkey as it runs past.
    ctx.fillStyle = '#6b4423';
    const postSpacing = 130;
    const offset = distancePx % postSpacing;
    for (let x = -offset; x < FIELD.width; x += postSpacing) {
      ctx.fillRect(x, GROUND - 78, 10, 32);
    }
  }

  function drawKitchenBackdrop(distancePx) {
    // Warm tiled wall, a window onto the farm, hanging pans.
    ctx.fillStyle = '#f3ddba';
    ctx.fillRect(0, 0, FIELD.width, GROUND);
    ctx.strokeStyle = 'rgba(180,130,80,0.5)';
    ctx.lineWidth = 2;
    for (let y = 0; y < GROUND; y += 62) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(FIELD.width, y);
      ctx.stroke();
    }
    for (let x = 0; x < FIELD.width; x += 92) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, GROUND);
      ctx.stroke();
    }
    // Window with the farm outside.
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(90, 70, 250, 190);
    ctx.fillStyle = '#f8c97a';
    ctx.fillRect(102, 82, 226, 166);
    ellipse(280, 130, 26, 26, '#ffe98a');
    ctx.fillStyle = '#7a9b3f';
    ctx.fillRect(102, 200, 226, 48);
    ctx.fillStyle = '#f3ddba';
    ctx.fillRect(210, 82, 10, 166);
    ctx.fillRect(102, 158, 226, 10);
    // Hanging pans and a shelf of pumpkins.
    ctx.fillStyle = '#4a4a4a';
    for (let i = 0; i < 4; i += 1) {
      const px = 480 + i * 120;
      ctx.beginPath();
      ctx.arc(px, 130, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6b6b6b';
      ctx.beginPath();
      ctx.arc(px, 130, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#4a4a4a';
    }
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(430, 300, 560, 14);
    for (let i = 0; i < 5; i += 1) {
      ellipse(480 + i * 105, 288, 26, 20, '#e07b28');
      ctx.fillStyle = '#5d7a2e';
      ctx.fillRect(476 + i * 105, 262, 6, 12);
      ctx.fillStyle = '#e07b28';
    }
  }

  function drawGround(zone, distancePx) {
    const z = ZONES[zone];
    ctx.fillStyle = z.ground;
    ctx.fillRect(0, GROUND, FIELD.width, FIELD.height - GROUND);
    ctx.fillStyle = z.grass;
    ctx.fillRect(0, GROUND, FIELD.width, 12);
    // Dirt speckles and drifting leaves, placed by distance so they scroll.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 40; i += 1) {
      const sx = ((i * 173 - distancePx) % 1400 + 1400) % 1400 - 60;
      const sy = GROUND + 22 + ((i * 37) % 78);
      ctx.fillRect(sx, sy, 7, 4);
    }
    ctx.fillStyle = '#d97b2e';
    for (let i = 0; i < 10; i += 1) {
      const lx = ((i * 211 - distancePx * 1.1) % 1400 + 1400) % 1400 - 60;
      const ly = 120 + ((i * 97) % 420);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate((i * 0.7 + distancePx / 900) % Math.PI);
      ctx.fillRect(-7, -3, 14, 6);
      ctx.restore();
    }
  }

  // ---- actors -----------------------------------------------------------

  function drawTurkey(t, time) {
    if (t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while hurt
    const bob = t.grounded ? Math.sin(t.runCycle) * 2 : 0;
    const bx = t.x;
    const by = t.y + bob;
    const duck = t.ducking;
    ctx.save();
    if (t.hidden) ctx.globalAlpha = 0.45;

    // Tail fan: five banded feathers.
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.translate(bx + 8, by + 26);
      ctx.rotate(-0.5 + i * 0.28 + (duck ? 0.35 : 0));
      ctx.fillStyle = i % 2 === 0 ? '#8a5a22' : '#6e4518';
      ctx.beginPath();
      ctx.ellipse(-26, 0, 30, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c98d2e';
      ctx.beginPath();
      ctx.ellipse(-50, 0, 9, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Legs.
    const legSwing = t.grounded ? Math.sin(t.runCycle) * 10 : 6;
    ctx.strokeStyle = '#e07b28';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(bx + 26, by + 46);
    ctx.lineTo(bx + 26 + legSwing, by + 56);
    ctx.moveTo(bx + 40, by + 46);
    ctx.lineTo(bx + 40 - legSwing, by + 56);
    ctx.stroke();

    // Body, with a dark outline so the bird pops off the brown ground.
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3a2410';
    ctx.beginPath();
    ctx.ellipse(bx + 34, by + (duck ? 34 : 28), 34, duck ? 20 : 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#8d5a28';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(bx + 34, by + (duck ? 36 : 30), 26, duck ? 15 : 19, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#b07a3e';
    ctx.fill();
    // Wing, flapping when airborne.
    const wingLift = t.grounded ? 0 : -14;
    ctx.save();
    ctx.translate(bx + 30, by + 26 + wingLift);
    ctx.rotate(wingLift === 0 ? 0.25 : -0.5);
    ellipse(0, 0, 20, 11, '#5d3517');
    ctx.restore();

    // Head, beak, wattle, eye.
    const hx = bx + 62;
    const hy = by + (duck ? 16 : 4);
    ctx.beginPath();
    ctx.ellipse(hx, hy, 13, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#b06f33';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#3a2410';
    ctx.stroke();
    ctx.fillStyle = '#f08c1e';
    ctx.beginPath();
    ctx.moveTo(hx + 10, hy - 2);
    ctx.lineTo(hx + 26, hy + 3);
    ctx.lineTo(hx + 10, hy + 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(hx + 8, hy + 12, 4, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(hx + 4, hy - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(farmer, turkeyX, time) {
    const fx = farmer.gapMetres * 4;
    const sx = turkeyX - fx - 70;
    if (sx < -130) return;
    const bob = Math.sin(farmer.runCycle) * 3;
    const by = GROUND + bob;
    const searching = farmer.state === FARMER_SEARCH;
    const corner = farmer.state === FARMER_CORNER;

    // Legs in blue overalls.
    const swing = Math.sin(farmer.runCycle) * 12;
    ctx.strokeStyle = '#2e4a7a';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx + 34, by - 46);
    ctx.lineTo(sx + 34 + swing, by);
    ctx.moveTo(sx + 52, by - 46);
    ctx.lineTo(sx + 52 - swing, by);
    ctx.stroke();

    // Red shirt and overalls.
    ctx.fillStyle = '#b03a2e';
    rr(sx + 16, by - 96, 56, 54, 10);
    ctx.fill();
    ctx.fillStyle = '#2e4a7a';
    ctx.fillRect(sx + 22, by - 96, 44, 34);
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(sx + 24, by - 92, 40, 6);

    // Head, beard, straw hat.
    ellipse(sx + 44, by - 108, 16, 15, '#e8b98a');
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.ellipse(sx + 44, by - 96, 13, 9, 0, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#d9a441';
    ctx.beginPath();
    ctx.ellipse(sx + 44, by - 122, 34, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(sx + 30, by - 140, 28, 20);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(sx + 50, by - 110, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Pitchfork, or a carving knife in the kitchen.
    ctx.strokeStyle = '#8a6a3a';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sx + 74, by - 30);
    ctx.lineTo(sx + 66, by - 110);
    ctx.stroke();
    if (corner) {
      ctx.fillStyle = '#d7dde3';
      ctx.beginPath();
      ctx.moveTo(sx + 66, by - 110);
      ctx.lineTo(sx + 92, by - 96);
      ctx.lineTo(sx + 70, by - 88);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(sx + 66 + i * 7, by - 110);
        ctx.lineTo(sx + 66 + i * 9, by - 132);
        ctx.stroke();
      }
    }

    if (searching) {
      text('?', sx + 44, by - 168, 44, '#fff', 'center');
      text('Where did that bird go?', sx + 44, by - 190, 16, '#fff', 'center');
    }
    if (farmer.spottedFlash > 0) {
      text('!', sx + 44, by - 160, 40, '#ffdf3d', 'center');
    }
  }

  // ---- obstacles and pickups --------------------------------------------

  function drawItem(item, time) {
    if (!item.active) return;
    const { x, y, width: w, height: h } = item;
    switch (item.kind) {
      case KIND_FENCE: {
        ctx.fillStyle = '#6b4423';
        ctx.fillRect(x, y, 8, h);
        ctx.fillRect(x + w - 8, y, 8, h);
        ctx.fillRect(x - 4, y + 8, w + 8, 8);
        ctx.fillRect(x - 4, y + 30, w + 8, 8);
        break;
      }
      case KIND_HAY: {
        ctx.fillStyle = '#d9a441';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b07f2a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2 - 10, h / 2 - 8, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(176,127,42,0.8)';
        for (let i = -2; i <= 2; i += 1) {
          ctx.beginPath();
          ctx.moveTo(x + w / 2 + i * 12, y + 6);
          ctx.lineTo(x + w / 2 + i * 12, y + h - 6);
          ctx.stroke();
        }
        break;
      }
      case KIND_MUD: {
        ctx.fillStyle = '#5d3a1a';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2, w / 2, h, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.beginPath();
        ctx.ellipse(x + w / 3, y + h / 2, 14, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case KIND_PUMPKIN: {
        ctx.fillStyle = '#e07b28';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2 + 4, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b85c14';
        ctx.lineWidth = 3;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.ellipse(x + w / 2 + i * 10, y + h / 2 + 4, 8, h / 2 - 2, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = '#5d7a2e';
        ctx.fillRect(x + w / 2 - 3, y - 6, 6, 12);
        break;
      }
      case KIND_OVEN: {
        ctx.fillStyle = '#3a3a3a';
        rr(x, y, w, h, 8);
        ctx.fill();
        ctx.fillStyle = '#c0392b';
        rr(x + 8, y + 8, w - 16, 22, 4);
        ctx.fill();
        // Hot window with flames.
        ctx.fillStyle = '#ff9a1f';
        rr(x + 14, y + 40, w - 28, 34, 6);
        ctx.fill();
        const flame = Math.sin(time * 14 + x) * 4;
        ctx.fillStyle = '#ffd23d';
        ctx.beginPath();
        ctx.moveTo(x + 26, y + 70);
        ctx.quadraticCurveTo(x + 34, y + 46 + flame, x + 44, y + 70);
        ctx.quadraticCurveTo(x + 56, y + 50 + flame, x + 66, y + 70);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#1a1a1a';
        ctx.fillRect(x + w / 2 - 16, y + 80, 32, 4);
        text('HOT!', x + w / 2, y - 14, 18, '#c0392b', 'center');
        break;
      }
      case KIND_KNIFE_FALL:
      case KIND_KNIFE_THROW: {
        ctx.save();
        ctx.translate(x + w / 2, y + h / 2);
        ctx.rotate(item.kind === KIND_KNIFE_FALL ? 0.5 : -0.35);
        ctx.fillStyle = '#d7dde3';
        ctx.beginPath();
        ctx.moveTo(-w / 2, 0);
        ctx.lineTo(w / 4, -6);
        ctx.lineTo(w / 2, 0);
        ctx.lineTo(w / 4, 6);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#4a2c14';
        ctx.fillRect(w / 4 - 2, -5, 12, 10);
        ctx.restore();
        break;
      }
      case KIND_CORN: {
        const bobY = Math.sin(time * 5 + x / 40) * 5;
        ctx.fillStyle = '#f2c531';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2 + bobY, 13, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7a9b3f';
        ctx.beginPath();
        ctx.moveTo(x + w / 2 - 12, y + h / 2 + 12 + bobY);
        ctx.lineTo(x + w / 2, y + h + 4 + bobY);
        ctx.lineTo(x + w / 2 + 12, y + h / 2 + 12 + bobY);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case KIND_PIE: {
        const bobY = Math.sin(time * 5 + x / 40) * 5;
        ctx.fillStyle = '#c96f2e';
        ctx.beginPath();
        ctx.moveTo(x, y + h + bobY);
        ctx.lineTo(x + w / 2, y + bobY);
        ctx.lineTo(x + w, y + h + bobY);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f3ddba';
        ctx.fillRect(x + 6, y + h - 8 + bobY, w - 12, 6);
        break;
      }
      case KIND_FEATHER: {
        const bobY = Math.sin(time * 6 + x / 40) * 6;
        ctx.fillStyle = '#ffd23d';
        ctx.beginPath();
        ctx.ellipse(x + w / 2, y + h / 2 + bobY, 10, 18, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#b8860b';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w / 2, y + 4 + bobY);
        ctx.lineTo(x + w / 2, y + h - 4 + bobY);
        ctx.stroke();
        break;
      }
      default:
        break;
    }
  }

  // ---- HUD and screens ---------------------------------------------------

  function drawFeatherIcon(x, y, scale, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHud(state, best) {
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    rr(16, 14, 420, 86, 12);
    ctx.fill();
    text(`SCORE  ${state.score.toLocaleString('en-US')}`, 34, 40, 24, '#fff');
    text(`DISTANCE  ${Math.floor(state.distance)} m / ${ESCAPE_DISTANCE} m`, 34, 70, 20, '#ffd98a');
    text(state.zoneName.toUpperCase(), 34, 92, 15, '#ffb46b');

    // Lives as feathers, top right.
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    rr(FIELD.width - 236, 14, 220, 52, 12);
    ctx.fill();
    text('LIVES', FIELD.width - 218, 40, 16, '#ffd98a');
    for (let i = 0; i < 3; i += 1) {
      drawFeatherIcon(FIELD.width - 140 + i * 34, 40, 1, i < state.lives ? '#ff8c42' : 'rgba(255,255,255,0.25)');
    }

    // Farmer proximity: how close Bram is behind the turkey.
    const gap = Math.max(0, Math.min(100, state.farmer.gapMetres));
    const bw = 260;
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    rr((FIELD.width - bw) / 2, 14, bw, 52, 12);
    ctx.fill();
    text('FARMER BRAM', FIELD.width / 2, 30, 13, '#ffb46b', 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr((FIELD.width - bw) / 2 + 16, 42, bw - 32, 10, 5);
    ctx.fill();
    const danger = gap < 25;
    ctx.fillStyle = danger ? '#e74c3c' : gap < 50 ? '#f39c12' : '#7a9b3f';
    rr((FIELD.width - bw) / 2 + 16, 42, (bw - 32) * (gap / 100), 10, 5);
    ctx.fill();
    text(danger ? 'HE IS RIGHT BEHIND YOU!' : `${Math.round(gap)} m behind`, FIELD.width / 2, 62, 12, danger ? '#ff6b5e' : '#fff', 'center');

    // Dash cooldown, bottom left.
    const cd = Math.max(0, state.turkey.dashCooldown);
    const cdMax = 2.2;
    ctx.fillStyle = 'rgba(20,12,6,0.55)';
    rr(16, FIELD.height - 52, 190, 36, 10);
    ctx.fill();
    text('DASH [SHIFT]', 30, FIELD.height - 34, 14, '#ffd98a');
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    rr(130, FIELD.height - 40, 60, 10, 5);
    ctx.fill();
    ctx.fillStyle = cd <= 0 ? '#7fd4ff' : '#5a7a8a';
    rr(130, FIELD.height - 40, 60 * (1 - cd / cdMax), 10, 5);
    ctx.fill();

    if (state.banner && state.bannerTime > 0) {
      const alpha = Math.min(1, state.bannerTime);
      ctx.save();
      ctx.globalAlpha = alpha;
      text(state.banner, FIELD.width / 2, 150, 34, '#fff', 'center');
      ctx.restore();
    }
  }

  function drawPanel(x, y, w, h) {
    ctx.fillStyle = 'rgba(20,12,6,0.72)';
    rr(x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 3;
    rr(x, y, w, h, 18);
    ctx.stroke();
  }

  function drawTitle(state, best) {
    drawPanel(240, 90, 800, 480);
    text('GOBBLE DASH', FIELD.width / 2, 160, 72, '#ffd23d', 'center');
    text('The Great Turkey Escape', FIELD.width / 2, 215, 28, '#ffb46b', 'center');
    text('Thanksgiving is coming. Farmer Bram has the oven on', FIELD.width / 2, 262, 20, '#fff', 'center');
    text('and the carving knife out. Run, Giblet — run!', FIELD.width / 2, 288, 20, '#fff', 'center');
    text('ARROWS / A D — run left and right      SPACE / CLICK — jump (twice = flap)', FIELD.width / 2, 340, 18, '#ffd98a', 'center');
    text('S / DOWN — duck & hide in the hay      SHIFT — dash      P — pause', FIELD.width / 2, 368, 18, '#ffd98a', 'center');
    text('Dodge fences, mud and ovens. Grab corn and pie. Reach the woods — 1200 m.', FIELD.width / 2, 408, 18, '#fff', 'center');
    text('Press SPACE or CLICK to start', FIELD.width / 2, 470, 26, '#7fd4ff', 'center');
    if (best > 0) text(`Best escape so far: ${Math.floor(best)} m`, FIELD.width / 2, 516, 18, '#fff', 'center');
    else text('No escape yet. The oven is waiting…', FIELD.width / 2, 516, 18, '#fff', 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10,6,2,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawPanel(440, 250, 400, 200);
    text('PAUSED', FIELD.width / 2, 320, 48, '#ffd23d', 'center');
    text('Press P or SPACE to keep running', FIELD.width / 2, 380, 20, '#fff', 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(10,6,2,0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    const escaped = state.escaped;
    drawPanel(280, 120, 720, 440);
    if (escaped) {
      text('ESCAPED!', FIELD.width / 2, 190, 64, '#7fd46b', 'center');
      text('Giblet made it to the woods. No dinner tonight!', FIELD.width / 2, 248, 22, '#fff', 'center');
    } else {
      text('CAUGHT!', FIELD.width / 2, 190, 64, '#e74c3c', 'center');
      text('Farmer Bram got you. The oven was already hot…', FIELD.width / 2, 248, 22, '#fff', 'center');
    }
    text(`SCORE  ${state.score.toLocaleString('en-US')}`, FIELD.width / 2, 320, 28, '#ffd98a', 'center');
    text(`DISTANCE  ${Math.floor(state.distance)} m  •  BEST  ${Math.floor(Math.max(best, state.distance))} m`, FIELD.width / 2, 360, 22, '#fff', 'center');
    text(`LIVES LEFT  ${state.lives}  •  ZONE  ${state.zoneName}`, FIELD.width / 2, 392, 18, '#fff', 'center');
    text('Press R or CLICK to run again', FIELD.width / 2, 470, 26, '#7fd4ff', 'center');
    text(escaped ? 'Next run: beat your score — the farmer remembers.' : 'Next run: hide in the hay, dash when he closes in.', FIELD.width / 2, 510, 17, '#ffb46b', 'center');
  }

  function draw(state, screen, best) {
    const distancePx = state.distance * PX_PER_METRE;
    if (state.zone === 2) drawKitchenBackdrop(distancePx);
    else drawFarmBackdrop(state.zone, distancePx);
    drawGround(state.zone, distancePx);

    // Escape gate: the woods at the end of the run — a stand of pine trees
    // and a wooden sign pointing to freedom.
    if (state.distance > ESCAPE_DISTANCE - 120) {
      const gateX = FIELD.width - (ESCAPE_DISTANCE - state.distance) * PX_PER_METRE - 40;
      for (let i = 0; i < 3; i += 1) {
        const tx = gateX + 20 + i * 52;
        const th = 150 + (i % 2) * 40;
        ctx.fillStyle = '#5d3a1a';
        ctx.fillRect(tx - 6, GROUND - 34, 12, 34);
        ctx.fillStyle = i % 2 === 0 ? '#2e5d23' : '#3f7a30';
        for (let tier = 0; tier < 3; tier += 1) {
          const tw = 62 - tier * 14;
          const ty = GROUND - 34 - tier * 42;
          ctx.beginPath();
          ctx.moveTo(tx - tw / 2, ty);
          ctx.lineTo(tx, ty - 48);
          ctx.lineTo(tx + tw / 2, ty);
          ctx.closePath();
          ctx.fill();
        }
      }
      ctx.fillStyle = '#8a5a33';
      ctx.fillRect(gateX - 44, GROUND - 120, 10, 120);
      ctx.fillStyle = '#c98d4e';
      rr(gateX - 78, GROUND - 148, 78, 34, 6);
      ctx.fill();
      ctx.strokeStyle = '#5d3a1a';
      ctx.lineWidth = 2;
      rr(gateX - 78, GROUND - 148, 78, 34, 6);
      ctx.stroke();
      text('FREEDOM', gateX - 39, GROUND - 130, 15, '#fff3c4', 'center');
    }

    for (const item of state.items) drawItem(item, state.time);
    drawTurkey(state.turkey, state.time);
    drawFarmer(state.farmer, state.turkey.x, state.time);

    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
    } else if (screen === SCREEN_PAUSED) {
      drawHud(state, best);
      drawPaused();
    } else if (screen === SCREEN_OVER) {
      drawHud(state, best);
      drawOver(state, best);
    } else {
      drawHud(state, best);
    }
  }

  return { draw };
}
