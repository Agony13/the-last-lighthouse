// Node tests for The Last Lighthouse. Run: node test/test-game.js
// Loads game/src/state.js (pure logic, no DOM) and checks the puzzle chain,
// plus static checks on the shipped files: no external references, no eval,
// hotspots/dialogue/inventory present in the page.
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const S = require(path.join(root, 'game', 'src', 'state.js'));

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  ok  ' + name); }
  else { fail++; console.log('FAIL  ' + name + (extra !== undefined ? ' :: ' + JSON.stringify(extra) : '')); }
}

// --- puzzle chain ---
let g = S.createGame();
check('starts with oil + matches', JSON.stringify(g.inventory) === '["oil","matches"]');
check('starts unlit', !S.isWon(g) && g.clicks === 0);

let r = S.clickHotspot(g, 'lamp');
check('lamp without wick refuses', r.event === 'none' && !g.lit, r);
check('lamp without wick mentions wick', /wick/i.test(r.line), r.line);

r = S.clickHotspot(g, 'chest');
check('locked chest refuses', r.event === 'none' && !g.chestOpen, r);
check('locked chest mentions key', /key/i.test(r.line), r.line);

r = S.clickHotspot(g, 'hook');
check('hook gives key', r.event === 'key' && g.hasKey && g.inventory.includes('key'), r);
r = S.clickHotspot(g, 'hook');
check('hook twice is a no-op', r.event === 'none', r);

r = S.clickHotspot(g, 'chest');
check('chest opens with key', r.event === 'chest' && g.chestOpen && g.hasWick, r);
check('chest gives wick', g.inventory.includes('wick'), g.inventory);

r = S.clickHotspot(g, 'lamp');
check('lamp installs wick', r.event === 'wick' && g.wickInstalled && !g.hasWick, r);
check('wick leaves inventory', !g.inventory.includes('wick'), g.inventory);

r = S.clickHotspot(g, 'lamp');
check('lamp pours oil', r.event === 'oil' && g.oilPoured, r);

r = S.clickHotspot(g, 'lamp');
check('lamp lights and wins', r.event === 'lit' && S.isWon(g), r);
check('win takes 8 clicks', g.clicks === 8, g.clicks);

r = S.clickHotspot(g, 'lamp');
check('lit lamp is a no-op', r.event === 'none' && S.isWon(g), r);

// --- alternate order: chest before hook stays locked, lamp first is fine ---
g = S.createGame();
S.clickHotspot(g, 'chest');
check('chest first stays locked', !g.chestOpen && !g.hasWick);
S.clickHotspot(g, 'hook');
S.clickHotspot(g, 'chest');
check('then hook + chest opens', g.chestOpen && g.hasWick);

// --- ?shot= scripts drive the same real clicks ---
g = S.createGame();
for (const id of S.playScript()) S.clickHotspot(g, id);
check('play script leaves lamp one click from lit', g.wickInstalled && g.oilPoured && !g.lit, g);
check('play script holds key + oil + matches', g.inventory.includes('key') && g.inventory.includes('oil'), g.inventory);
g = S.createGame();
for (const id of S.endScript()) S.clickHotspot(g, id);
check('end script wins', S.isWon(g));

// --- item descriptions ---
check('oil describes', /Lamp oil/.test(S.describeItem(g, 'oil')));
check('matches describe', /matches/.test(S.describeItem(g, 'matches')));
check('item names', S.itemName('key') === 'Brass Key' && S.itemName('wick') === 'Spare Wick');

// --- static checks on the shipped page ---
const html = fs.readFileSync(path.join(root, 'game', 'index.html'), 'utf8');
check('no external URL in page', !/https?:\/\/[^"'\s]/.test(html) && !/src="http/.test(html));
check('no protocol-relative URL', !/["']\/\//.test(html));
check('no fetch()', !/\bfetch\s*\(/.test(html));
check('no eval / new Function', !/\beval\s*\(/.test(html) && !/new Function/.test(html));
check('no cookie / service worker', !/document\.cookie/.test(html) && !/serviceWorker/.test(html));
check('three hotspots', (html.match(/data-hotspot="/g) || []).length === 3);
check('hotspots are lamp/chest/hook', /data-hotspot="lamp"/.test(html) && /data-hotspot="chest"/.test(html) && /data-hotspot="hook"/.test(html));
check('dialogue line present', /id="dialogue-line"/.test(html));
check('inventory strip present', /id="inventory"/.test(html));
check('two starting items', /id="inv-oil"/.test(html) && /id="inv-matches"/.test(html));
check('four classic scripts, no modules', (html.match(/<script src=/g) || []).length === 4 && !/type="module"/.test(html));
check('win banner present', /id="win-banner"/.test(html));

for (const f of ['src/state.js', 'src/main.js', 'src/shots.js', 'src/audio.js']) {
  const src = fs.readFileSync(path.join(root, 'game', f), 'utf8');
  check(f + ' has no external URL', !/https?:\/\/[^"'\s]/.test(src));
  check(f + ' has no eval', !/\beval\s*\(/.test(src) && !/new Function/.test(src));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
