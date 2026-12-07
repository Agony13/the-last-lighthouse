// The Last Lighthouse — a make.fun point-and-click entry (Node 22, stdlib only).
//
// The game is this directory's game/ folder: one painted scene a desktop
// browser loads offline (game/index.html plus classic scripts under game/src/,
// no library and no network request). The program hands it in: it copies
// game/ and screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// The game: you are Wren, keeper of Gull Rock lighthouse. The great lamp is
// dark on the night the Maribel is due past the rocks. Find the brass key on
// its hook, open the old sea chest for a spare wick, fit the wick, pour the
// oil, strike a match — and the beam goes out. Three hotspots (the lamp, the
// chest, the key hook), a dialogue line, and an inventory strip that starts
// with an oil can and a box of matches.
//
// Serve it locally with a static server over game/, e.g.
//   python3 -m http.server 8080 --directory game
// then open http://localhost:8080. It also opens straight from file://.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (the kit's RULES.txt, Gate): the dossier text is
// capped at 160 KiB; screenshots are at most 4, each at most 256 KiB;
// game/ holds at most 993 files and directories and 48 MiB in all, every
// path at most 1000 bytes. A build that breaks one is refused here, on this
// machine, instead of at the gate.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = dossierRefusals(out, caps);
  console.error(
    found.length === 0
      ? `main.ts: no dossier.json written: ${err.message}`
      : [
          `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
          ...found.map((line) => `  ${line}`),
          `(buildDossier stopped at the first it met: ${err.message})`,
        ].join('\n'),
  );
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of `dir` under `caps`, one line
 * each. buildDossier itself stops at its first refusal; this lists them all
 * so one run shows everything to fix. It reads only directory listings,
 * file sizes and each screenshot's first 8 bytes.
 */
function dossierRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');

  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
  } else {
    let entries = 0;
    let bytes = 0;
    const stack: string[] = [''];
    let indexBytes: number | null = null;
    while (stack.length > 0) {
      const rel = stack.pop()!;
      let listing: ReturnType<typeof readdirSync>;
      try {
        listing = readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true });
      } catch {
        found.push(`dossier: game/${rel === '' ? '' : rel + '/'} cannot be read`);
        continue;
      }
      for (const e of listing) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
          found.push(`dossier cap: game/${path} is a path of ${n(Buffer.byteLength(path))} bytes (max ${n(caps.game_path_max_bytes ?? 1000)})`);
        }
        entries++;
        const st = statSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') indexBytes = st.size;
        } else found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
    if (entries > (caps.game_max_files ?? Infinity)) found.push(`dossier cap: game/ has ${n(entries)} files and directories (max ${n(caps.game_max_files ?? Infinity)})`);
    if (bytes > (caps.game_max_bytes ?? Infinity)) found.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max ${n(caps.game_max_bytes ?? Infinity)})`);
    if (indexBytes === null) found.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
    else if (indexBytes > 1048576) found.push(`dossier cap: game/index.html is ${n(indexBytes)} bytes (max 1,048,576)`);
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = caps.screenshots?.max ?? 4;
  const maxShotBytes = caps.screenshots?.max_bytes ?? 262144;
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const path = join(shotsDir, name);
      const size = statSync(path).size;
      if (size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max ${n(maxShotBytes)})`);
      const head = readFileSync(path).subarray(0, 8);
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return found;
}

function isDir(path: string): boolean {
  try {
    return statSync(path).isDirectory();
  } catch {
    return false;
  }
}
