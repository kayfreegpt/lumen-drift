// Entities: the player moth, the glowing spores it gathers, the gloom
// orbs it dodges, and the golden spore of a surge. Factories only build
// plain objects; the Game owns movement, collisions and waves.

var Lumen = window.Lumen || (window.Lumen = {});

Lumen.FIELD = { w: 1280, h: 720 };

Lumen.createPlayer = function createPlayer() {
  return {
    x: Lumen.FIELD.w / 2,
    y: Lumen.FIELD.h * 0.72,
    vx: 0,
    vy: 0,
    r: 15,
    invuln: 0,
    trail: [],
  };
};

Lumen.createSpore = function createSpore(rng, wave, golden) {
  const goldenSpore = golden === true;
  return {
    kind: goldenSpore ? 'golden' : 'spore',
    x: Lumen.randRange(rng, 30, Lumen.FIELD.w - 30),
    y: goldenSpore ? -30 : Lumen.randRange(rng, -60, -12),
    r: goldenSpore ? 13 : Lumen.randRange(rng, 6, 9),
    vy: goldenSpore ? 55 : Lumen.randRange(rng, 42, 62) + wave * 3,
    sway: Lumen.randRange(rng, 0.4, 1.1),
    phase: Lumen.randRange(rng, 0, Math.PI * 2),
    hue: goldenSpore ? 46 : pickSporeHue(rng),
    value: goldenSpore ? 500 : 10,
    born: 0,
  };
};

function pickSporeHue(rng) {
  const hues = [150, 190, 280, 320, 95];
  return hues[Math.floor(rng() * hues.length)];
}

Lumen.createOrb = function createOrb(rng, wave, type) {
  const kind = type || 'drifter';
  const base = {
    kind,
    x: Lumen.randRange(rng, 40, Lumen.FIELD.w - 40),
    y: Lumen.randRange(rng, -80, -24),
    r: 16,
    vy: Lumen.randRange(rng, 70, 110) + wave * 6,
    vx: 0,
    phase: Lumen.randRange(rng, 0, Math.PI * 2),
    splitAt: 0,
    born: 0,
  };
  if (kind === 'hunter') {
    base.r = 15;
    base.vy = Lumen.randRange(rng, 55, 80) + wave * 4;
    base.steer = 0.35 + wave * 0.03;
  } else if (kind === 'splitter') {
    base.r = 21;
    base.vy = Lumen.randRange(rng, 48, 70) + wave * 3;
    base.splitAt = 1.1;
  } else if (kind === 'sweeper') {
    base.y = Lumen.randRange(rng, 90, Lumen.FIELD.h - 160);
    base.x = rng() < 0.5 ? -30 : Lumen.FIELD.w + 30;
    base.vx = (base.x < 0 ? 1 : -1) * Lumen.randRange(rng, 190, 260) + wave * 8;
    base.vy = 0;
    base.r = 14;
  }
  return base;
};

Lumen.splitOrb = function splitOrb(orb) {
  const kids = [];
  for (let i = 0; i < 2; i++) {
    kids.push({
      kind: 'mote',
      x: orb.x + (i === 0 ? -14 : 14),
      y: orb.y,
      r: 9,
      vy: orb.vy * 1.25,
      vx: i === 0 ? -55 : 55,
      phase: orb.phase,
      splitAt: 0,
      born: 0,
    });
  }
  return kids;
};

Lumen.clampToField = function clampToField(e) {
  e.x = Lumen.clamp(e.x, 18, Lumen.FIELD.w - 18);
  e.y = Lumen.clamp(e.y, 18, Lumen.FIELD.h - 18);
};
