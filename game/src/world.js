// LUMEN DRIFT — world: entities, spawning, waves, collisions, scoring.
// Pure game logic: no DOM, no drawing. The renderer only reads this state.
(function (global) {
  'use strict';

  var CFG = global.LUMEN_CONFIG;

  // Small deterministic RNG (mulberry32) so screenshot states reproduce.
  function makeRng(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function rand(rng, lo, hi) { return lo + rng() * (hi - lo); }

  function makeStars(rng, count) {
    var stars = [];
    for (var i = 0; i < count; i++) {
      stars.push({
        x: rng() * CFG.width,
        y: rng() * CFG.height,
        size: rand(rng, 0.6, 2.2),
        layer: 1 + Math.floor(rng() * 3),
        phase: rng() * Math.PI * 2,
        speed: rand(rng, 0.25, 1)
      });
    }
    return stars;
  }

  function makeNebula(rng) {
    var blobs = [];
    var spots = [
      { x: 0.18, y: 0.28, r: 300 }, { x: 0.82, y: 0.2, r: 260 },
      { x: 0.62, y: 0.75, r: 330 }, { x: 0.12, y: 0.85, r: 220 },
      { x: 0.45, y: 0.45, r: 200 }
    ];
    for (var i = 0; i < spots.length; i++) {
      blobs.push({
        x: spots[i].x * CFG.width + rand(rng, -40, 40),
        y: spots[i].y * CFG.height + rand(rng, -40, 40),
        r: spots[i].r,
        hue: i % 3
      });
    }
    return blobs;
  }

  function makeMeteor(rng, wave, x) {
    var r = rand(rng, CFG.waves.meteorRadiusMin, CFG.waves.meteorRadiusMax);
    var verts = [];
    var n = 8 + Math.floor(rng() * 4);
    for (var i = 0; i < n; i++) {
      verts.push(rand(rng, 0.72, 1.12));
    }
    return {
      kind: 'meteor',
      x: x !== undefined ? x : CFG.width + r + rng() * 80,
      y: rand(rng, CFG.hudHeight + 30, CFG.height - 30),
      vx: -(CFG.waves.meteorSpeedBase + wave * CFG.waves.meteorSpeedPerWave + rand(rng, 0, 60)),
      vy: rand(rng, -28, 28),
      r: r,
      rot: rng() * Math.PI * 2,
      rotSpeed: rand(rng, -1.2, 1.2),
      verts: verts,
      grazed: false,
      hot: rng() < 0.22
    };
  }

  function makeOrb(rng, x, y) {
    return {
      kind: 'orb',
      x: x !== undefined ? x : CFG.width + 20 + rng() * 60,
      y: y !== undefined ? y : rand(rng, CFG.hudHeight + 40, CFG.height - 40),
      vx: -rand(rng, 60, 95),
      vy: 0,
      r: 13,
      baseY: 0,
      phase: rng() * Math.PI * 2,
      bob: rand(rng, 8, 18),
      born: 0
    };
  }

  function createWorld(seed) {
    var rng = makeRng(seed || 1);
    var world = {
      seed: seed || 1,
      rng: rng,
      time: 0,
      mode: 'title', // title | playing | gameover
      score: 0,
      best: 0,
      lives: CFG.startLives,
      wave: 1,
      waveTime: 0,
      combo: 0,
      comboTimer: 0,
      meteorTimer: 0.6,
      orbTimer: 0.4,
      banner: '',
      bannerTimer: 0,
      flashTimer: 0,
      shake: 0,
      ship: {
        x: CFG.ship.startX, y: CFG.ship.startY,
        vx: 0, vy: 0, tilt: 0, invuln: 0, trail: 0
      },
      orbs: [],
      meteors: [],
      particles: [],
      texts: [],
      stars: makeStars(rng, 130),
      nebula: makeNebula(rng),
      stats: { orbsCollected: 0, grazes: 0, hits: 0 }
    };
    try {
      world.best = Number(window.localStorage.getItem('lumen-drift-best') || 0) || 0;
    } catch (e) { world.best = 0; }
    return world;
  }

  function addText(world, x, y, str, color, size) {
    world.texts.push({ x: x, y: y, str: str, color: color || '#ffe9b0', size: size || 18, life: 1.1, max: 1.1 });
  }

  function burst(world, x, y, color, count, speed) {
    for (var i = 0; i < count; i++) {
      var a = world.rng() * Math.PI * 2;
      var s = rand(world.rng, speed * 0.3, speed);
      world.particles.push({
        x: x, y: y,
        vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rand(world.rng, 0.35, 0.8), max: 0.8,
        size: rand(world.rng, 2, 5), color: color
      });
    }
  }

  function multiplier(world) {
    return 1 + Math.floor(world.combo / 2);
  }

  function startGame(world) {
    world.mode = 'playing';
    world.score = 0;
    world.lives = CFG.startLives;
    world.wave = 1;
    world.waveTime = 0;
    world.combo = 0;
    world.comboTimer = 0;
    world.meteorTimer = 0.9;
    world.orbTimer = 0.3;
    world.orbs = [];
    world.meteors = [];
    world.particles = [];
    world.texts = [];
    world.banner = 'WAVE 1';
    world.bannerTimer = 2.0;
    world.flashTimer = 0;
    world.ship.x = CFG.ship.startX;
    world.ship.y = CFG.ship.startY;
    world.ship.vx = 0;
    world.ship.vy = 0;
    world.ship.invuln = 1.0;
    world.stats = { orbsCollected: 0, grazes: 0, hits: 0 };
  }

  function endGame(world, audio) {
    world.mode = 'gameover';
    world.flashTimer = 0.5;
    if (world.score > world.best) {
      world.best = world.score;
      try { window.localStorage.setItem('lumen-drift-best', String(world.best)); } catch (e) {}
    }
    if (audio) audio.gameOver();
  }

  function hitShip(world, audio) {
    world.lives -= 1;
    world.stats.hits += 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.shake = 14;
    world.flashTimer = 0.35;
    burst(world, world.ship.x, world.ship.y, '#ff9a4d', 42, 320);
    burst(world, world.ship.x, world.ship.y, '#ffd97a', 24, 220);
    if (audio) audio.hit();
    if (world.lives <= 0) {
      burst(world, world.ship.x, world.ship.y, '#ff5a5a', 60, 420);
      endGame(world, audio);
    } else {
      world.ship.invuln = CFG.ship.invulnSeconds;
    }
  }

  function updateShip(world, input, dt) {
    var ship = world.ship;
    var axis = input.axis();
    ship.vx += axis.x * CFG.ship.accel * dt;
    ship.vy += axis.y * CFG.ship.accel * dt;

    // Mouse / touch drag: the lantern drifts toward the pointer.
    if (input.pointer.down) {
      var dx = input.pointer.x - ship.x;
      var dy = input.pointer.y - ship.y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d > 6) {
        ship.vx += (dx / d) * CFG.ship.accel * 1.15 * dt;
        ship.vy += (dy / d) * CFG.ship.accel * 1.15 * dt;
      }
    }

    var damp = Math.exp(-CFG.ship.damping * dt);
    ship.vx *= damp;
    ship.vy *= damp;
    var sp = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
    if (sp > CFG.ship.maxSpeed) {
      ship.vx = ship.vx / sp * CFG.ship.maxSpeed;
      ship.vy = ship.vy / sp * CFG.ship.maxSpeed;
    }
    ship.x = clamp(ship.x + ship.vx * dt, 36, CFG.width - 36);
    ship.y = clamp(ship.y + ship.vy * dt, CFG.hudHeight + 26, CFG.height - 30);
    ship.tilt = clamp(ship.vy * 0.0009, -0.35, 0.35);
    if (ship.invuln > 0) ship.invuln -= dt;

    // Thruster sparks while moving.
    ship.trail -= dt;
    if (sp > 120 && ship.trail <= 0) {
      ship.trail = 0.03;
      world.particles.push({
        x: ship.x - 26, y: ship.y + rand(world.rng, -4, 6),
        vx: -rand(world.rng, 60, 140), vy: rand(world.rng, -20, 20),
        life: 0.3, max: 0.3, size: rand(world.rng, 2, 4), color: '#ffb347'
      });
    }
  }

  function updatePlaying(world, input, dt, audio) {
    world.waveTime += dt;

    // Wave ends every N seconds: bonus, banner, next wave.
    if (world.waveTime >= CFG.waves.durationSeconds) {
      world.waveTime = 0;
      var bonus = CFG.scoring.waveBonus * world.wave;
      world.score += bonus;
      world.wave += 1;
      world.banner = 'WAVE ' + world.wave;
      world.bannerTimer = 2.0;
      world.meteorTimer = 1.2; // brief calm before the next surge
      addText(world, CFG.width / 2, CFG.height / 2 - 60, 'WAVE BONUS +' + bonus, '#7dffb0', 22);
      if (audio) audio.wave();
    }

    // Spawning.
    world.meteorTimer -= dt;
    if (world.meteorTimer <= 0 && world.meteors.length < CFG.waves.maxMeteors) {
      var interval = Math.max(
        CFG.waves.meteorIntervalMin,
        CFG.waves.meteorIntervalBase - world.wave * 0.07
      );
      world.meteorTimer = interval * rand(world.rng, 0.7, 1.3);
      world.meteors.push(makeMeteor(world.rng, world.wave));
      // Later waves sometimes throw a pair.
      if (world.wave >= 3 && world.rng() < 0.35) {
        world.meteors.push(makeMeteor(world.rng, world.wave));
      }
    }
    world.orbTimer -= dt;
    if (world.orbTimer <= 0) {
      world.orbTimer = CFG.waves.orbIntervalSeconds * rand(world.rng, 0.8, 1.25);
      world.orbs.push(makeOrb(world.rng));
      // Orb trails of three are common: a little line of light to chase.
      if (world.rng() < 0.45) {
        var oy = rand(world.rng, CFG.hudHeight + 50, CFG.height - 50);
        for (var i = 1; i <= 2; i++) {
          world.orbs.push(makeOrb(world.rng, CFG.width + 20 + i * 52, oy));
        }
      }
    }

    updateShip(world, input, dt);

    // Combo decay.
    if (world.combo > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 0;
    }

    // Orbs drift left and bob; collect on touch.
    var ship = world.ship;
    for (var o = world.orbs.length - 1; o >= 0; o--) {
      var orb = world.orbs[o];
      orb.born += dt;
      orb.x += orb.vx * dt;
      orb.y = (orb.baseY || orb.y) + Math.sin(orb.born * 2.4 + orb.phase) * orb.bob * 0.12;
      if (orb.baseY === 0) orb.baseY = orb.y;
      var dxo = orb.x - ship.x;
      var dyo = orb.y - ship.y;
      if (dxo * dxo + dyo * dyo < (orb.r + CFG.ship.radius + 6) * (orb.r + CFG.ship.radius + 6)) {
        var gained = CFG.scoring.orbBase * multiplier(world);
        world.score += gained;
        world.stats.orbsCollected += 1;
        world.combo = Math.min(world.combo + 1, CFG.scoring.comboCap);
        world.comboTimer = CFG.scoring.comboWindowSeconds;
        burst(world, orb.x, orb.y, '#ffe27a', 12, 160);
        addText(world, orb.x, orb.y - 18, '+' + gained, '#ffe27a', 17);
        if (audio) audio.pickup(world.combo);
        world.orbs.splice(o, 1);
        continue;
      }
      if (orb.x < -30) world.orbs.splice(o, 1);
    }

    // Meteors drift left, spin, collide or graze.
    for (var m = world.meteors.length - 1; m >= 0; m--) {
      var met = world.meteors[m];
      met.x += met.vx * dt;
      met.y += met.vy * dt;
      met.rot += met.rotSpeed * dt;
      if (met.y < CFG.hudHeight + met.r * 0.5 || met.y > CFG.height - met.r * 0.5) met.vy *= -1;
      var dxm = met.x - ship.x;
      var dym = met.y - ship.y;
      var dist = Math.sqrt(dxm * dxm + dym * dym);
      var hitR = met.r * 0.85 + CFG.ship.radius;
      if (dist < hitR) {
        if (ship.invuln <= 0) {
          hitShip(world, audio);
          world.meteors.splice(m, 1);
          if (world.mode !== 'playing') return;
        }
        continue;
      }
      // Graze: a meteor slipping past the lantern feeds the combo.
      if (!met.grazed && dist < hitR + CFG.waves.grazeDistance && met.x < ship.x + 40) {
        met.grazed = true;
        world.combo = Math.min(world.combo + 1, CFG.scoring.comboCap);
        world.comboTimer = CFG.scoring.comboWindowSeconds;
        world.score += CFG.scoring.grazeBonus;
        world.stats.grazes += 1;
        addText(world, ship.x + 30, ship.y - 26, 'GRAZE +' + CFG.scoring.grazeBonus, '#7dd8ff', 16);
        if (audio) audio.graze();
      }
      if (met.x < -70) world.meteors.splice(m, 1);
    }
  }

  function updateAmbient(world, dt) {
    // Title / game-over backdrop: a few meteors and orbs drift by.
    world.meteorTimer -= dt;
    if (world.meteorTimer <= 0 && world.meteors.length < 6) {
      world.meteorTimer = rand(world.rng, 0.8, 1.6);
      world.meteors.push(makeMeteor(world.rng, 1));
    }
    world.orbTimer -= dt;
    if (world.orbTimer <= 0 && world.orbs.length < 4) {
      world.orbTimer = rand(world.rng, 1.2, 2.2);
      world.orbs.push(makeOrb(world.rng));
    }
    for (var m = world.meteors.length - 1; m >= 0; m--) {
      var met = world.meteors[m];
      met.x += met.vx * 0.6 * dt;
      met.y += met.vy * 0.5 * dt;
      met.rot += met.rotSpeed * dt;
      if (met.x < -70) world.meteors.splice(m, 1);
    }
    for (var o = world.orbs.length - 1; o >= 0; o--) {
      var orb = world.orbs[o];
      orb.born += dt;
      orb.x += orb.vx * 0.6 * dt;
      if (orb.x < -30) world.orbs.splice(o, 1);
    }
  }

  function updateParticles(world, dt) {
    for (var i = world.particles.length - 1; i >= 0; i--) {
      var p = world.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= dt;
      if (p.life <= 0) world.particles.splice(i, 1);
    }
    for (var t = world.texts.length - 1; t >= 0; t--) {
      var ft = world.texts[t];
      ft.y -= 34 * dt;
      ft.life -= dt;
      if (ft.life <= 0) world.texts.splice(t, 1);
    }
    if (world.bannerTimer > 0) world.bannerTimer -= dt;
    if (world.flashTimer > 0) world.flashTimer -= dt;
    if (world.shake > 0) world.shake = Math.max(0, world.shake - 40 * dt);
  }

  function updateStars(world, dt) {
    for (var i = 0; i < world.stars.length; i++) {
      var s = world.stars[i];
      s.x -= s.speed * s.layer * 6 * dt;
      if (s.x < 0) {
        s.x = CFG.width;
        s.y = world.rng() * CFG.height;
      }
    }
  }

  // One frame of simulation. input may be a stub with axis()/pointer.
  function update(world, input, dt, audio) {
    world.time += dt;
    updateStars(world, dt);
    updateParticles(world, dt);
    if (world.mode === 'playing') {
      updatePlaying(world, input, dt, audio);
    } else {
      updateAmbient(world, dt);
    }
  }

  global.LUMEN_createWorld = createWorld;
  global.LUMEN_startGame = startGame;
  global.LUMEN_update = update;
  global.LUMEN_multiplier = multiplier;
  global.LUMEN_makeMeteor = makeMeteor;
  global.LUMEN_makeOrb = makeOrb;
})(typeof window !== 'undefined' ? window : this);
