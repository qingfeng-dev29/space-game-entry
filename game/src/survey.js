// Kestrel Drift — close work at a world: holding the orbit ring to survey,
// holding the scoop band to draw fuel from a volatile world, and the
// emergency refit that burns cargo for fuel. Each is a verb with a price,
// which is what makes the route between them a decision.

import { SURVEY, ECONOMY, WORLD, SHIP } from './config.js';
import { dist } from './physics.js';
import { shipSpeed } from './ship.js';
import { surveyFinding, relicHint } from './discoveries.js';
import { sound } from './audio.js';

export function createSurvey() {
  return { planet: null, progress: 0, scooping: false };
}

const gapTo = (ship, planet) => dist(ship.x, ship.y, planet.x, planet.y) - planet.radius;

/** Is the ship inside `planet`'s survey ring and slow enough to work? */
export function inSurveyRing(ship, planet) {
  const gap = gapTo(ship, planet);
  return gap > 8 && gap < SURVEY.ringPadding + 40 && shipSpeed(ship) < SHIP.surveySpeedMax;
}

/** Is the ship inside the scoop band of a volatile world? */
export function inScoopBand(ship, planet) {
  if (!planet.scoopable || planet.scoopLeft <= 0) return false;
  const gap = gapTo(ship, planet);
  return gap > SURVEY.scoopInner && gap < SURVEY.scoopOuter;
}

/**
 * Advance close work one step. `wantsScoop` is the E key held. Discoveries
 * resolve here: a completed survey pays its samples, opens its vault if it
 * holds one, and writes the log entry the expedition is remembered by.
 */
export function stepSurvey(survey, game, wantsScoop, dt, events) {
  const { ship, system, rng } = game;
  survey.scooping = false;

  // Scooping first: it is the only way back from an empty tank.
  let scooped = false;
  for (const planet of system.planets) {
    if (!inScoopBand(ship, planet)) continue;
    if (wantsScoop && planet.scoopLeft > 0 && ship.fuel < SHIP.maxFuel) {
      const drawn = Math.min(ECONOMY.scoopRate * dt, planet.scoopLeft, SHIP.maxFuel - ship.fuel);
      ship.fuel += drawn;
      planet.scoopLeft -= drawn;
      survey.scooping = true;
      scooped = true;
      events.scoopPlanet = planet;
      if (Math.random() < dt * 2) sound.scoop();
    }
    break;
  }
  if (scooped) {
    survey.progress = 0;
    survey.planet = null;
    return;
  }

  // Surveying: hold the ring, hold your nerve, keep the speed down.
  let target = null;
  for (const planet of system.planets) {
    if (!planet.surveyed && inSurveyRing(ship, planet)) {
      target = planet;
      break;
    }
  }
  if (target === null) {
    survey.planet = null;
    survey.progress = 0;
    return;
  }
  if (survey.planet !== target) {
    survey.planet = target;
    survey.progress = 0;
  }
  survey.progress += dt / SURVEY.seconds;
  if (survey.progress < 1) return;

  // Survey complete: the discovery lands.
  target.surveyed = true;
  ship.samples += target.yieldSamples;
  survey.progress = 0;
  survey.planet = null;
  sound.surveyed();
  events.sparkle = { x: target.x, y: target.y, radius: target.radius };
  if (target.hasRelic && !target.relicFound) {
    target.relicFound = true;
    ship.relics += 1;
    sound.relic();
    events.banner = `STAR RELIC RECOVERED · ${ship.relics} OF ${WORLD.relicCount}`;
    events.log.push({ kind: 'relic', text: `${target.name}: the vault opens. A star relic of the Vanished Cartographers, cold and perfect. Relic ${ship.relics} of ${WORLD.relicCount} aboard.` });
    events.log.push({ kind: 'good', text: surveyFinding(rng, target) });
    events.log.push({ kind: 'good', text: relicHint(system, rng) });
  } else {
    events.banner = `SURVEY COMPLETE · ${target.name.toUpperCase()}`;
    events.log.push({ kind: 'good', text: surveyFinding(rng, target) });
  }
  if (system.planets.every((p) => p.surveyed)) {
    events.log.push({ kind: 'good', text: 'The whole Reach is charted. Whatever else happens, the map alone is worth the voyage.' });
  }
}

/** The emergency refit: burn 4 samples for 10 fuel, anywhere, at a bad rate. */
export function emergencyRefit(game, events) {
  const { ship } = game;
  if (ship.samples < ECONOMY.refitCost || ship.fuel > SHIP.maxFuel - ECONOMY.refitGain) return false;
  ship.samples -= ECONOMY.refitCost;
  ship.fuel = Math.min(SHIP.maxFuel, ship.fuel + ECONOMY.refitGain);
  events.log.push({ kind: 'warn', text: `Emergency refit: burned ${ECONOMY.refitCost} samples in the drive for +${ECONOMY.refitGain} fuel. A poor trade, gladly made.` });
  sound.warn();
  return true;
}
