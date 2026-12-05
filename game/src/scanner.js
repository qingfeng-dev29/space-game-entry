// Kestrel Drift — the active scanner: one ping, paid for in fuel, buys the
// truth about the neighbourhood. A world the ring washes over is charted
// (level 1); a world the ring passes close by gives up its deep signature
// (level 2), which is how vaults are found before a single survey is flown.

import { SCAN, ECONOMY } from './config.js';
import { dist } from './physics.js';
import { sound } from './audio.js';

export function createScanner() {
  return { pingAge: Infinity, pingX: 0, pingY: 0 }; // age past the duration = no ping in flight
}

/** Fire a ping from the ship, if the tanks can pay for it. Returns success. */
export function firePing(scanner, ship, events) {
  if (scanner.pingAge < SCAN.pingSeconds || ship.fuel < ECONOMY.scanCost) return false;
  ship.fuel -= ECONOMY.scanCost;
  scanner.pingAge = 0;
  scanner.pingX = ship.x;
  scanner.pingY = ship.y;
  sound.scan();
  events.log.push({ kind: 'info', text: 'Scanner ping away. Listening for the Reach to answer.' });
  return true;
}

export const pingRadiusNow = (scanner) =>
  scanner.pingAge >= SCAN.pingSeconds ? 0 : (scanner.pingAge / SCAN.pingSeconds) * SCAN.pingRadius;

/**
 * Advance the ping; any world the expanding ring reaches is read at the level
 * the range earns. New readings are announced, because a scan that answers is
 * half the game.
 */
export function stepScanner(scanner, system, dt, events) {
  if (scanner.pingAge >= SCAN.pingSeconds) return;
  const before = pingRadiusNow(scanner);
  scanner.pingAge += dt;
  const after = pingRadiusNow(scanner);
  for (const planet of system.planets) {
    const d = dist(scanner.pingX, scanner.pingY, planet.x, planet.y);
    if (d > after || d <= before) continue;
    const level = d <= SCAN.deepRange + planet.radius ? 2 : 1;
    if (level > planet.scanLevel) {
      planet.scanLevel = level;
      if (level === 2 && planet.hasRelic && !planet.relicFound) {
        events.log.push({ kind: 'relic', text: `Deep scan of ${planet.name}: a vault signature sleeps below. Survey it to open the vault.` });
      } else if (level === 2) {
        events.log.push({ kind: 'info', text: `Deep scan of ${planet.name}: charted, and no vault sleeps there.` });
      } else {
        events.log.push({ kind: 'info', text: `Ping return: ${planet.name} charted. Its panel holds what the ring could read.` });
      }
      events.banner = null;
    }
  }
}

/** The world the pilot most likely means: the tracked one, else the nearest charted one. */
export function nearestPlanet(system, x, y, maxDist) {
  let best = null;
  let bestDist = maxDist;
  for (const planet of system.planets) {
    const d = dist(x, y, planet.x, planet.y) - planet.radius;
    if (d < bestDist) {
      bestDist = d;
      best = planet;
    }
  }
  return best;
}
