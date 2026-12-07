// The Last Lighthouse — puzzle state machine (no DOM, no browser).
// Runs in a classic <script> in the page and under Node's require() for tests.
// Wren must light the great lamp before the Maribel reaches the rocks:
//   key hook -> brass key -> sea chest -> spare wick -> lamp (wick, oil, flame).
(function (root) {
  'use strict';

  var ITEM_NAMES = {
    oil: 'Oil Can',
    matches: 'Box of Matches',
    key: 'Brass Key',
    wick: 'Spare Wick',
  };

  var ITEM_DESCRIPTIONS = {
    oil: 'Lamp oil, half a can. Enough for one long night.',
    matches: 'Dry matches, thank goodness.',
    key: 'The brass key to the old sea chest.',
    wick: 'A spare wick, still dry.',
  };

  function createGame() {
    return {
      hasKey: false,
      chestOpen: false,
      hasWick: false,
      wickInstalled: false,
      oilPoured: false,
      lit: false,
      clicks: 0,
      startedAt: null,
      wonAt: null,
      dialogue:
        "The lamp's gone dark, and the Maribel is due past the rocks by midnight. I have to light it.",
      inventory: ['oil', 'matches'],
    };
  }

  function now() {
    return Date.now();
  }

  function addItem(state, item) {
    if (state.inventory.indexOf(item) === -1) state.inventory.push(item);
  }

  function removeItem(state, item) {
    var at = state.inventory.indexOf(item);
    if (at !== -1) state.inventory.splice(at, 1);
  }

  /**
   * One click on a hotspot. Returns { line, event } where event is one of
   * 'none' | 'key' | 'chest' | 'wick' | 'oil' | 'lit'. Pure: mutates state.
   */
  function clickHotspot(state, id) {
    if (state.startedAt === null) state.startedAt = now();
    state.clicks += 1;

    if (id === 'hook') {
      if (state.hasKey) return { line: "The hook's empty now.", event: 'none' };
      state.hasKey = true;
      addItem(state, 'key');
      return { line: 'The brass key. The chest, then.', event: 'key' };
    }

    if (id === 'chest') {
      if (state.chestOpen) return { line: 'Empty now, just salt and old rope.', event: 'none' };
      if (!state.hasKey) {
        return { line: 'Locked tight. The brass key should fit — if I can find it.', event: 'none' };
      }
      state.chestOpen = true;
      state.hasWick = true;
      addItem(state, 'wick');
      return { line: 'A spare wick, still dry. The lamp needs oil too.', event: 'chest' };
    }

    if (id === 'lamp') {
      if (state.lit) return { line: 'The beam turns, steady and bright.', event: 'none' };
      if (!state.wickInstalled) {
        if (!state.hasWick) {
          return { line: "Dark. The wick's burnt down to nothing — the chest may hold a spare.", event: 'none' };
        }
        state.wickInstalled = true;
        state.hasWick = false;
        removeItem(state, 'wick');
        return { line: 'Wick in. Now it needs oil.', event: 'wick' };
      }
      if (!state.oilPoured) {
        state.oilPoured = true;
        return { line: "Oil's in, right to the brim. Now a flame.", event: 'oil' };
      }
      state.lit = true;
      state.wonAt = now();
      return { line: 'Light! The beam is out — the Maribel will see it.', event: 'lit' };
    }

    return { line: state.dialogue, event: 'none' };
  }

  /** Clicking an inventory item describes it; it never advances the puzzle. */
  function describeItem(state, item) {
    return ITEM_DESCRIPTIONS[item] || 'Nothing to say about that.';
  }

  function itemName(item) {
    return ITEM_NAMES[item] || item;
  }

  function isWon(state) {
    return state.lit;
  }

  function elapsedSeconds(state) {
    if (state.startedAt === null) return 0;
    var end = state.wonAt === null ? now() : state.wonAt;
    return Math.max(0, Math.round((end - state.startedAt) / 1000));
  }

  /** The fixed action script behind ?shot=play and ?shot=end: real clicks, no shortcuts. */
  function playScript() {
    return ['hook', 'chest', 'lamp', 'lamp'];
  }
  function endScript() {
    return ['hook', 'chest', 'lamp', 'lamp', 'lamp'];
  }

  var api = {
    createGame: createGame,
    clickHotspot: clickHotspot,
    describeItem: describeItem,
    itemName: itemName,
    isWon: isWon,
    elapsedSeconds: elapsedSeconds,
    playScript: playScript,
    endScript: endScript,
    ITEM_NAMES: ITEM_NAMES,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LighthouseState = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
