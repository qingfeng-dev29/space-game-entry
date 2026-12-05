// Kestrel Drift — a seeded random source (mulberry32) so a given seed always
// raises the same Reach: screenshots stage real scenes from fixed seeds, and
// a pilot who restarts a seed meets the system they remember.

export function makeRandom(seed) {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: (list) => list[Math.floor(next() * list.length)],
    chance: (p) => next() < p,
  };
}

const NAME_HEAD = ['Ves', 'Kor', 'Tha', 'Ond', 'Mir', 'Sel', 'Aqu', 'Rho', 'Zel', 'Ith', 'Nar', 'Oss'];
const NAME_TAIL = ['ikar', 'essa', 'une', 'ath', 'oria', 'ek', 'amar', 'is', 'ondra', 'eya', 'ur', 'aine'];
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/** A planet name no chart has used: two syllables and a numeral, e.g. "Vessikar IV". */
export function planetName(rng, index) {
  return `${rng.pick(NAME_HEAD)}${rng.pick(NAME_TAIL)} ${NUMERALS[index % NUMERALS.length]}`;
}
