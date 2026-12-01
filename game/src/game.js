// Game: the state machine, the loop's update step, collisions, waves,
// combo and scoring. Rendering lives in render.js; the HUD is a small
// interface the Game calls so the DOM stays out of the simulation.

var Lumen = window.Lumen || (window.Lumen = {});

const COMBO_WINDOW = 1.2;
const COMBO_MAX = 8;
const PLAYER_SPEED = 430;

Lumen.Game = class Game {
  constructor(hud, sound, seed) {
    this.hud = hud;
    this.sound = sound;
    this.rng = Lumen.mulberry32(seed === undefined ? (Date.now() % 2147483647) : seed);
    this.state = 'title';
    this.time = 0;
    this.reset();
  }

  reset() {
    this.player = Lumen.createPlayer();
    this.spores = [];
    this.orbs = [];
    this.texts = [];
    this.score = 0;
    this.lives = 3;
    this.wave = 1;
    this.combo = 1;
    this.comboTimer = 0;
    this.lastCollect = -10;
    this.waveCollected = 0;
    this.waveQuota = 12;
    this.sporeTimer = 0.4;
    this.orbTimer = 1.6;
    this.shake = 0;
    this.dashCd = 0;
    this.dashT = 0;
    this.sporesCollected = 0;
    this.maxCombo = 1;
    this.nearMisses = 0;
    this.hud.setScore(0);
    this.hud.setLives(3);
    this.hud.setWave(1);
    this.hud.setCombo(1);
  }

  start() {
    this.reset();
    this.state = 'playing';
    this.hud.showTitle(false);
    this.hud.showGameOver(false, null);
    this.hud.banner('WAVE 1', 'gather the light');
    this.sound.click();
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.hud.showPause(true);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.hud.showPause(false);
    }
  }

  toGameOver() {
    this.state = 'gameover';
    this.sound.gameOver();
    this.hud.showGameOver(true, {
      score: this.score,
      wave: this.wave,
      maxCombo: this.maxCombo,
      spores: this.sporesCollected,
      nearMisses: this.nearMisses,
    });
  }

  dash(input) {
    if (this.dashCd > 0 || this.state !== 'playing') return;
    const ax = input.axis();
    let dx = ax.x;
    let dy = ax.y;
    if (dx === 0 && dy === 0) {
      if (input.mouseActive) {
        dx = input.mouseX - this.player.x;
        dy = input.mouseY - this.player.y;
      } else {
        dy = -1;
      }
    }
    const len = Math.hypot(dx, dy) || 1;
    this.player.vx = (dx / len) * 920;
    this.player.vy = (dy / len) * 920;
    this.dashT = 0.18;
    this.dashCd = 1.5;
    this.player.invuln = Math.max(this.player.invuln, 0.3);
    this.sound.click();
  }

  update(dt, input) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    if (this.state === 'title') {
      this.updateAmbient(dt);
      return;
    }
    if (this.state !== 'playing') return;

    const p = this.player;
    if (this.dashCd > 0) this.dashCd -= dt;
    if (this.dashT > 0) {
      this.dashT -= dt;
    } else {
      const ax = input.axis();
      if (ax.x !== 0 || ax.y !== 0) {
        p.vx = ax.x * PLAYER_SPEED;
        p.vy = ax.y * PLAYER_SPEED;
        if (ax.x !== 0 && ax.y !== 0) {
          p.vx *= 0.7071;
          p.vy *= 0.7071;
        }
      } else if (input.mouseActive) {
        const tx = input.mouseX - p.x;
        const ty = input.mouseY - p.y;
        p.vx = tx * 14;
        p.vy = ty * 14;
        const sp = Math.hypot(p.vx, p.vy);
        if (sp > PLAYER_SPEED * 1.15) {
          p.vx = (p.vx / sp) * PLAYER_SPEED * 1.15;
          p.vy = (p.vy / sp) * PLAYER_SPEED * 1.15;
        }
      } else {
        p.vx *= 0.8;
        p.vy *= 0.8;
      }
    }
    p.x = Lumen.clamp(p.x + p.vx * dt, 18, Lumen.FIELD.w - 18);
    p.y = Lumen.clamp(p.y + p.vy * dt, 18, Lumen.FIELD.h - 18);
    if (p.invuln > 0) p.invuln -= dt;
    p.trail.push({ x: p.x, y: p.y, life: 0.35 });
    if (p.trail.length > 26) p.trail.shift();
    for (const t of p.trail) t.life -= dt;
    p.trail = p.trail.filter((t) => t.life > 0);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 26);

    this.spawn(dt);
    this.updateSpores(dt);
    this.updateOrbs(dt);
    this.updateTexts(dt);
    this.collide();
  }

  updateAmbient(dt) {
    this.sporeTimer -= dt;
    if (this.sporeTimer <= 0 && this.spores.length < 14) {
      this.spores.push(Lumen.createSpore(this.rng, 1, false));
      this.sporeTimer = 0.5;
    }
    for (const s of this.spores) {
      s.y += s.vy * dt;
      s.x += Math.sin(this.time * s.sway + s.phase) * 22 * dt;
    }
    this.spores = this.spores.filter((s) => s.y < Lumen.FIELD.h + 30);
  }

  spawn(dt) {
    this.sporeTimer -= dt;
    if (this.sporeTimer <= 0) {
      this.spores.push(Lumen.createSpore(this.rng, this.wave, false));
      this.sporeTimer = Math.max(0.3, 0.62 - this.wave * 0.02);
    }
    this.orbTimer -= dt;
    if (this.orbTimer <= 0) {
      this.orbs.push(this.pickOrb());
      const interval = Lumen.clamp(2.3 - this.wave * 0.16, 0.55, 2.3);
      this.orbTimer = interval * Lumen.randRange(this.rng, 0.75, 1.25);
    }
  }

  pickOrb() {
    const roll = this.rng();
    if (this.wave >= 4 && roll < 0.18) return Lumen.createOrb(this.rng, this.wave, 'sweeper');
    if (this.wave >= 3 && roll < 0.38) return Lumen.createOrb(this.rng, this.wave, 'splitter');
    if (this.wave >= 2 && roll < 0.62) return Lumen.createOrb(this.rng, this.wave, 'hunter');
    return Lumen.createOrb(this.rng, this.wave, 'drifter');
  }

  updateSpores(dt) {
    for (const s of this.spores) {
      s.y += s.vy * dt;
      s.x += Math.sin(this.time * s.sway + s.phase) * 24 * dt;
      s.born += dt;
    }
    this.spores = this.spores.filter((s) => {
      if (s.y > Lumen.FIELD.h + 24) {
        if (s.kind === 'spore') this.breakCombo('missed');
        return false;
      }
      return true;
    });
  }

  updateOrbs(dt) {
    const p = this.player;
    const next = [];
    for (const o of this.orbs) {
      o.born += dt;
      if (o.kind === 'hunter') {
        const dx = p.x - o.x;
        const dy = p.y - o.y;
        const d = Math.hypot(dx, dy) || 1;
        o.vx += (dx / d) * o.steer * 90 * dt;
        o.vx = Lumen.clamp(o.vx, -130, 130);
        o.x += o.vx * dt;
        o.y += o.vy * dt;
      } else if (o.kind === 'sweeper') {
        o.x += o.vx * dt;
        o.y += Math.sin(this.time * 2 + o.phase) * 26 * dt;
      } else {
        o.y += o.vy * dt;
        o.x += Math.sin(this.time * 1.4 + o.phase) * 18 * dt;
      }
      if (o.kind === 'splitter' && o.splitAt > 0) {
        o.splitAt -= dt;
        if (o.splitAt <= 0 && o.y > 40 && o.y < Lumen.FIELD.h - 120) {
          next.push(...Lumen.splitOrb(o));
          continue;
        }
      }
      const out = o.y > Lumen.FIELD.h + 40 || o.x < -60 || o.x > Lumen.FIELD.w + 60;
      if (out) {
        if (o.y > Lumen.FIELD.h + 40 && Math.abs(o.x - p.x) < 70 && o.y - p.y < 260 && p.invuln <= 0) {
          this.nearMisses++;
          this.addScore(5, o.x, Math.min(o.y, Lumen.FIELD.h - 30), '+5 close!');
        }
        continue;
      }
      next.push(o);
    }
    this.orbs = next;
  }

  updateTexts(dt) {
    for (const t of this.texts) {
      t.y -= 42 * dt;
      t.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  collide() {
    const p = this.player;
    for (const s of this.spores) {
      const rr = p.r + s.r + 2;
      if (Lumen.dist2(p.x, p.y, s.x, s.y) < rr * rr) {
        this.collect(s);
      }
    }
    this.spores = this.spores.filter((s) => !s.taken);
    if (p.invuln > 0) return;
    for (const o of this.orbs) {
      const rr = p.r + o.r - 3;
      if (Lumen.dist2(p.x, p.y, o.x, o.y) < rr * rr) {
        this.hit(o);
        break;
      }
    }
  }

  collect(s) {
    s.taken = true;
    this.sporesCollected++;
    if (this.time - this.lastCollect < COMBO_WINDOW) {
      this.combo = Math.min(COMBO_MAX, this.combo + 1);
    } else {
      this.combo = 1;
    }
    this.lastCollect = this.time;
    this.comboTimer = COMBO_WINDOW;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const gained = s.kind === 'golden' ? 500 : s.value * this.combo;
    this.addScore(gained, s.x, s.y, s.kind === 'golden' ? '+500' : `+${gained}`);
    if (s.kind === 'golden') {
      this.sound.golden();
      this.hud.toast('GOLDEN SPORE! +500');
    } else {
      this.sound.collect(this.combo);
    }
    this.hud.setCombo(this.combo);
    this.waveCollected++;
    if (this.waveCollected >= this.waveQuota) this.clearWave();
  }

  breakCombo(reason) {
    if (this.combo > 1 && reason === 'missed') {
      this.hud.toast('spore slipped past — combo lost');
    }
    this.combo = 1;
    this.comboTimer = 0;
    this.hud.setCombo(1);
  }

  clearWave() {
    const bonus = 50 * this.wave;
    this.addScore(bonus, Lumen.FIELD.w / 2, Lumen.FIELD.h / 2 - 60, `WAVE BONUS +${bonus}`);
    this.wave++;
    this.waveCollected = 0;
    this.waveQuota = 10 + this.wave * 2;
    this.hud.setWave(this.wave);
    this.sound.waveClear();
    if (this.wave % 5 === 0) {
      this.hud.banner(`WAVE ${this.wave}`, 'golden surge — a golden spore is coming');
      for (let i = 0; i < 12; i++) this.spores.push(Lumen.createSpore(this.rng, this.wave, false));
      this.spores.push(Lumen.createSpore(this.rng, this.wave, true));
    } else {
      this.hud.banner(`WAVE ${this.wave}`, this.wave === 2 ? 'hunters join the dark' : this.wave === 3 ? 'splitters join the dark' : this.wave === 4 ? 'sweepers cross the field' : 'the dark grows faster');
    }
  }

  hit(orb) {
    this.lives--;
    this.hud.setLives(this.lives);
    this.shake = 14;
    this.sound.hit();
    this.breakCombo('hit');
    this.player.invuln = 2;
    this.orbs = this.orbs.filter((o) => o !== orb);
    if (this.lives <= 0) {
      this.toGameOver();
    } else {
      this.hud.toast(this.lives === 1 ? 'one life left!' : `${this.lives} lives left`);
    }
  }

  addScore(n, x, y, label) {
    this.score += n;
    this.hud.setScore(this.score);
    if (label) this.texts.push({ x, y, text: label, life: 0.9 });
  }
};
