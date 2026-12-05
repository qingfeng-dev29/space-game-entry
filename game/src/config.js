// Kestrel Drift — every tuning number in one place: the world, the ship, the
// economy of fuel and samples that makes a route a decision.

export const WORLD = {
  size: 6400, // the Reach is a square this many units across; the star sits at its centre
  planetCount: 11,
  relicCount: 5, // star relics to recover for victory
  starRadius: 92,
  starHeatRadius: 300, // inside this ring the star cooks off fuel and shoves you outward
};

export const SHIP = {
  startFuel: 100,
  maxFuel: 120,
  thrustAccel: 150, // units per second squared, main drive
  brakeAccel: 110, // retro burn, slower but cheaper than a full turn
  turnRate: 3.4, // radians per second at the helm
  radius: 11,
  surveySpeedMax: 55, // drift faster than this and the survey rig cannot lock on
};

export const ECONOMY = {
  thrustBurn: 3.1, // fuel per second at full thrust
  brakeBurn: 1.9,
  lifeSupport: 0.11, // fuel per second just staying alive out here; time is a cost
  scanCost: 1.5, // one active ping
  radiationBurn: 1.35, // extra fuel per second inside a radiation planet's halo
  starHeatBurn: 2.6, // extra fuel per second inside the star's heat ring
  scoopRate: 6.5, // fuel per second drawn from a volatile world
  scoopReserve: 65, // fuel each volatile world holds before it runs dry
  refitCost: 4, // samples per +10 fuel in an emergency burn of cargo (hold B)
  refitGain: 10,
};

export const SCAN = {
  pingRadius: 760, // how far an active ping reaches
  pingSeconds: 1.15, // how long the ring takes to get there
  deepRange: 300, // a ping passing this close reads a world's deep signature
  passiveRange: 430, // uncharted worlds show as grey blips inside this range
};

export const SURVEY = {
  seconds: 3.5, // holding the orbit ring this long completes a survey
  ringPadding: 95, // the survey ring sits this far above a world's surface
  scoopInner: 34, // scoop band: between surface+this and surface+SCOOP_OUTER
  scoopOuter: 165,
};
