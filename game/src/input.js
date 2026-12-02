// LUMEN DRIFT — input: keyboard (arrows / WASD), mouse drag, and
// edge-triggered "pressed" keys for menus (Space, Enter, R, M).
// The game reads this object; it never touches the DOM itself.
(function (global) {
  'use strict';

  function createInput(canvas) {
    var keys = {};
    var pressed = {};
    var pointer = { x: 0, y: 0, down: false, active: false };

    function keyName(event) {
      return event.key.length === 1 ? event.key.toLowerCase() : event.key;
    }

    function onKeyDown(event) {
      var k = keyName(event);
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(event.key) !== -1) {
        event.preventDefault();
      }
      if (!keys[k]) pressed[k] = true;
      keys[k] = true;
    }

    function onKeyUp(event) {
      keys[event.key.length === 1 ? event.key.toLowerCase() : event.key] = false;
    }

    function canvasPoint(event) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      return {
        x: (event.clientX - rect.left) * scaleX,
        y: (event.clientY - rect.top) * scaleY
      };
    }

    function onPointerDown(event) {
      var p = canvasPoint(event);
      pointer.x = p.x;
      pointer.y = p.y;
      pointer.down = true;
      pointer.active = true;
      pressed.click = true;
    }

    function onPointerMove(event) {
      var p = canvasPoint(event);
      pointer.x = p.x;
      pointer.y = p.y;
      if (pointer.down) pointer.active = true;
    }

    function onPointerUp() {
      pointer.down = false;
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('contextmenu', function (event) { event.preventDefault(); });

    return {
      keys: keys,
      pressed: pressed,
      pointer: pointer,

      // True while held: arrows or WASD.
      axis: function () {
        var x = 0;
        var y = 0;
        if (keys.ArrowLeft || keys.a) x -= 1;
        if (keys.ArrowRight || keys.d) x += 1;
        if (keys.ArrowUp || keys.w) y -= 1;
        if (keys.ArrowDown || keys.s) y += 1;
        return { x: x, y: y };
      },

      // True only on the frame the key went down; consumed by endFrame().
      wasPressed: function (name) {
        return !!pressed[name];
      },

      // Call once per frame after the game has read the presses.
      endFrame: function () {
        for (var k in pressed) pressed[k] = false;
      }
    };
  }

  global.LUMEN_createInput = createInput;
})(typeof window !== 'undefined' ? window : this);
