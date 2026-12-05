// Kestrel Drift — everything the canvas shows: the starfield and nebulae, the
// star's glare, worlds drawn as places (bands, craters, ice caps, lava), the
// skiff with her flame, the scanner's ring, the survey and scoop guides, and
// the full star map. An unscanned world is a grey unknown; a scan is what
// gives it colour and a name, so the eye learns what the ping is for.

import { WORLD, SCAN } from './config.js';
import { KIND } from './star-system.js';
import { makeRandom } from './random.js';
import { pingRadiusNow } from './scanner.js';
import { clamp } from './physics.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_WON = 'won';
export const SCREEN_LOST = 'lost';

/** Background stars in three parallax layers, tiled so the sky never ends. */
export function makeStarfield(rng) {
  const layers = [];
  for (const [count, factor, size] of [[240, 0.25, 1.1], [170, 0.5, 1.5], [90, 0.75, 2.1]]) {
    const stars = [];
    for (let i = 0; i < count; i += 1) stars.push({ x: rng.range(0, 2200), y: rng.range(0, 2200), r: rng.range(0.5, size), tw: rng.range(0, 6.28) });
    layers.push({ stars, factor, tile: 2200 });
  }
  const nebulae = [];
  const tints = ['rgba(38, 84, 124, 0.20)', 'rgba(94, 52, 128, 0.16)', 'rgba(16, 92, 84, 0.15)', 'rgba(120, 66, 30, 0.12)'];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({ x: rng.range(0, WORLD.size), y: rng.range(0, WORLD.size), r: rng.range(500, 1100), tint: tints[i % tints.length] });
  }
  return { layers, nebulae };
}

const worldToScreen = (game, x, y) => ({
  x: (x - game.camera.x) * game.camera.zoom + game.view.w / 2,
  y: (y - game.camera.y) * game.camera.zoom + game.view.h / 2,
});

