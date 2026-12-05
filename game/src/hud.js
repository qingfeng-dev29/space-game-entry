// Kestrel Drift — the cockpit glass: fuel, samples, relics and time as DOM
// readouts over the canvas, the target panel, the context prompt along the
// bottom, the banner a discovery earns, and the title and ending cards.

import { WORLD, SHIP } from './config.js';
import { describePlanet } from './star-system.js';
import { formatTime } from './log.js';
import { shipSpeed } from './ship.js';
import { inSurveyRing, inScoopBand } from './survey.js';

export function grabHud() {
  const byId = (id) => document.getElementById(id);
  return {
    fuelFill: byId('fuel-fill'),
    fuelNum: byId('fuel-num'),
    samples: byId('samples-num'),
    relics: byId('relics-num'),
    charted: byId('charted-num'),
    time: byId('time-num'),
    speed: byId('speed-num'),
    targetName: byId('target-name'),
    targetInfo: byId('target-info'),
    logList: byId('log-list'),
    banner: byId('banner'),
    prompt: byId('prompt'),
    overlay: byId('overlay'),
    overlayTitle: byId('overlay-title'),
    overlayBody: byId('overlay-body'),
    overlayAction: byId('overlay-action'),
    status: byId('status'),
    bannerUntil: 0,
  };
}

/** Show a banner line for a few seconds (a relic, a completed survey). */
export function showBanner(hud, text, now) {
  hud.banner.textContent = text;
  hud.banner.style.opacity = '1';
  hud.bannerUntil = now + 3.2;
}

/** Refresh every readout from the game state; cheap enough to run per frame. */
export function updateHud(hud, game, now) {
  const { ship, system } = game;
  const fuel = Math.max(0, Math.floor(ship.fuel));
  hud.fuelNum.textContent = String(fuel);
  hud.fuelFill.style.width = `${Math.min(100, (ship.fuel / SHIP.maxFuel) * 100)}%`;
  hud.fuelFill.className = ship.fuel < 18 ? 'critical' : ship.fuel < 38 ? 'low' : '';
  hud.samples.textContent = String(ship.samples);
  hud.relics.textContent = `${ship.relics} / ${WORLD.relicCount}`;
  hud.charted.textContent = `${system.planets.filter((p) => p.surveyed).length} / ${system.planets.length}`;
  hud.time.textContent = formatTime(game.time);
  hud.speed.textContent = String(Math.round(shipSpeed(ship)));

  if (hud.bannerUntil < now) hud.banner.style.opacity = '0';

  const target = game.target;
  if (target === null) {
    hud.targetName.textContent = '— no target —';
    hud.targetInfo.textContent = 'Click a planet to track it.\nSpace or right-click: scan ping.';
  } else {
    const d = Math.max(0, Math.round(Math.hypot(ship.x - target.x, ship.y - target.y) - target.radius));
    hud.targetName.textContent = `${target.scanLevel === 0 ? 'UNCHARTED WORLD' : target.name} · ${d}u`;
    hud.targetInfo.textContent = describePlanet(target);
  }

  hud.prompt.textContent = game.prompt ?? '';
  hud.prompt.className = game.prompt ? 'on' : '';
}

/** The one line of advice the bottom of the screen owes the pilot right now. */
export function computePrompt(game) {
  const { ship, system, survey } = game;
  if (game.screen !== 'play') return null;
  if (ship.fuel <= 0) return 'TANKS DRY — drift into a volatile world’s scoop band, or hold B to burn samples for fuel';
  for (const planet of system.planets) {
    if (inScoopBand(ship, planet)) return `Hold E — scoop fuel from ${planet.name} (${Math.floor(planet.scoopLeft)} left in its bands)`;
  }
  if (survey.planet !== null) return `Surveying ${survey.planet.name} — hold the ring… ${Math.floor(survey.progress * 100)}%`;
  for (const planet of system.planets) {
    if (!planet.surveyed && planet.scanLevel > 0 && inSurveyRing(ship, planet)) return `In the survey ring of ${planet.name} — stay slow, stay close`;
  }
  const uncharted = system.planets.some((p) => p.scanLevel === 0);
  if (uncharted) return 'W/S thrust · A/D helm · Space scan ping · M star map · click a world to track it';
  return 'M star map · E scoop at a volatile world · B burn samples for fuel';
}

const TITLE_BODY = `The Vanished Cartographers left five star relics sleeping in vaults
across the Vessikar Reach. You have one skiff, one tank of fuel,
and a scanner that lies about nothing.

Fly with W A S D or the arrow keys. Ping with Space.
Survey worlds by holding their orbit ring, slow and close.
Scoop fuel from gas giants and volcanic worlds (hold E) —
it costs samples to burn cargo instead (B), and time itself
burns fuel, so every route is a wager.`;

export function showTitle(hud) {
  hud.overlay.classList.remove('hidden');
  hud.overlayTitle.textContent = 'KESTREL DRIFT';
  hud.overlayBody.textContent = TITLE_BODY;
  hud.overlayAction.textContent = 'CLICK OR PRESS ENTER TO LAUNCH';
}

export function showEnding(hud, game) {
  const { ship, system } = game;
  const charted = system.planets.filter((p) => p.surveyed).length;
  hud.overlay.classList.remove('hidden');
  if (game.screen === 'won') {
    hud.overlayTitle.textContent = 'THE REACH IS YOURS';
    hud.overlayBody.textContent =
      `All five star relics are aboard the Kestrel.\n` +
      `Time ${formatTime(game.time)} · Fuel left ${Math.floor(ship.fuel)} · Samples ${ship.samples} · Worlds charted ${charted} of ${system.planets.length}.\n` +
      `The Cartographers are gone, but their map is finished — by you.`;
  } else {
    hud.overlayTitle.textContent = 'ADRIFT';
    hud.overlayBody.textContent =
      `The tanks are dry and the Reach keeps the Kestrel.\n` +
      `Relics recovered ${ship.relics} of ${WORLD.relicCount} · Samples ${ship.samples} · Worlds charted ${charted} of ${system.planets.length} · Time ${formatTime(game.time)}.\n` +
      `The next skiff will read your log and fly a thriftier route.`;
  }
  hud.overlayAction.textContent = 'CLICK OR PRESS ENTER TO FLY AGAIN';
}

export function hideOverlay(hud) {
  hud.overlay.classList.add('hidden');
}
