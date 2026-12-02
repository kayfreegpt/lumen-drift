// Shared helpers: a small seeded random generator and number helpers.
// Every random choice in the game flows through one Rng so a fixed seed
// replays the same field (used by the screenshot mode).
// Classic script: everything lives on the shared Lumen namespace.

var Lumen = window.Lumen || (window.Lumen = {});

Lumen.mulberry32 = function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

Lumen.clamp = function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
};

Lumen.lerp = function lerp(a, b, t) {
  return a + (b - a) * t;
};

Lumen.randRange = function randRange(rng, min, max) {
  return min + rng() * (max - min);
};

Lumen.pick = function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
};

Lumen.dist2 = function dist2(ax, ay, bx, by) {
  const dx = ax - bx;
  const dy = ay - by;
  return dx * dx + dy * dy;
};
