// Bootstrap: wires the canvas, input, sound, game and renderer together,
// runs the animation loop, owns the DOM HUD, and provides a deterministic
// screenshot mode (?shot=title|play|surge|gameover) that renders one fixed
// frame of the real game without starting the loop.

var Lumen = window.Lumen || (window.Lumen = {});

(function () {
  const canvas = document.getElementById('game');
  const $ = (id) => document.getElementById(id);

  const sound = new Lumen.SoundSynth();
  const input = new Lumen.Input(canvas);
  input.onFirstGesture = () => {
    if (sound.ensure()) sound.resume();
  };

  const hud = {
    setScore(n) { $('score').textContent = String(n); },
    setLives(n) {
      const el = $('lives');
      el.innerHTML = '';
      for (let i = 0; i < 3; i++) {
        const s = document.createElement('span');
        s.textContent = '✦';
        if (i >= n) s.className = 'lost';
        el.appendChild(s);
      }
    },
    setWave(n) { $('wave').textContent = String(n); },
    setCombo(n) { $('combo').textContent = n > 1 ? `COMBO ×${n}` : ''; },
    banner(title, sub) {
      const b = $('banner');
      b.innerHTML = '';
      const t = document.createElement('span');
      t.textContent = title;
      const s = document.createElement('span');
      s.className = 'sub';
      s.textContent = sub || '';
      b.appendChild(t);
      b.appendChild(s);
      b.classList.add('show');
      clearTimeout(b._t);
      b._t = setTimeout(() => b.classList.remove('show'), 1900);
    },
    toast(msg) {
      const t = $('toast');
      t.textContent = msg;
      t.classList.add('show');
      clearTimeout(t._t);
      t._t = setTimeout(() => t.classList.remove('show'), 1700);
    },
    showTitle(show) { $('titleScreen').hidden = !show; },
    showPause(show) { $('pauseScreen').hidden = !show; },
    showGameOver(show, stats) {
      $('gameOverScreen').hidden = !show;
      if (show && stats) {
        $('finalScore').textContent = String(stats.score);
        $('finalStats').innerHTML =
          `Wave reached: <b>${stats.wave}</b> &nbsp;·&nbsp; Best combo: <b>×${stats.maxCombo}</b><br>` +
          `Spores gathered: <b>${stats.spores}</b> &nbsp;·&nbsp; Close calls: <b>${stats.nearMisses}</b>`;
      }
    },
  };

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = shot ? 20261202 : undefined;

  const game = new Lumen.Game(hud, sound, seed);
  const renderer = new Lumen.Renderer(canvas);
  hud.setLives(3);

  function toggleMute() {
    sound.ensure();
    sound.setMuted(!sound.muted);
    $('muteBtn').textContent = sound.muted ? 'Sound: off' : 'Sound: on';
  }

  $('startBtn').addEventListener('click', () => game.start());
  $('restartBtn').addEventListener('click', () => game.start());
  $('resumeBtn').addEventListener('click', () => game.togglePause());
  $('muteBtn').addEventListener('click', toggleMute);

  canvas.addEventListener('pointerdown', () => {
    if (game.state === 'playing') game.dash(input);
  });

  function handleKeys() {
    if (input.wasPressed('KeyM')) toggleMute();
    if (game.state === 'title') {
      if (input.wasPressed('Enter') || input.wasPressed('Space')) game.start();
    } else if (game.state === 'gameover') {
      if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.wasPressed('Space')) game.start();
    } else if (game.state === 'playing') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape')) game.togglePause();
      if (input.wasPressed('KeyR')) game.start();
      if (input.wasPressed('Space')) game.dash(input);
    } else if (game.state === 'paused') {
      if (input.wasPressed('KeyP') || input.wasPressed('Escape') || input.wasPressed('Enter')) game.togglePause();
      if (input.wasPressed('KeyR')) game.start();
    }
  }

  // Deterministic screenshot scenes: the autopilot steers the moth at the
  // nearest spore, so the frame is a real played state, not a mock-up.
  function autopilotStep() {
    let best = null;
    let bestD = Infinity;
    for (const s of game.spores) {
      const d = (s.x - game.player.x) ** 2 + (s.y - game.player.y) ** 2;
      if (d < bestD) { bestD = d; best = s; }
    }
    if (best) {
      input.mouseX = best.x;
      input.mouseY = best.y;
      input.mouseActive = true;
    }
  }

  function runFrames(n) {
    const dt = 1 / 60;
    for (let i = 0; i < n; i++) {
      autopilotStep();
      game.update(dt, input);
      input.endFrame();
    }
  }

  function setupShot(mode) {
    if (mode === 'title') {
      runFrames(200);
    } else if (mode === 'play') {
      game.start();
      runFrames(60 * 12);
    } else if (mode === 'surge') {
      game.start();
      runFrames(60 * 6);
      game.wave = 4;
      game.waveCollected = game.waveQuota - 1;
      const s = game.spores[0];
      if (s) { s.x = game.player.x; s.y = game.player.y; }
      runFrames(90);
    } else if (mode === 'gameover') {
      game.start();
      runFrames(60 * 8);
      game.lives = 1;
      game.player.invuln = 0;
      game.orbs.push({
        kind: 'drifter', x: game.player.x, y: game.player.y, r: 16,
        vy: 60, vx: 0, phase: 0, splitAt: 0, born: 0,
      });
      runFrames(3);
    }
    renderer.draw(game);
  }

  if (shot) {
    setupShot(shot);
  } else {
    let last = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      handleKeys();
      game.update(dt, input);
      renderer.draw(game);
      input.endFrame();
      requestAnimationFrame(frame);
    }
    renderer.draw(game);
    requestAnimationFrame(frame);
  }

  // Expose a tiny handle for headless play-testing (state, score, wave).
  window.__lumen = { game, input };
})();
