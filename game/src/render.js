// LUMEN DRIFT — render: every pixel the game draws, on one canvas.
// Background, entities, particles, HUD, title and game-over screens.
(function (global) {
  'use strict';

  var CFG = global.LUMEN_CONFIG;
  var W = CFG.width;
  var H = CFG.height;
  var C = CFG.colors;

  function pad(n, len) {
    var s = String(Math.max(0, Math.floor(n)));
    while (s.length < len) s = '0' + s;
    return s;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // A little paper lantern: the shape used for the ship and for life icons.
  function drawLantern(ctx, x, y, s, glow) {
    ctx.save();
    ctx.translate(x, y);
    if (glow) {
      var g = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 2.2);
      g.addColorStop(0, C.shipGlow);
      g.addColorStop(1, 'rgba(255, 170, 60, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, s * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // Body: warm rounded lantern.
    var body = ctx.createLinearGradient(0, -s, 0, s);
    body.addColorStop(0, '#ffd97a');
    body.addColorStop(0.5, C.shipBody);
    body.addColorStop(1, '#e07f2e');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.82, s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Ribs.
    ctx.strokeStyle = 'rgba(122, 74, 31, 0.55)';
    ctx.lineWidth = Math.max(1, s * 0.08);
    for (var i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.ellipse(i * s * 0.3, 0, s * 0.22, s * 0.92, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Caps and hanging tassel.
    ctx.fillStyle = C.shipFrame;
    ctx.fillRect(-s * 0.34, -s * 1.12, s * 0.68, s * 0.22);
    ctx.fillRect(-s * 0.34, s * 0.9, s * 0.68, s * 0.22);
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = Math.max(1, s * 0.09);
    ctx.beginPath();
    ctx.moveTo(0, s * 1.12);
    ctx.lineTo(0, s * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#ff5a5a';
    ctx.beginPath();
    ctx.arc(0, s * 1.62, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
    // Flame core.
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.3, s * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBackground(ctx, world) {
    var grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, C.spaceTop);
    grad.addColorStop(1, C.spaceBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Nebula blobs.
    for (var i = 0; i < world.nebula.length; i++) {
      var n = world.nebula[i];
      var col = n.hue === 0 ? C.nebulaA : (n.hue === 1 ? C.nebulaB : C.nebulaC);
      var g = ctx.createRadialGradient(n.x, n.y, 10, n.x, n.y, n.r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Twinkling stars.
    for (var s = 0; s < world.stars.length; s++) {
      var st = world.stars[s];
      var tw = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 1.4 + st.phase));
      ctx.globalAlpha = tw * (0.35 + st.layer * 0.2);
      ctx.fillStyle = C.star;
      ctx.fillRect(st.x, st.y, st.size, st.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawOrb(ctx, world, orb) {
    var pulse = 1 + 0.18 * Math.sin(world.time * 4 + orb.phase);
    var g = ctx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, orb.r * 2.6 * pulse);
    g.addColorStop(0, 'rgba(255, 226, 122, 0.85)');
    g.addColorStop(0.4, 'rgba(255, 200, 80, 0.28)');
    g.addColorStop(1, 'rgba(255, 200, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r * 2.6 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.orbCore;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r * 0.55 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = C.orb;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, orb.r * pulse, 0, Math.PI * 2);
    ctx.stroke();
    // Sparkle cross.
    ctx.strokeStyle = 'rgba(255, 247, 208, 0.9)';
    ctx.lineWidth = 1.5;
    var sp = orb.r * 1.5;
    ctx.beginPath();
    ctx.moveTo(orb.x - sp, orb.y);
    ctx.lineTo(orb.x + sp, orb.y);
    ctx.moveTo(orb.x, orb.y - sp);
    ctx.lineTo(orb.x, orb.y + sp);
    ctx.stroke();
  }

  function drawMeteor(ctx, met) {
    ctx.save();
    ctx.translate(met.x, met.y);
    ctx.rotate(met.rot);
    if (met.hot) {
      var hg = ctx.createRadialGradient(0, 0, met.r * 0.2, 0, 0, met.r * 1.7);
      hg.addColorStop(0, 'rgba(255, 154, 77, 0.35)');
      hg.addColorStop(1, 'rgba(255, 154, 77, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, met.r * 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    var n = met.verts.length;
    for (var i = 0; i < n; i++) {
      var a = (i / n) * Math.PI * 2;
      var rr = met.r * met.verts[i];
      var px = Math.cos(a) * rr;
      var py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    var rock = ctx.createRadialGradient(-met.r * 0.3, -met.r * 0.3, met.r * 0.1, 0, 0, met.r * 1.15);
    rock.addColorStop(0, C.meteorRock);
    rock.addColorStop(1, C.meteorDark);
    ctx.fillStyle = rock;
    ctx.fill();
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Craters.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.arc(-met.r * 0.3, met.r * 0.1, met.r * 0.22, 0, Math.PI * 2);
    ctx.arc(met.r * 0.35, -met.r * 0.35, met.r * 0.16, 0, Math.PI * 2);
    ctx.arc(met.r * 0.1, met.r * 0.45, met.r * 0.13, 0, Math.PI * 2);
    ctx.fill();
    if (met.hot) {
      ctx.fillStyle = C.meteorHot;
      ctx.beginPath();
      ctx.arc(-met.r * 0.3, met.r * 0.1, met.r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawShip(ctx, world) {
    var ship = world.ship;
    if (world.mode === 'playing' && ship.invuln > 0) {
      // Blink while invulnerable after a hit.
      if (Math.floor(world.time * 14) % 2 === 0) return;
    }
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.tilt);
    // Side fins.
    ctx.fillStyle = '#c96a2e';
    ctx.beginPath();
    ctx.moveTo(-6, -12);
    ctx.lineTo(-26, -22);
    ctx.lineTo(-22, -4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 12);
    ctx.lineTo(-26, 22);
    ctx.lineTo(-22, 4);
    ctx.closePath();
    ctx.fill();
    drawLantern(ctx, 0, 0, 17, true);
    ctx.restore();
  }

  function drawParticles(ctx, world) {
    for (var i = 0; i < world.particles.length; i++) {
      var p = world.particles[i];
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (var t = 0; t < world.texts.length; t++) {
      var ft = world.texts[t];
      ctx.globalAlpha = Math.max(0, ft.life / ft.max);
      ctx.font = 'bold ' + ft.size + 'px Verdana, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.str, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(ctx, world) {
    // Top bar.
    ctx.fillStyle = 'rgba(5, 8, 20, 0.55)';
    ctx.fillRect(0, 0, W, CFG.hudHeight);
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, CFG.hudHeight + 0.5);
    ctx.lineTo(W, CFG.hudHeight + 0.5);
    ctx.stroke();

    // Lives: lantern icons, top-left.
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('LIVES', 24, 24);
    for (var i = 0; i < CFG.startLives; i++) {
      var lx = 52 + i * 34;
      if (i < world.lives) {
        drawLantern(ctx, lx, 50, 10, false);
      } else {
        ctx.globalAlpha = 0.25;
        drawLantern(ctx, lx, 50, 10, false);
        ctx.globalAlpha = 1;
      }
    }

    // Score: top centre, big.
    ctx.textAlign = 'center';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('SCORE', W / 2, 20);
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillStyle = C.hudText;
    ctx.shadowColor = 'rgba(255, 190, 80, 0.6)';
    ctx.shadowBlur = 14;
    ctx.fillText(pad(world.score, 4), W / 2, 48);
    ctx.shadowBlur = 0;

    // Combo meter just below the top bar, clear of the score digits.
    if (world.combo > 0 && world.mode === 'playing') {
      var mult = global.LUMEN_multiplier(world);
      ctx.font = 'bold 16px Verdana, sans-serif';
      ctx.fillStyle = '#7dd8ff';
      ctx.fillText('COMBO x' + mult + '  (' + world.combo + ')', W / 2, 96);
      var frac = world.comboTimer / CFG.scoring.comboWindowSeconds;
      ctx.fillStyle = 'rgba(125, 216, 255, 0.25)';
      ctx.fillRect(W / 2 - 60, 106, 120, 4);
      ctx.fillStyle = '#7dd8ff';
      ctx.fillRect(W / 2 - 60, 106, 120 * frac, 4);
    }

    // Wave: top-right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 15px Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('WAVE', W - 24, 24);
    ctx.font = 'bold 34px Verdana, sans-serif';
    ctx.fillStyle = C.hudText;
    ctx.fillText(String(world.wave), W - 24, 48);

    // Wave banner.
    if (world.bannerTimer > 0 && world.mode === 'playing') {
      var a = Math.min(1, world.bannerTimer);
      ctx.globalAlpha = a;
      ctx.textAlign = 'center';
      ctx.font = 'bold 54px Verdana, sans-serif';
      ctx.fillStyle = C.title;
      ctx.shadowColor = C.titleGlow;
      ctx.shadowBlur = 26;
      ctx.fillText(world.banner, W / 2, H / 2 - 40);
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  function drawHint(ctx, text) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '15px Verdana, sans-serif';
    ctx.fillStyle = 'rgba(159, 178, 216, 0.9)';
    ctx.fillText(text, W / 2, H - 26);
  }

  function drawTitle(ctx, world) {
    // Dim the drifting field behind the title.
    ctx.fillStyle = 'rgba(4, 6, 16, 0.45)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = C.titleGlow;
    ctx.shadowBlur = 34;
    ctx.fillStyle = C.title;
    ctx.font = 'bold 96px Verdana, sans-serif';
    ctx.fillText('LUMEN DRIFT', W / 2, 218);
    ctx.shadowBlur = 0;

    ctx.font = '22px Verdana, sans-serif';
    ctx.fillStyle = '#cfe0ff';
    ctx.fillText('Pilot a little lantern-ship through the meteor field.', W / 2, 292);
    ctx.fillText('Catch the light. Graze the rocks. Do not get hit.', W / 2, 324);

    ctx.font = '17px Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('ARROWS / WASD or MOUSE DRAG to steer   ·   orbs score, near misses build combo', W / 2, 396);
    ctx.fillText('3 lanterns = 3 lives   ·   R restarts   ·   M mutes', W / 2, 424);

    if (world.best > 0) {
      ctx.font = 'bold 20px Verdana, sans-serif';
      ctx.fillStyle = C.hudText;
      ctx.fillText('BEST  ' + pad(world.best, 4), W / 2, 478);
    }

    if (Math.floor(world.time * 1.6) % 2 === 0) {
      ctx.font = 'bold 26px Verdana, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', W / 2, 552);
    }
  }

  function drawGameOver(ctx, world) {
    ctx.fillStyle = 'rgba(8, 4, 12, 0.62)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff6b6b';
    ctx.shadowColor = 'rgba(255, 90, 90, 0.6)';
    ctx.shadowBlur = 30;
    ctx.font = 'bold 84px Verdana, sans-serif';
    ctx.fillText('GAME OVER', W / 2, 216);
    ctx.shadowBlur = 0;

    ctx.font = '20px Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    ctx.fillText('The lantern fades out among the rocks…', W / 2, 292);

    ctx.font = 'bold 17px Verdana, sans-serif';
    ctx.fillText('FINAL SCORE', W / 2, 356);
    ctx.font = 'bold 64px Verdana, sans-serif';
    ctx.fillStyle = C.hudText;
    ctx.shadowColor = 'rgba(255, 190, 80, 0.6)';
    ctx.shadowBlur = 20;
    ctx.fillText(pad(world.score, 4), W / 2, 416);
    ctx.shadowBlur = 0;

    ctx.font = '18px Verdana, sans-serif';
    ctx.fillStyle = C.hudDim;
    var bestLine = 'BEST  ' + pad(world.best, 4);
    if (world.score >= world.best && world.score > 0) bestLine += '   —   NEW BEST!';
    ctx.fillText(bestLine, W / 2, 478);
    ctx.fillText('WAVE ' + world.wave + '  ·  ' + world.stats.orbsCollected + ' orbs  ·  ' + world.stats.grazes + ' grazes', W / 2, 508);

    if (Math.floor(world.time * 1.6) % 2 === 0) {
      ctx.font = 'bold 24px Verdana, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', W / 2, 584);
    }
  }

  function render(ctx, world) {
    ctx.save();
    if (world.shake > 0) {
      ctx.translate(
        (world.rng() - 0.5) * world.shake,
        (world.rng() - 0.5) * world.shake
      );
    }
    drawBackground(ctx, world);
    for (var i = 0; i < world.orbs.length; i++) drawOrb(ctx, world, world.orbs[i]);
    for (var m = 0; m < world.meteors.length; m++) drawMeteor(ctx, world.meteors[m]);
    if (world.mode !== 'gameover') drawShip(ctx, world);
    drawParticles(ctx, world);
    ctx.restore();

    // Red flash on a hit.
    if (world.flashTimer > 0) {
      ctx.fillStyle = 'rgba(255, 60, 40, ' + (world.flashTimer * 0.5).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    drawHud(ctx, world);
    if (world.mode === 'title') {
      drawTitle(ctx, world);
    } else if (world.mode === 'gameover') {
      drawGameOver(ctx, world);
    } else {
      drawHint(ctx, 'ARROWS / WASD or drag to steer  ·  collect orbs  ·  graze meteors for combo  ·  M mutes');
    }
  }

  global.LUMEN_render = render;
  global.LUMEN_pad = pad;
})(typeof window !== 'undefined' ? window : this);
