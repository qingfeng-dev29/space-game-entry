// Kestrel Drift — boot and the helm: builds the Reach, runs the frame loop,
// reads the keys into a course, and carries what each step causes (log
// entries, banners, sparks) to the cockpit glass. The rules live in the
// other modules; this one only conducts.

import { WORLD } from './config.js';
import { makeRandom } from './random.js';
import { generateSystem } from './star-system.js';
import { createShip, stepShip } from './ship.js';
import { createScanner, firePing, stepScanner } from './scanner.js';
import { createSurvey, stepSurvey, emergencyRefit } from './survey.js';
import { createInput } from './input.js';
import { createLog, addLog, renderLog } from './log.js';
import { grabHud, updateHud, computePrompt, showBanner, showTitle, showEnding, hideOverlay } from './hud.js';
import { drawScene, makeStarfield, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WON, SCREEN_LOST } from './render.js';
import { stageShot } from './shots.js';
import { sound } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hud = grabHud();
const input = createInput(canvas);
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const baseSeed = params.has('seed') ? Number(params.get('seed')) : (Date.now() % 90000) + 1;

let game = null;

function newGame(seed) {
  const rng = makeRandom(seed);
  const system = generateSystem(rng);
  const ship = createShip(system);
  const log = createLog();
  const fresh = {
    seed,
    rng,
    system,
    ship,
    scanner: createScanner(),
    survey: createSurvey(),
    log,
    starfield: makeStarfield(makeRandom(seed * 7 + 13)),
    camera: { x: ship.x, y: ship.y, zoom: 1 },
    view: { w: canvas.clientWidth, h: canvas.clientHeight },
    target: null,
    particles: [],
    events: { log: [], banner: null, sparkle: null, scoopPlanet: null, starWarned: false, stormGust: 0 },
    time: 0,
    screen: SCREEN_TITLE,
    mapOpen: false,
    prompt: null,
    scoopPlanet: null,
    frozen: false,
    sparkleAt: null,
  };
  addLog(log, 0, 'info', 'Expedition log of the survey skiff Kestrel, Vessikar Reach.');
  addLog(log, 0, 'info', `Five star relics sleep in vaults across ${system.planets.length} worlds. Recover all five before the tanks run dry.`);
  addLog(log, 0, 'info', 'Gas giants and volcanic worlds are volatile: hold E in the amber scoop band to draw fuel from their bands.');
  renderLog(log, hud.logList);
  return fresh;
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (game !== null) {
    game.view.w = window.innerWidth;
    game.view.h = window.innerHeight;
  }
}
window.addEventListener('resize', resize);

function screenToWorld(sx, sy) {
  return {
    x: (sx - game.view.w / 2) / game.camera.zoom + game.camera.x,
    y: (sy - game.view.h / 2) / game.camera.zoom + game.camera.y,
  };
}

function pickPlanet(sx, sy) {
  const w = screenToWorld(sx, sy);
  let best = null;
  let bestDist = Infinity;
  for (const planet of game.system.planets) {
    const d = Math.hypot(w.x - planet.x, w.y - planet.y) - planet.radius;
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return bestDist < 60 ? best : null;
}

function spawnSparks(x, y, radius, colour, count) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 20 + Math.random() * 60;
    game.particles.push({
      x: x + Math.cos(angle) * radius * 0.7,
      y: y + Math.sin(angle) * radius * 0.7,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.9 + Math.random() * 0.7,
      maxLife: 1.4,
      colour,
      size: 1.6 + Math.random() * 1.8,
    });
  }
}

function startPlaying() {
  hideOverlay(hud);
  game.screen = SCREEN_PLAY;
  sound.wake();
}

function endGame(won) {
  game.screen = won ? SCREEN_WON : SCREEN_LOST;
  sound.setThrust(false);
  if (!won) sound.stranded();
  showEnding(hud, game);
  hud.status.textContent = won ? 'All five star relics recovered. The Reach is yours.' : 'The Kestrel is adrift with dry tanks.';
}

function flushEvents(now) {
  const events = game.events;
  for (const entry of events.log) addLog(game.log, game.time, entry.kind, entry.text);
  if (events.log.length > 0) renderLog(game.log, hud.logList);
  events.log.length = 0;
  if (events.banner !== null) {
    showBanner(hud, events.banner, now);
    hud.status.textContent = events.banner;
    events.banner = null;
  }
  if (events.sparkle !== null) {
    spawnSparks(events.sparkle.x, events.sparkle.y, events.sparkle.radius, '#f0abfc', 26);
    events.sparkle = null;
  }
  game.scoopPlanet = events.scoopPlanet;
  events.scoopPlanet = null;
}