function drawBackground(ctx, game) {
  const { w, h } = game.view;
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#04060d');
  grad.addColorStop(0.55, '#060a18');
  grad.addColorStop(1, '#03040a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  for (const neb of game.starfield.nebulae) {
    const p = worldToScreen(game, neb.x, neb.y);
    const r = neb.r * game.camera.zoom;
    if (p.x + r < 0 || p.y + r < 0 || p.x - r > w || p.y - r > h) continue;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
    g.addColorStop(0, neb.tint);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }

  for (const layer of game.starfield.layers) {
    ctx.fillStyle = '#cfe8ff';
    for (const star of layer.stars) {
      let sx = (star.x - game.camera.x * layer.factor) % layer.tile;
      let sy = (star.y - game.camera.y * layer.factor) % layer.tile;
      if (sx < 0) sx += layer.tile;
      if (sy < 0) sy += layer.tile;
      const twinkle = 0.55 + 0.45 * Math.sin(game.time * 1.7 + star.tw);
      ctx.globalAlpha = 0.35 + 0.5 * twinkle;
      ctx.beginPath();
      ctx.arc((sx / layer.tile) * w, (sy / layer.tile) * h, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function drawStar(ctx, game) {
  const { star } = game.system;
  const p = worldToScreen(game, star.x, star.y);
  const r = star.radius * game.camera.zoom;
  const heatR = WORLD.starHeatRadius * game.camera.zoom;
  const glow = ctx.createRadialGradient(p.x, p.y, r * 0.4, p.x, p.y, heatR);
  glow.addColorStop(0, 'rgba(255, 196, 86, 0.5)');
  glow.addColorStop(0.35, 'rgba(255, 140, 50, 0.16)');
  glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, heatR, 0, Math.PI * 2);
  ctx.fill();
  const body = ctx.createRadialGradient(p.x - r * 0.3, p.y - r * 0.3, r * 0.1, p.x, p.y, r);
  body.addColorStop(0, '#fff6d8');
  body.addColorStop(0.6, '#ffd166');
  body.addColorStop(1, '#f4842b');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 246, 216, 0.9)';
  ctx.font = `${Math.max(11, 12 * game.camera.zoom)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('VESSIKAR', p.x, p.y + r + 18);
}

function drawPlanet(ctx, game, planet) {
  const p = worldToScreen(game, planet.x, planet.y);
  const r = planet.radius * game.camera.zoom;
  const { w, h } = game.view;
  if (p.x + r < -80 || p.y + r < -80 || p.x - r > w + 80 || p.y - r > h + 80) return;
  const known = planet.scanLevel > 0;
  const palette = KIND[planet.kind].colours;
  const rng = makeRandom(planet.seed);
  const star = game.system.star;
  const lx = star.x - planet.x;
  const ly = star.y - planet.y;
  const llen = Math.hypot(lx, ly) || 1;

  // Atmosphere rim first, then the lit body.
  ctx.beginPath();
  ctx.arc(p.x, p.y, r * 1.12, 0, Math.PI * 2);
  ctx.fillStyle = known ? 'rgba(125, 211, 252, 0.10)' : 'rgba(160, 170, 180, 0.06)';
  ctx.fill();
  const body = ctx.createRadialGradient(
    p.x + (lx / llen) * r * 0.55, p.y + (ly / llen) * r * 0.55, r * 0.15,
    p.x, p.y, r,
  );
  if (known) {
    body.addColorStop(0, palette[2]);
    body.addColorStop(0.45, palette[0]);
    body.addColorStop(1, palette[1]);
  } else {
    body.addColorStop(0, '#9aa3ab');
    body.addColorStop(0.5, '#626a72');
    body.addColorStop(1, '#33383e');
  }
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
  ctx.fill();

  if (known) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.clip();
    if (planet.kind === 'gas') {
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,240,200,0.20)' : 'rgba(70,45,25,0.22)';
        ctx.fillRect(p.x - r, p.y - r + (i * 2 * r) / 6 + Math.sin(i * 7.3) * 2, r * 2, r / 6.5);
      }
      ctx.fillStyle = 'rgba(190, 60, 40, 0.5)';
      ctx.beginPath();
      ctx.ellipse(p.x + r * 0.3, p.y + r * 0.25, r * 0.22, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (planet.kind === 'rocky' || planet.kind === 'barren') {
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (let i = 0; i < 9; i += 1) {
        ctx.beginPath();
        ctx.arc(p.x + rng.range(-0.7, 0.7) * r, p.y + rng.range(-0.7, 0.7) * r, rng.range(0.06, 0.16) * r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (planet.kind === 'ice') {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - r * 0.82, r * 0.55, r * 0.2, 0, 0, Math.PI * 2);
      ctx.ellipse(p.x, p.y + r * 0.85, r * 0.45, r * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (planet.kind === 'volcanic') {
      ctx.strokeStyle = 'rgba(255, 122, 51, 0.85)';
      ctx.lineWidth = Math.max(1, r * 0.045);
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        let cxp = p.x + rng.range(-0.8, 0.8) * r;
        let cyp = p.y + rng.range(-0.8, 0.8) * r;
        ctx.moveTo(cxp, cyp);
        for (let j = 0; j < 3; j += 1) {
          cxp += rng.range(-0.3, 0.3) * r;
          cyp += rng.range(-0.3, 0.3) * r;
          ctx.lineTo(cxp, cyp);
        }
        ctx.stroke();
      }
    } else if (planet.kind === 'ocean') {
      ctx.fillStyle = 'rgba(255,255,255,0.20)';
      ctx.beginPath();
      ctx.ellipse(p.x - r * 0.25, p.y - r * 0.3, r * 0.4, r * 0.16, -0.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (planet.kind === 'jungle' || planet.kind === 'desert') {
      ctx.fillStyle = 'rgba(0,0,0,0.16)';
      for (let i = 0; i < 7; i += 1) {
        ctx.beginPath();
        ctx.ellipse(p.x + rng.range(-0.7, 0.7) * r, p.y + rng.range(-0.7, 0.7) * r, rng.range(0.12, 0.3) * r, rng.range(0.06, 0.14) * r, rng.range(0, 3), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Guides: survey ring, scoop band, and the survey's progress arc.
  const ship = game.ship;
  const gap = Math.hypot(ship.x - planet.x, ship.y - planet.y) - planet.radius;
  ctx.setLineDash([6, 7]);
  if (!planet.surveyed && gap < 320) {
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, (planet.radius + 70) * game.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (planet.scoopable && planet.scoopLeft > 0 && gap < 420) {
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, (planet.radius + 34) * game.camera.zoom, 0, Math.PI * 2);
    ctx.arc(p.x, p.y, (planet.radius + 165) * game.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  if (game.survey.planet === planet && game.survey.progress > 0) {
    ctx.strokeStyle = '#5eead4';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r + 9, -Math.PI / 2, -Math.PI / 2 + game.survey.progress * Math.PI * 2);
    ctx.stroke();
  }

  // The label: a name and its story so far, or a grey question mark.
  ctx.textAlign = 'center';
  const labelY = p.y + r + 16;
  if (known) {
    ctx.fillStyle = planet.surveyed ? '#a7f3d0' : '#eafcff';
    ctx.font = `${Math.max(11, 12.5 * game.camera.zoom)}px ui-monospace, monospace`;
    let label = planet.name;
    if (planet.surveyed) label += ' ✓';
    if (planet.hasRelic && planet.scanLevel >= 2 && !planet.relicFound) label += ' ◆';
    if (planet.scoopable && planet.scoopLeft > 0) label += ' ⛽';
    ctx.fillText(label, p.x, labelY);
    ctx.fillStyle = 'rgba(168, 198, 207, 0.85)';
    ctx.font = '10px ui-monospace, monospace';
    ctx.fillText(KIND[planet.kind].label, p.x, labelY + 13);
  } else if (Math.hypot(ship.x - planet.x, ship.y - planet.y) < SCAN.passiveRange + planet.radius) {
    ctx.fillStyle = 'rgba(200, 210, 218, 0.8)';
    ctx.font = `${Math.max(12, 14 * game.camera.zoom)}px ui-monospace, monospace`;
    ctx.fillText('? UNCHARTED', p.x, labelY);
  }
}

function drawShip(ctx, game) {
  const ship = game.ship;
  const p = worldToScreen(game, ship.x, ship.y);
  const zoom = game.camera.zoom;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle);
  if (ship.flame > 0.03) {
    const flicker = 0.75 + Math.random() * 0.5;
    const len = (16 + 13 * flicker) * ship.flame * zoom;
    const flameGrad = ctx.createLinearGradient(-10 * zoom, 0, -10 * zoom - len, 0);
    flameGrad.addColorStop(0, 'rgba(255, 220, 130, 0.95)');
    flameGrad.addColorStop(0.5, 'rgba(255, 130, 40, 0.75)');
    flameGrad.addColorStop(1, 'rgba(255, 80, 20, 0)');
    ctx.fillStyle = flameGrad;
    ctx.beginPath();
    ctx.moveTo(-9 * zoom, -4.6 * zoom);
    ctx.lineTo(-10 * zoom - len, 0);
    ctx.lineTo(-9 * zoom, 4.6 * zoom);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f6ff';
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(15 * zoom, 0);
  ctx.lineTo(-6 * zoom, -6.4 * zoom);
  ctx.lineTo(-11 * zoom, -10.5 * zoom);
  ctx.lineTo(-8.5 * zoom, 0);
  ctx.lineTo(-11 * zoom, 10.5 * zoom);
  ctx.lineTo(-6 * zoom, 6.4 * zoom);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0e7490';
  ctx.beginPath();
  ctx.arc(4.5 * zoom, 0, 3.1 * zoom, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (Math.sin(game.time * 4) > 0.2) {
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.arc(p.x, p.y - 13 * zoom, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    const p = worldToScreen(game, pt.x, pt.y);
    const alpha = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.globalAlpha = alpha * 0.9;
    ctx.fillStyle = pt.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pt.size * alpha + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawTargetArrow(ctx, game) {
  const target = game.target;
  if (target === null || game.mapOpen) return;
  const p = worldToScreen(game, target.x, target.y);
  const { w, h } = game.view;
  if (p.x > -40 && p.x < w + 40 && p.y > -40 && p.y < h + 40) return;
  const cx = w / 2;
  const cy = h / 2;
  const angle = Math.atan2(p.y - cy, p.x - cx);
  const edge = 44;
  const ax = clamp(p.x, edge, w - edge);
  const ay = clamp(p.y, edge, h - edge);
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.fillStyle = 'rgba(253, 230, 138, 0.9)';
  ctx.beginPath();
  ctx.moveTo(11, 0);
  ctx.lineTo(-7, -6);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  const d = Math.round(Math.hypot(game.ship.x - target.x, game.ship.y - target.y));
  ctx.fillStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.font = '11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${d}u`, ax, ay + 20);
}

function drawMap(ctx, game) {
  const { w, h } = game.view;
  ctx.fillStyle = 'rgba(2, 6, 14, 0.88)';
  ctx.fillRect(0, 0, w, h);
  const scale = (Math.min(w, h) * 0.88) / WORLD.size;
  const ox = w / 2 - (WORLD.size / 2) * scale;
  const oy = h / 2 - (WORLD.size / 2) * scale;
  const mx = (x) => ox + x * scale;
  const my = (y) => oy + y * scale;

  ctx.strokeStyle = 'rgba(94, 234, 212, 0.25)';
  ctx.strokeRect(ox, oy, WORLD.size * scale, WORLD.size * scale);
  ctx.fillStyle = '#fde68a';
  ctx.font = '15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STAR MAP · THE VESSIKAR REACH', w / 2, oy - 14 > 20 ? oy - 14 : 24);

  const star = game.system.star;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(mx(star.x), my(star.y), Math.max(4, star.radius * scale), 0, Math.PI * 2);
  ctx.fill();

  for (const planet of game.system.planets) {
    const x = mx(planet.x);
    const y = my(planet.y);
    const r = Math.max(3.5, planet.radius * scale);
    ctx.fillStyle = planet.scanLevel > 0 ? KIND[planet.kind].colours[0] : '#4a5058';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '10.5px ui-monospace, monospace';
    if (planet.scanLevel > 0) {
      ctx.fillStyle = planet.surveyed ? '#a7f3d0' : '#eafcff';
      let label = planet.name;
      if (planet.surveyed) label += ' ✓';
      if (planet.hasRelic && planet.scanLevel >= 2 && !planet.relicFound) label += ' ◆ VAULT';
      if (planet.scoopable && planet.scoopLeft > 0) label += ' ⛽';
      ctx.fillText(label, x, y - r - 4);
    } else {
      ctx.fillStyle = 'rgba(160, 170, 180, 0.75)';
      ctx.fillText('uncharted', x, y - r - 4);
    }
  }

  const ship = game.ship;
  ctx.save();
  ctx.translate(mx(ship.x), my(ship.y));
  ctx.rotate(ship.angle);
  ctx.fillStyle = '#67e8f9';
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-6, -4.6);
  ctx.lineTo(-6, 4.6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = 'rgba(168, 198, 207, 0.9)';
  ctx.font = '12px ui-monospace, monospace';
  ctx.fillText('◆ deep-scanned vault · ✓ surveyed · ⛽ volatile (scoop fuel) · M or Esc closes the map', w / 2, h - 18);
}

