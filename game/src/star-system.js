// Kestrel Drift — raising the Vessikar Reach: one star, eleven worlds, each
// with a kind, a temper and a secret. Generation is seeded, so the Reach a
// screenshot shows is the Reach a pilot flies.

import { WORLD, ECONOMY } from './config.js';
import { planetName } from './random.js';

export const KIND = {
  rocky: { label: 'Rocky world', colours: ['#8a6f4d', '#5d4830', '#c2a878'], yieldBase: 8 },
  ocean: { label: 'Ocean world', colours: ['#1d6fb8', '#0d3f6e', '#7fd4ff'], yieldBase: 7 },
  desert: { label: 'Desert world', colours: ['#c98f3d', '#8a5a24', '#ecd29a'], yieldBase: 6 },
  ice: { label: 'Ice world', colours: ['#bfe6f2', '#6fa8bd', '#ffffff'], yieldBase: 6 },
  jungle: { label: 'Jungle world', colours: ['#2e7d4f', '#17452a', '#8fe0a8'], yieldBase: 9 },
  volcanic: { label: 'Volcanic world', colours: ['#59332a', '#2e1a14', '#ff7a33'], yieldBase: 10 },
  gas: { label: 'Gas giant', colours: ['#b08968', '#6f5138', '#e8cf9f'], yieldBase: 5 },
  barren: { label: 'Barren world', colours: ['#7d7d84', '#4a4a50', '#b5b5bc'], yieldBase: 5 },
};

const KIND_POOL = ['rocky', 'ocean', 'desert', 'ice', 'jungle', 'volcanic', 'gas', 'barren', 'rocky', 'ocean', 'ice'];

/**
 * Build the whole system for `rng`. Worlds are dealt in a ring around the
 * star, far enough apart that a route between neighbours is a real burn.
 * Five carry star relics (never the innermost two: the prize sits far out,
 * where the fuel maths bites), three are volatile enough to scoop fuel from,
 * and the hazards are dealt so most routes have one world to be careful of.
 */
export function generateSystem(rng) {
  const centre = WORLD.size / 2;
  const planets = [];
  const usedAngles = [];
  for (let i = 0; i < WORLD.planetCount; i += 1) {
    const orbit = 560 + (i / WORLD.planetCount) * 2350 + rng.range(-90, 90);
    let angle = rng.range(0, Math.PI * 2);
    for (let tries = 0; tries < 12 && usedAngles.some((a) => Math.abs(a - angle) < 0.42 && orbit < 2400); tries += 1) {
      angle = rng.range(0, Math.PI * 2);
    }
    usedAngles.push(angle);
    const kind = KIND_POOL[i % KIND_POOL.length];
    const radius = kind === 'gas' ? rng.range(52, 66) : rng.range(26, 46);
    planets.push({
      id: i,
      name: planetName(rng, i),
      kind,
      x: centre + Math.cos(angle) * orbit,
      y: centre + Math.sin(angle) * orbit,
      orbit,
      radius,
      yieldSamples: KIND[kind].yieldBase + rng.int(0, 6),
      hazard: 'none',
      hasRelic: false,
      relicFound: false,
      scoopable: false,
      scoopLeft: ECONOMY.scoopReserve,
      scanLevel: 0, // 0 unseen · 1 pinged · 2 deep-scanned
      surveyed: false,
      warnedHazard: false,
      seed: Math.floor(rng.next() * 1e9),
    });
  }

  // Relics: five worlds from the middle of the ring outward.
  const relicHosts = planets.slice(3).sort(() => rng.next() - 0.5).slice(0, WORLD.relicCount);
  for (const p of relicHosts) p.hasRelic = true;

  // Volatile worlds a pilot can scoop from: every gas giant, plus volcanic ones.
  for (const p of planets) if (p.kind === 'gas' || p.kind === 'volcanic') p.scoopable = true;

  // Hazards: radiation on two worlds, storms on two others (a scoop world with
  // storms is the Reach's favourite bargain: free fuel, at a price in control).
  const shuffled = [...planets].sort(() => rng.next() - 0.5);
  shuffled[0].hazard = 'radiation';
  shuffled[1].hazard = 'radiation';
  shuffled[2].hazard = 'storms';
  shuffled[3].hazard = 'storms';

  return {
    size: WORLD.size,
    star: { x: centre, y: centre, radius: WORLD.starRadius, name: 'Vessikar' },
    planets,
  };
}

/** Plain-language trait lines for the target panel, at the planet's scan level. */
export function describePlanet(planet) {
  if (planet.scanLevel === 0) return 'Uncharted. Ping it with a scan to read its kind.';
  const lines = [KIND[planet.kind].label + (planet.surveyed ? ' · surveyed' : '')];
  lines.push(`Survey yield: about ${planet.yieldSamples} samples`);
  if (planet.hazard === 'radiation') lines.push('Hazard: radiation halo — it leaks fuel while you work.');
  if (planet.hazard === 'storms') lines.push('Hazard: storm belts — expect to be shoved around.');
  if (planet.scoopable) lines.push(`Volatile: hold E in the scoop band to draw fuel (${Math.floor(planet.scoopLeft)} left).`);
  if (planet.scanLevel >= 2) {
    lines.push(planet.hasRelic ? 'Deep scan: a vault signature sleeps below. Survey it.' : 'Deep scan: no vault signature here.');
  } else {
    lines.push('Deep scan needs a ping within close range.');
  }
  return lines.join('\n');
}
