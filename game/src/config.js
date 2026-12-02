// LUMEN DRIFT — configuration: canvas size, palette, tuning knobs.
// One place for every number the rest of the game reads.
(function (global) {
  'use strict';

  var CONFIG = {
    // Canvas (fixed internal resolution; CSS scales it to the window).
    width: 1280,
    height: 720,
    hudHeight: 72,

    // Palette.
    colors: {
      spaceTop: '#070b1e',
      spaceBottom: '#120a2e',
      nebulaA: 'rgba(88, 60, 180, 0.20)',
      nebulaB: 'rgba(24, 120, 160, 0.16)',
      nebulaC: 'rgba(200, 90, 60, 0.10)',
      star: '#dfe8ff',
      hudText: '#ffe9b0',
      hudDim: '#9fb2d8',
      title: '#ffd97a',
      titleGlow: 'rgba(255, 190, 80, 0.55)',
      orb: '#ffe27a',
      orbCore: '#fff7d0',
      meteorRock: '#8a6f5c',
      meteorDark: '#5d483a',
      meteorHot: '#ff9a4d',
      shipBody: '#ffb347',
      shipGlow: 'rgba(255, 170, 60, 0.75)',
      shipFrame: '#7a4a1f',
      danger: '#ff5a5a',
      ok: '#7dffb0'
    },

    // Ship.
    ship: {
      radius: 16,
      accel: 2600,
      maxSpeed: 540,
      damping: 3.2,
      invulnSeconds: 2.0,
      startX: 300,
      startY: 360
    },

    // Scoring.
    scoring: {
      orbBase: 10,
      grazeBonus: 15,
      waveBonus: 100,
      comboWindowSeconds: 5.0,
      comboCap: 12
    },

    // Waves.
    waves: {
      durationSeconds: 24,
      meteorIntervalBase: 1.15,
      meteorIntervalMin: 0.42,
      meteorSpeedBase: 150,
      meteorSpeedPerWave: 26,
      meteorRadiusMin: 17,
      meteorRadiusMax: 42,
      orbIntervalSeconds: 0.85,
      maxMeteors: 26
    },

    // Misc.
    startLives: 3,
    grazeDistance: 30,
    shotSeed: 1
  };

  global.LUMEN_CONFIG = CONFIG;
})(typeof window !== 'undefined' ? window : this);
