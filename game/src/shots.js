// LUMEN DRIFT — shots: deterministic, reproducible states for screenshots.
// Each shot builds a world from a fixed seed and a fixed layout, then renders
// it with the game's own code. No random input: the same seed always gives
// the same frame. Query: ?shot=start|play|surge|end (&seed=N, default 1).
(function (global) {
  'use strict';

  var CFG = global.LUMEN_CONFIG;

  // A no-op input stub: the ship hovers where the layout put it.
  var IDLE_INPUT = {
    axis: function () { return { x: 0, y: 0 }; },
    pointer: { x: 0, y: 0, down: false, active: false },
    wasPressed: function () { return false; }
  };

  function scatter(world, count, minX, maxX) {
    var rng = world.rng;
    for (var i = 0; i < count; i++) {
      var m = global.LUMEN_makeMeteor(rng, world.wave);
      m.x = minX + rng() * (maxX - minX);
      m.y = CFG.hudHeight + 40 + rng() * (CFG.height - CFG.hudHeight - 90);
      world.meteors.push(m);
    }
  }

  function sprinkleOrbs(world, count, minX, maxX) {
    var rng = world.rng;
    for (var i = 0; i < count; i++) {
      var o = global.LUMEN_makeOrb(rng);
      o.x = minX + rng() * (maxX - minX);
      o.y = CFG.hudHeight + 50 + rng() * (CFG.height - CFG.hudHeight - 100);
      o.baseY = o.y;
      world.orbs.push(o);
    }
  }

  // Settle a world for a few fixed steps so motion trails and bobs look alive,
  // without any player input.
  function settle(world, seconds) {
    var steps = Math.round(seconds * 60);
    for (var i = 0; i < steps; i++) {
      global.LUMEN_update(world, IDLE_INPUT, 1 / 60, null);
    }
  }

  function buildShot(name, seed) {
    var world = global.LUMEN_createWorld(seed || CFG.shotSeed);
    world.time = 0;

    if (name === 'start') {
      // Title screen over a calm drifting field.
      world.mode = 'title';
      world.best = 1240;
      scatter(world, 5, 120, 1200);
      sprinkleOrbs(world, 4, 200, 1150);
      settle(world, 2.5);
      world.time = 0.4; // blink phase: "PRESS SPACE" visible
      return world;
    }

    if (name === 'play') {
      // Mid-game, wave 1: the lantern mid-field, score on the board,
      // a few meteors closing in and orbs ahead.
      global.LUMEN_startGame(world);
      world.score = 130;
      world.combo = 3;
      world.comboTimer = 4.2;
      world.ship.x = 430;
      world.ship.y = 380;
      world.ship.vx = 90;
      world.banner = '';
      world.bannerTimer = 0;
      scatter(world, 6, 560, 1240);
      sprinkleOrbs(world, 5, 500, 1220);
      settle(world, 1.2);
      world.bannerTimer = 0;
      world.ship.invuln = 0; // ship must be visible, never mid-blink
      return world;
    }

    if (name === 'surge') {
      // Busy wave 3 with the combo burning: dense meteor field,
      // orb trail ahead, score high.
      global.LUMEN_startGame(world);
      world.wave = 3;
      world.waveTime = 9.0;
      world.score = 840;
      world.combo = 8;
      world.comboTimer = 4.6;
      world.ship.x = 360;
      world.ship.y = 500;
      world.ship.vx = 120;
      world.ship.vy = -40;
      world.banner = 'WAVE 3';
      world.bannerTimer = 1.4;
      scatter(world, 13, 500, 1260);
      sprinkleOrbs(world, 7, 520, 1240);
      settle(world, 0.9);
      world.bannerTimer = 1.4; // keep the banner up for the shot
      world.ship.invuln = 0; // ship must be visible, never mid-blink
      return world;
    }

    if (name === 'end') {
      // Game over: final score shown, no lives left, wreckage drifting.
      global.LUMEN_startGame(world);
      world.mode = 'gameover';
      world.score = 1240;
      world.best = 1240;
      world.lives = 0;
      world.wave = 4;
      world.stats.orbsCollected = 41;
      world.stats.grazes = 12;
      scatter(world, 6, 150, 1200);
      sprinkleOrbs(world, 3, 300, 1100);
      settle(world, 1.5);
      world.time = 0.4; // blink phase: "PRESS R" visible
      return world;
    }

    // Unknown shot name: fall back to the title screen.
    world.mode = 'title';
    return world;
  }

  function shotFromQuery() {
    var params = new URLSearchParams(window.location.search);
    var shot = params.get('shot');
    if (!shot) return null;
    var seed = parseInt(params.get('seed') || '1', 10);
    if (!seed || seed < 1) seed = 1;
    return { name: shot, seed: seed };
  }

  global.LUMEN_buildShot = buildShot;
  global.LUMEN_shotFromQuery = shotFromQuery;
})(typeof window !== 'undefined' ? window : this);
