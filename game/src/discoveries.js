// Kestrel Drift — what a survey finds. Every world answers a completed survey
// with a discovery written for its kind: the log is the game's memory, and a
// good entry changes what the pilot does next (a hint is folded in whenever a
// relic still sleeps on a world the ship has already deep-scanned).

import { KIND } from './star-system.js';

const FINDINGS = {
  rocky: [
    'a basalt library of fossil tides, older than the star charts',
    'canyon strata rich in rare earths, easy to strip',
    'a seismograph garden left by a survey that never reported back',
  ],
  ocean: [
    'a warm current carrying phosphor plankton in slow rivers of light',
    'drowned ruins on the continental shelf, doors still sealed',
    'salt flats of crystallised starlight on the night shore',
  ],
  desert: [
    'glass dunes that ring, faintly, when the wind crosses them',
    'a buried water table mapped in ancient irrigation lines',
    'sun-bleached bones of something that flew between the stars',
  ],
  ice: [
    'a frozen sea with a warm, dark ocean breathing underneath',
    'methane geysers writing brief white script on the sky',
    'perfect hexagonal frost, kilometres wide, too regular to be weather',
  ],
  jungle: [
    'canopy towers that turn to follow the star, all day, in silence',
    'spore archives: a whole ecosystem keeping its own records',
    'rivers that run uphill for exactly one hour at dawn',
  ],
  volcanic: [
    'lava tubes lined with superconducting crystal',
    'a caldera that pulses on a nine-hour beat, like a slow heart',
    'obsidian spires humming with trapped storm charge',
  ],
  gas: [
    'a permanent storm with a calm eye wide enough to hide a fleet in',
    'diamond rain in the deep bands, falling forever, never landing',
    'choral winds: the bands sing at three fixed frequencies',
  ],
  barren: [
    'a crater field arranged like a message nobody has decoded',
    'regolith rich in helium ash, worth the digging',
    'one smooth black stone, warm to the touch, at the pole',
  ],
};

/** The log line a completed survey of `planet` earns, relic or no relic. */
export function surveyFinding(rng, planet) {
  const finding = rng.pick(FINDINGS[planet.kind]);
  return `${planet.name}: ${finding}. +${planet.yieldSamples} samples logged.`;
}

/** A nudge toward the next relic, given what the ship already knows. */
export function relicHint(system, rng) {
  const sleeping = system.planets.filter((p) => p.hasRelic && !p.relicFound && p.scanLevel >= 2);
  if (sleeping.length > 0) {
    const target = sleeping[0];
    return `The vault on ${target.name} is still sealed. That is the next move.`;
  }
  const unscanned = system.planets.filter((p) => p.hasRelic && !p.relicFound);
  if (unscanned.length > 0) {
    return rng.pick([
      'Cartographers’ marks suggest a vault sleeps on a world not yet deep-scanned.',
      'The relic count does not add up: somewhere out there, a vault waits for a close ping.',
    ]);
  }
  return 'Every vault in the Reach stands open. Head home famous.';
}