function step(dt) {
  const keys = input.keys;
  const helm = {
    turn: (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0),
    thrust: keys.has('KeyW') || keys.has('ArrowUp'),
    brake: keys.has('KeyS') || keys.has('ArrowDown'),
  };
  game.time += dt;
  stepShip(game.ship, game.system, helm, dt, game.events);
  stepScanner(game.scanner, game.system, dt, game.events);
  stepSurvey(game.survey, game, keys.has('KeyE'), dt, game.events);

  if (game.ship.thrusting && Math.random() < 0.75) {
    const back = game.ship.angle + Math.PI;
    game.particles.push({
      x: game.ship.x + Math.cos(back) * 14,
      y: game.ship.y + Math.sin(back) * 14,
      vx: game.ship.vx + Math.cos(back) * (40 + Math.random() * 30),
      vy: game.ship.vy + Math.sin(back) * (40 + Math.random() * 30),
      life: 0.4 + Math.random() * 0.3,
      maxLife: 0.6,
      colour: '#fbbf24',
      size: 1.4 + Math.random() * 1.4,
    });
  }
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);

  // The camera rides a little behind the ship; the helm wheel breathes the zoom.
  game.camera.x += (game.ship.x - game.camera.x) * Math.min(1, dt * 4);
  game.camera.y += (game.ship.y - game.camera.y) * Math.min(1, dt * 4);
  const wantedZoom = game.camera.zoomTarget ?? 1;
  game.camera.zoom += (wantedZoom - game.camera.zoom) * Math.min(1, dt * 5);

  if (game.ship.relics >= WORLD.relicCount) endGame(true);
  else if (game.ship.flameout > 12) endGame(false);
}

function handleCommands() {
  const { keys, mouse } = input;
  if (game.screen === SCREEN_TITLE || game.screen === SCREEN_WON || game.screen === SCREEN_LOST) {
    if (input.wasPressed('Enter') || mouse.clicked !== null) {
      if (game.screen !== SCREEN_TITLE) game = newGame(game.seed + 1);
      startPlaying();
    }
    input.endFrame();
    return;
  }
  if (input.wasPressed('KeyM') || input.wasPressed('Tab') || input.wasPressed('Escape')) {
    game.mapOpen = !game.mapOpen && !input.wasPressed('Escape');
    if (input.wasPressed('Escape')) game.mapOpen = false;
  }
  if (mouse.wheel !== 0) {
    const current = game.camera.zoomTarget ?? game.camera.zoom;
    game.camera.zoomTarget = Math.min(1.7, Math.max(0.5, current - mouse.wheel * 0.12));
  }
  if (mouse.rightClicked || input.wasPressed('Space')) {
    firePing(game.scanner, game.ship, game.events);
  }
  if (input.wasPressed('KeyB')) emergencyRefit(game, game.events);
  if (mouse.clicked !== null) {
    const picked = pickPlanet(mouse.clicked.x, mouse.clicked.y);
    if (picked !== null) {
      game.target = picked;
      sound.wake();
    }
  }
  input.endFrame();
}

let lastStamp = performance.now();
function frame(stamp) {
  const now = stamp / 1000;
  const dt = Math.min(0.033, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  if (game.screen === SCREEN_PLAY && !game.frozen && !game.mapOpen) step(dt);
  else if (game.screen === SCREEN_TITLE && !game.frozen) {
    // The title's slow patrol around the star, so the map behind the card lives.
    game.camera.x = game.system.star.x + Math.cos(now * 0.05) * 300;
    game.camera.y = game.system.star.y + Math.sin(now * 0.05) * 300;
  }
  if (game.mapOpen) game.prompt = null;
  else game.prompt = computePrompt(game);
  handleCommands();
  flushEvents(now);
  drawScene(ctx, game);
  updateHud(hud, game, now);
  requestAnimationFrame(frame);
}

game = newGame(baseSeed);
resize();
if (shotName !== null) {
  game.frozen = true;
  stageShot(shotName, game, hud);
  renderLog(game.log, hud.logList);
  if (game.sparkleAt !== null) spawnSparks(game.sparkleAt.x, game.sparkleAt.y, game.sparkleAt.radius, '#f0abfc', 30);
  if (game.screen === SCREEN_TITLE) showTitle(hud);
  else hideOverlay(hud);
} else {
  showTitle(hud);
}
requestAnimationFrame(frame);