/** Draw one frame of the game (the map replaces the sky while it is open). */
export function drawScene(ctx, game) {
  if (game.mapOpen && game.screen !== SCREEN_TITLE) {
    drawMap(ctx, game);
    return;
  }
  drawBackground(ctx, game);
  drawStar(ctx, game);
  for (const planet of game.system.planets) drawPlanet(ctx, game, planet);

  // The scanner's ring, answering as it goes.
  const ring = pingRadiusNow(game.scanner);
  if (ring > 0) {
    const p = worldToScreen(game, game.scanner.pingX, game.scanner.pingY);
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, ring * game.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.18)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, ring * 0.82 * game.camera.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Scoop stream: a bright thread from the volatile world to the ship.
  if (game.survey.scooping && game.scoopPlanet !== null) {
    const a = worldToScreen(game, game.ship.x, game.ship.y);
    const b = worldToScreen(game, game.scoopPlanet.x, game.scoopPlanet.y);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.65)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([3, 6]);
    ctx.lineDashOffset = -game.time * 40;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawParticles(ctx, game);
  drawShip(ctx, game);
  drawTargetArrow(ctx, game);

  // Low-fuel vignette: the cockpit glass itself starts to worry.
  if (game.screen === SCREEN_PLAY && game.ship.fuel < 18) {
    const pulse = 0.1 + 0.07 * Math.sin(game.time * 5);
    const edge = ctx.createRadialGradient(
      game.view.w / 2, game.view.h / 2, Math.min(game.view.w, game.view.h) * 0.36,
      game.view.w / 2, game.view.h / 2, Math.max(game.view.w, game.view.h) * 0.72,
    );
    edge.addColorStop(0, 'rgba(185, 28, 28, 0)');
    edge.addColorStop(1, `rgba(185, 28, 28, ${pulse})`);
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, game.view.w, game.view.h);
  }
}
