// Renderer: draws the field on the canvas — starfield, spores, orbs,
// the player moth with its light trail, floating score texts, and the
// screen shake on a hit. No DOM here; the HUD lives in index.html.

var Lumen = window.Lumen || (window.Lumen = {});

Lumen.Renderer = class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    const rng = Lumen.mulberry32(20261202);
    this.stars = [];
    for (let i = 0; i < 110; i++) {
      this.stars.push({
        x: rng() * Lumen.FIELD.w,
        y: rng() * Lumen.FIELD.h,
        r: 0.6 + rng() * 1.7,
        phase: rng() * Math.PI * 2,
        speed: 0.5 + rng() * 1.6,
      });
    }
  }

  draw(game) {
    const ctx = this.ctx;
    const t = game.time;
    ctx.save();
    if (game.shake > 0.5) {
      ctx.translate((Math.random() - 0.5) * game.shake, (Math.random() - 0.5) * game.shake);
    }
    this.drawBackground(ctx, t);
    this.drawSpores(ctx, game, t);
    this.drawOrbs(ctx, game, t);
    if (game.state !== 'title') this.drawPlayer(ctx, game, t);
    this.drawTexts(ctx, game);
    ctx.restore();
  }

  drawBackground(ctx, t) {
    const g = ctx.createRadialGradient(640, 240, 60, 640, 360, 900);
    g.addColorStop(0, '#161642');
    g.addColorStop(0.55, '#0b0b26');
    g.addColorStop(1, '#05050f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, Lumen.FIELD.w, Lumen.FIELD.h);
    for (const s of this.stars) {
      const a = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  glowCircle(ctx, x, y, r, inner, outer) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSpores(ctx, game, t) {
    for (const s of game.spores) {
      const pulse = 1 + 0.18 * Math.sin(t * 4 + s.phase);
      const r = s.r * pulse;
      if (s.kind === 'golden') {
        this.glowCircle(ctx, s.x, s.y, r * 3.4, 'rgba(255, 214, 90, 0.85)', 'rgba(255, 140, 20, 0)');
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath();
        ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff8c1a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + t * 1.5;
          const x1 = s.x + Math.cos(a) * (r + 3);
          const y1 = s.y + Math.sin(a) * (r + 3);
          const x2 = s.x + Math.cos(a) * (r + 9);
          const y2 = s.y + Math.sin(a) * (r + 9);
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      } else {
        this.glowCircle(ctx, s.x, s.y, r * 3, `hsla(${s.hue}, 95%, 65%, 0.8)`, `hsla(${s.hue}, 95%, 55%, 0)`);
        ctx.fillStyle = `hsl(${s.hue}, 95%, 78%)`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r * 0.62, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawOrbs(ctx, game, t) {
    for (const o of game.orbs) {
      const pulse = o.kind === 'splitter' && o.splitAt > 0
        ? 1 + 0.25 * Math.sin(t * 14)
        : 1 + 0.06 * Math.sin(t * 3 + o.phase);
      const r = o.r * pulse;
      this.glowCircle(ctx, o.x, o.y, r * 2.2, 'rgba(120, 30, 90, 0.55)', 'rgba(40, 8, 40, 0)');
      ctx.fillStyle = '#1d0b2e';
      ctx.beginPath();
      ctx.arc(o.x, o.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = o.kind === 'hunter' ? '#ff4d6d' : '#c04dff';
      ctx.lineWidth = o.kind === 'hunter' ? 3 : 2.5;
      ctx.stroke();
      ctx.fillStyle = '#ff4d6d';
      const eyeDx = o.kind === 'hunter' ? 4 : 0;
      ctx.beginPath();
      ctx.arc(o.x - 4 + eyeDx * 0.3, o.y - 3, 2.6, 0, Math.PI * 2);
      ctx.arc(o.x + 4 + eyeDx * 0.3, o.y - 3, 2.6, 0, Math.PI * 2);
      ctx.fill();
      if (o.kind === 'splitter' && o.splitAt > 0) {
        ctx.strokeStyle = 'rgba(255, 120, 200, 0.8)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(o.x, o.y, r + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (o.kind === 'sweeper') {
        ctx.strokeStyle = 'rgba(192, 77, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(o.x - o.vx * 0.12, o.y);
        ctx.lineTo(o.x, o.y);
        ctx.stroke();
      }
    }
  }

  drawPlayer(ctx, game, t) {
    const p = game.player;
    if (p.invuln > 0 && Math.floor(t * 12) % 2 === 0 && game.state === 'playing') {
      // blink while invulnerable: skip the body this frame, trail stays
    } else {
      for (const tr of p.trail) {
        ctx.globalAlpha = (tr.life / 0.35) * 0.35;
        ctx.fillStyle = '#ffe9a8';
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      this.glowCircle(ctx, p.x, p.y, 46, 'rgba(255, 233, 168, 0.5)', 'rgba(255, 180, 46, 0)');
      const flap = Math.sin(t * 16) * 0.5;
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(p.x - 13, p.y - 4 + flap * 4, 12, 7, -0.5 - flap * 0.25, 0, Math.PI * 2);
      ctx.ellipse(p.x + 13, p.y - 4 - flap * 4, 12, 7, 0.5 + flap * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe9a8';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3a2b00';
      ctx.beginPath();
      ctx.arc(p.x - 3.5, p.y - 3, 1.8, 0, Math.PI * 2);
      ctx.arc(p.x + 3.5, p.y - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x - 4, p.y - 12);
      ctx.quadraticCurveTo(p.x - 9, p.y - 20, p.x - 12, p.y - 22);
      ctx.moveTo(p.x + 4, p.y - 12);
      ctx.quadraticCurveTo(p.x + 9, p.y - 20, p.x + 12, p.y - 22);
      ctx.stroke();
      if (game.dashCd > 0 && game.state === 'playing') {
        ctx.strokeStyle = 'rgba(255, 233, 168, 0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 24, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * (1 - game.dashCd / 1.5)));
        ctx.stroke();
      }
    }
  }

  drawTexts(ctx, game) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    for (const ft of game.texts) {
      ctx.globalAlpha = Math.min(1, ft.life / 0.4);
      ctx.fillStyle = '#ffe9a8';
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }
};
