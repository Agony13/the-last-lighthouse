// The Last Lighthouse — screenshot scenes behind ?shot=start|play|end.
// Each scene plays the real rules forward from a fresh game with the fixed
// action scripts from state.js, so every frame is a state a player can
// reach, and the same scene always gives the same frame.
(function (root) {
  'use strict';

  /**
   * Stage `game` (a LighthouseState game) to the named scene and return the
   * scene name the page should show. Any other name is the start scene.
   *   start: the game as it opens — lamp dark, chest locked, key on its hook.
   *   play:  key taken, chest open, wick in, oil poured — one click from light.
   *   end:   the lamp lit, the beam out, the Maribel safe.
   */
  function stageShot(name, game, S) {
    var script = name === 'end' ? S.endScript() : name === 'play' ? S.playScript() : [];
    for (var i = 0; i < script.length; i++) {
      var result = S.clickHotspot(game, script[i]);
      game.dialogue = result.line;
    }
    if (name === 'play') {
      game.dialogue = 'Wick in, oil in. One strike of a match and the lamp lives again.';
    }
    if (name === 'end') {
      game.dialogue = 'Light! The beam is out — the Maribel will see it.';
    }
    return name === 'play' || name === 'end' ? name : 'start';
  }

  var api = { stageShot: stageShot };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LighthouseShots = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
