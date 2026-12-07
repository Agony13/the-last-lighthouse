[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Agony13/the-last-lighthouse/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)
[![Reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Agony13/the-last-lighthouse/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000)

# The Last Lighthouse

A complete, original point and click game for the make.fun bounty
"Make the best point and click game". It plays offline in a desktop browser
from its own files — no library, no network request.

You are Wren, keeper of Gull Rock lighthouse. The great lamp is dark on the
night the Maribel is due past the rocks. Take the brass key from its hook,
open the old sea chest for a spare wick, fit the wick, pour the oil, strike
a match — and the beam goes out.

## What's in the scene

- A painted scene: stormy night, the lighthouse, the keeper's cottage, the
  sea and the Maribel, with Wren standing on the path in a yellow oilskin.
- Three hotspots that look usable: the Great Lamp, the Old Sea Chest and the
  Brass Key Hook — each with a pulsing ring and a label.
- A dialogue line from Wren, updated by everything you click.
- An inventory strip: an oil can and a box of matches from the start, the
  brass key and the spare wick joining as you find them.
- Sounds, all synthesized with WebAudio (no audio files): clicks, the key,
  the lock, the oil, the match and the win chime. M to mute.

## Play

Click a hotspot, or press 1 (lamp), 2 (chest), 3 (key hook). Click an
inventory item to hear what Wren says about it. R restarts. The lamp needs,
in order: a wick, oil, a flame. Light it and the Maribel is safe.

## Files

- `game/index.html` — the painted scene (inline SVG), dialogue box and
  inventory strip.
- `game/src/state.js` — the puzzle state machine (no DOM; unit-tested).
- `game/src/main.js` — page wiring: hotspots, inventory, dialogue, timer.
- `game/src/shots.js` — the `?shot=start|play|end` scenes for screenshots.
- `game/src/audio.js` — synthesized sounds.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`, the kit's copy, unchanged).
- `test/test-game.js` — Node tests for the puzzle logic and the static
  checks (`node test/test-game.js`).

## Run

Serve `game/` over HTTP, or open `game/index.html` straight from disk:

    python3 -m http.server 8080 --directory game

Hand in:

    mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

## License

MIT — see LICENSE.
