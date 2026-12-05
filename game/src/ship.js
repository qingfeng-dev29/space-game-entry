// Kestrel Drift — the skiff herself: where she is, how she drifts, and what
// flying her costs. Thrust is a burn you can see; drift is free and forever;
// the helm answers A/D or the arrow keys, the drive W, the retros S.

import { SHIP, ECONOMY, WORLD } from './config.js';
import { bounceOff, clamp, direction } from './physics.js';
import { sound } from './audio.js';

export function createShip(system) {
  const startAngle = -Math.PI / 2;
  return {
    x: system.star.x + Math.cos(startAngle) * 330,
    y: system.star.y + Math.sin(startAngle) * 330,
    vx: 26, // a gentle opening drift, so the first frame already moves
    vy: 0,
    angle: 0,
    fuel: SHIP.startFuel,
    samples: 0,
    relics: 0,
    thrusting: false,
    braking: false,
    flame: 0, // 0..1, how hard the drive burns this frame, for the render
    flameout: 0, // seconds spent dead in space with empty tanks
  };
}

export const shipSpeed = (ship) => Math.hypot(ship.vx, ship.vy);

/**
 * Advance the ship one step. `helm` is {turn: -1|0|1, thrust, brake} read
 * from the keys; `events` collects what the step caused (hazard warnings,
 * bounces) for the log. Returns nothing; the ship is mutated in place.
 */
export function stepShip(ship, system, helm, dt, events) {
  if (helm.turn !== 0) ship.angle += helm.turn * SHIP.turnRate * dt;

  ship.thrusting = helm.thrust && ship.fuel > 0;
  ship.braking = helm.brake && ship.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(ship.angle) * SHIP.thrustAccel * dt;
    ship.fuel -= ECONOMY.thrustBurn * dt;
  }
  if (ship.braking) {
    const speed = shipSpeed(ship);
    if (speed > 1) {
      const cut = Math.min(speed, SHIP.brakeAccel * dt);
      ship.vx -= (ship.vx / speed) * cut;
      ship.vy -= (ship.vy / speed) * cut;
      ship.fuel -= ECONOMY.brakeBurn * dt;
    }
  }
  ship.flame += ((ship.thrusting ? 1 : 0) - ship.flame) * Math.min(1, dt * 10);
  sound.setThrust(ship.thrusting);

  // Staying alive costs a trickle; that trickle is the mission clock's teeth.
  if (ship.fuel > 0) ship.fuel -= ECONOMY.lifeSupport * dt;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = clamp(ship.x, SHIP.radius, WORLD.size - SHIP.radius);
  ship.y = clamp(ship.y, SHIP.radius, WORLD.size - SHIP.radius);

  // The star cooks and shoves; its surface ends the argument entirely.
  const starGap = Math.hypot(ship.x - system.star.x, ship.y - system.star.y);
  if (starGap < WORLD.starHeatRadius) {
    if (ship.fuel > 0) ship.fuel -= ECONOMY.starHeatBurn * dt;
    const away = direction(system.star.x, system.star.y, ship.x, ship.y);
    ship.vx += away.x * 90 * dt;
    ship.vy += away.y * 90 * dt;
    if (!events.starWarned) {
      events.starWarned = true;
      events.log.push({ kind: 'warn', text: 'Too close to Vessikar: the heat is cooking off fuel. Veer away.' });
      sound.warn();
    }
  }
  if (bounceOff(ship, system.star, SHIP.radius)) {
    events.log.push({ kind: 'warn', text: 'The Kestrel kissed the corona and bounced clear, shaken.' });
    sound.thud();
  }

  // Planets: soft surfaces, and two kinds of unwelcome weather.
  for (const planet of system.planets) {
    if (bounceOff(ship, planet, SHIP.radius)) {
      events.log.push({ kind: 'warn', text: `Bounced off ${planet.name}'s upper atmosphere. Mind the drift.` });
      sound.thud();
    }
    const gap = Math.hypot(ship.x - planet.x, ship.y - planet.y) - planet.radius;
    if (planet.hazard === 'radiation' && gap < 150 && ship.fuel > 0) {
      ship.fuel -= ECONOMY.radiationBurn * dt;
      if (!planet.warnedHazard) {
        planet.warnedHazard = true;
        events.log.push({ kind: 'warn', text: `${planet.name}'s radiation halo is leaking coolant — fuel is draining while you work.` });
        sound.warn();
      }
    }
    if (planet.hazard === 'storms' && gap < 175) {
      events.stormGust = (events.stormGust ?? 0) + dt;
      if (events.stormGust > 0.65) {
        events.stormGust = 0;
        const away = direction(planet.x, planet.y, ship.x, ship.y);
        const side = Math.random() > 0.5 ? 1 : -1;
        ship.vx += (away.x + -away.y * side * 0.7) * 34;
        ship.vy += (away.y + away.x * side * 0.7) * 34;
        if (!planet.warnedHazard) {
          planet.warnedHazard = true;
          events.log.push({ kind: 'warn', text: `${planet.name}'s storm belts are shoving the ship around. Hold your line.` });
          sound.warn();
        }
      }
    }
  }

  ship.fuel = clamp(ship.fuel, 0, SHIP.maxFuel);
  if (ship.fuel <= 0) ship.flameout += dt;
  else ship.flameout = 0;
}
