// Kestrel Drift — the screenshot scenes behind ?shot=title|flight|survey|map.
// Each scene arranges a real game in progress (the same state the rules
// themselves produce: charted worlds, a log with entries, a survey under
// way) and freezes the physics, so the frame the maker captures is a frame
// the game itself renders. shots.json names the four captures.

import { addLog } from './log.js';
import { surveyFinding } from './discoveries.js';
import { showBanner } from './hud.js';

function chartPlanet(game, planet, level, surveyed) {
  planet.scanLevel = level;
  if (surveyed) {
    planet.surveyed = true;
    game.ship.samples += planet.yieldSamples;
    addLog(game.log, game.time, 'good', surveyFinding(game.rng, planet));
  }
}

/** The title scene: the Reach from above the star, the brief in the log. */
function stageTitle(game) {
  game.screen = 'title';
  game.camera.x = game.system.star.x - 260;
  game.camera.y = game.system.star.y + 120;
  game.camera.zoom = 0.62;
}

/** Mid-flight: a burn toward a deep-scanned world, the ping still travelling. */
function stageFlight(game) {
  const { system, ship } = game;
  const host = system.planets[4];
  const neighbour = system.planets[2]; // a plain world, already surveyed on the way out
  chartPlanet(game, neighbour, 1, true);
  host.scanLevel = 2;
  addLog(game.log, game.time, 'relic', `Deep scan of ${host.name}: a vault signature sleeps below. Survey it to open the vault.`);
  ship.x = host.x - host.radius - 330;
  ship.y = host.y + 150;
  ship.vx = 66;
  ship.vy = -22;
  ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.flame = 1;
  ship.thrusting = true;
  ship.fuel = 78;
  game.target = host;
  game.scanner.pingAge = 0.5;
  game.scanner.pingX = ship.x - 120;
  game.scanner.pingY = ship.y + 40;
  game.camera.x = ship.x + 130;
  game.camera.y = ship.y - 30;
  game.camera.zoom = 1.05;
  game.screen = 'play';
}

/** The discovery moment: a vault just opened, the log telling the story. */
function stageSurvey(game, hud) {
  const { system, ship } = game;
  const relicHosts = system.planets.filter((p) => p.hasRelic);
  const first = relicHosts[0];
  const second = relicHosts[1];
  const plain = system.planets.find((p) => !p.hasRelic && p.id > 2);
  chartPlanet(game, plain, 2, true);
  // Two vaults already stand open; the second's survey has just completed.
  for (const host of [first, second]) {
    host.scanLevel = 2;
    host.surveyed = true;
    host.relicFound = true;
    ship.samples += host.yieldSamples;
  }
  ship.relics = 2;
  addLog(game.log, game.time, 'relic', `${first.name}: the vault opens. A star relic of the Vanished Cartographers, cold and perfect. Relic 1 of 5 aboard.`);
  addLog(game.log, game.time, 'relic', `${second.name}: the vault opens. A star relic of the Vanished Cartographers, cold and perfect. Relic 2 of 5 aboard.`);
  addLog(game.log, game.time, 'good', surveyFinding(game.rng, second));
  ship.x = second.x + second.radius + 74;
  ship.y = second.y - 30;
  ship.vx = 9;
  ship.vy = 14;
  ship.angle = 0.6;
  ship.fuel = 57;
  game.target = second;
  game.sparkleAt = { x: second.x, y: second.y, radius: second.radius };
  game.camera.x = ship.x - 60;
  game.camera.y = ship.y;
  game.camera.zoom = 1.1;
  game.screen = 'play';
  showBanner(hud, 'STAR RELIC RECOVERED · 2 OF 5', performance.now() / 1000);
}

/** The star map open over a half-charted Reach. */
function stageMap(game) {
  const { system, ship } = game;
  system.planets.forEach((planet, i) => {
    if (i % 3 === 0) chartPlanet(game, planet, 2, i % 2 === 0);
    else if (i % 3 === 1) planet.scanLevel = 1;
  });
  ship.x = system.star.x + 900;
  ship.y = system.star.y - 500;
  ship.fuel = 64;
  game.mapOpen = true;
  game.screen = 'play';
}

/** Set `game` to the named scene; returns nothing, the loop draws it frozen. */
export function stageShot(name, game, hud) {
  if (name === 'flight') stageFlight(game);
  else if (name === 'survey') stageSurvey(game, hud);
  else if (name === 'map') stageMap(game);
  else stageTitle(game);
}
