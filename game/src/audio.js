// LUMEN DRIFT — audio: tiny WebAudio synth. No audio files, no network.
// Every sound is a few oscillators shaped by a gain envelope. The context
// is created lazily on the first user gesture so browsers allow it.
(function (global) {
  'use strict';

  function createAudio() {
    var ctx = null;
    var muted = false;

    function ensure() {
      if (ctx) {
        if (ctx.state === 'suspended') ctx.resume();
        return ctx;
      }
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      } catch (e) {
        ctx = null;
      }
      return ctx;
    }

    function tone(freqStart, freqEnd, duration, type, volume, delay) {
      if (muted) return;
      var c = ensure();
      if (!c) return;
      try {
        var t0 = c.currentTime + (delay || 0);
        var osc = c.createOscillator();
        var gain = c.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(freqStart, t0);
        if (freqEnd && freqEnd !== freqStart) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + duration);
        }
        gain.gain.setValueAtTime(0.0001, t0);
        gain.gain.exponentialRampToValueAtTime(volume || 0.12, t0 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t0);
        osc.stop(t0 + duration + 0.05);
      } catch (e) { /* sound is decoration; never break the game */ }
    }

    return {
      // Call from any gesture handler so later sounds are allowed.
      unlock: function () { ensure(); },

      toggleMute: function () {
        muted = !muted;
        return muted;
      },
      isMuted: function () { return muted; },

      // Orb collected: bright two-note chime, pitch climbs with the combo.
      pickup: function (combo) {
        var step = Math.min(combo || 0, 12);
        var base = 620 * Math.pow(1.045, step);
        tone(base, base, 0.09, 'sine', 0.14);
        tone(base * 1.5, base * 1.5, 0.12, 'sine', 0.12, 0.06);
      },

      // Near-miss graze: a quick high tick.
      graze: function () {
        tone(1320, 1760, 0.07, 'triangle', 0.10);
      },

      // Meteor hit: low thud that falls away.
      hit: function () {
        tone(190, 55, 0.32, 'sawtooth', 0.20);
        tone(90, 40, 0.28, 'square', 0.12, 0.02);
      },

      // New wave: short rising arpeggio.
      wave: function () {
        tone(392, 392, 0.10, 'triangle', 0.12);
        tone(523, 523, 0.10, 'triangle', 0.12, 0.09);
        tone(659, 659, 0.16, 'triangle', 0.13, 0.18);
      },

      // Launch from the title screen.
      launch: function () {
        tone(330, 660, 0.16, 'triangle', 0.12);
        tone(660, 990, 0.14, 'sine', 0.10, 0.10);
      },

      // Game over: four notes falling down.
      gameOver: function () {
        tone(392, 392, 0.18, 'triangle', 0.14);
        tone(330, 330, 0.18, 'triangle', 0.14, 0.16);
        tone(262, 262, 0.18, 'triangle', 0.14, 0.32);
        tone(196, 130, 0.42, 'triangle', 0.15, 0.48);
      }
    };
  }

  global.LUMEN_createAudio = createAudio;
})(typeof window !== 'undefined' ? window : this);
