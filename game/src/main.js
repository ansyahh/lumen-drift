// LUMEN DRIFT — main: boot, game loop, state machine.
// Classic scripts, loaded in order by index.html; no modules, no network.
(function () {
  'use strict';

  var CFG = window.LUMEN_CONFIG;
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var statusEl = document.getElementById('status');

  var audio = window.LUMEN_createAudio();
  var input = window.LUMEN_createInput(canvas);
  var shot = window.LUMEN_shotFromQuery();

  var world;
  var last = performance.now();

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function describe() {
    if (world.mode === 'title') return 'Lumen Drift title screen. Press Space to launch.';
    if (world.mode === 'playing') {
      return 'Playing Lumen Drift. Score ' + world.score + ', lives ' + world.lives + ', wave ' + world.wave + '.';
    }
    return 'Game over. Final score ' + world.score + '. Press R to fly again.';
  }

  if (shot) {
    // Deterministic shot mode: one fixed state, rendered every frame
    // (no simulation) so the screenshot is a real render of the game.
    world = window.LUMEN_buildShot(shot.name, shot.seed);
    setStatus(describe());
    window.LUMEN_render(ctx, world);
    // Keep repainting the same frame in case the browser needs it.
    (function repaint() {
      window.LUMEN_render(ctx, world);
      requestAnimationFrame(repaint);
    })();
  } else {
    world = window.LUMEN_createWorld(1);
    world.mode = 'title';
    setStatus(describe());

    (function loop(now) {
      requestAnimationFrame(loop);
      var dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      // Menu keys.
      if (input.wasPressed(' ') || input.wasPressed('Enter') || input.wasPressed('click')) {
        audio.unlock();
        if (world.mode === 'title') {
          window.LUMEN_startGame(world);
          audio.launch();
        } else if (world.mode === 'gameover') {
          window.LUMEN_startGame(world);
          audio.launch();
        }
      }
      if (input.wasPressed('r') || input.wasPressed('R')) {
        audio.unlock();
        if (world.mode !== 'title') {
          window.LUMEN_startGame(world);
          audio.launch();
        }
      }
      if (input.wasPressed('m') || input.wasPressed('M')) {
        audio.toggleMute();
      }

      window.LUMEN_update(world, input, dt, audio);
      window.LUMEN_render(ctx, world);
      setStatus(describe());
      input.endFrame();
    })(last);
  }

  // Exposed for headless play-testing only.
  window.__LUMEN__ = {
    world: world,
    input: input,
    audio: audio,
    startGame: function () { window.LUMEN_startGame(world); },
    state: function () {
      return {
        mode: world.mode,
        score: world.score,
        lives: world.lives,
        wave: world.wave,
        combo: world.combo,
        orbs: world.orbs.length,
        meteors: world.meteors.length,
        best: world.best
      };
    }
  };
})();
