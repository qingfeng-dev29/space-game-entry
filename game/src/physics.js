// Kestrel Drift — the small mathematics of drifting: distances, bearings and
// the soft collisions that keep a skiff off a planet's surface (a bounce and
// a lost moment, never an explosion: the Reach punishes fuel, not hulls).

export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

export const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Unit vector from a to b; {0,0} when they share a point. */
export function direction(ax, ay, bx, by) {
  const d = dist(ax, ay, bx, by);
  if (d === 0) return { x: 0, y: 0 };
  return { x: (bx - ax) / d, y: (by - ay) / d };
}

/** Wrap an angle to (-pi, pi] so turns always take the short way round. */
export function wrapAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/**
 * Keep the ship outside `body` (a planet or the star): if it has drifted in,
 * push it back to the surface and reflect the inward part of its velocity,
 * damped. Returns true when a bounce happened, so the caller can thud.
 */
export function bounceOff(ship, body, padding) {
  const gap = body.radius + padding;
  const d = dist(ship.x, ship.y, body.x, body.y);
  if (d >= gap || d === 0) return false;
  const away = direction(body.x, body.y, ship.x, ship.y);
  ship.x = body.x + away.x * gap;
  ship.y = body.y + away.y * gap;
  const inward = ship.vx * away.x + ship.vy * away.y;
  if (inward < 0) {
    ship.vx -= 1.6 * inward * away.x;
    ship.vy -= 1.6 * inward * away.y;
    ship.vx *= 0.72;
    ship.vy *= 0.72;
  }
  return true;
}
