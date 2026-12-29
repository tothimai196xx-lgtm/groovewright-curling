// GROOVEWRIGHT v3 hand-in program (Node 22, standard library only).
// The game is game/ — static files a desktop browser plays offline:
// a top-down curling sheet on frozen canal locks where stones carve
// tiered grooves, crossings become junction switches, hit weight cuts
// an opponent's groove, shallow writing refreezes shut, and a reshape
// brush bends a line. v3: sluice gates flood deep tramlines into
// carrying channels, and light/standard/heavy ballast classes change
// carve, curl, capture and collisions. Contracts, ghost, caliper, 2P.
// This program copies game/ and screenshots/ beside it into
// /output (or MAKEFUN_OUTPUT_DIR locally) and writes the dossier the judge
// reads, using the vendored make.fun library unchanged.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const TITLE = 'GROOVEWRIGHT v3: open the sluice gate — deep grooves run as channels, ballast stones carve or curl; 24 locks, 48 skips, 128 shots, 184,320 setups';

function countTree(dir: string): { files: number; bytes: number } {
  let files = 0, bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const sub = countTree(path);
      files += sub.files; bytes += sub.bytes;
    } else if (entry.isFile()) {
      files++; bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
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
    if (err instanceof DossierError) {
      console.error(`main.ts: dossier refused: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
  const game = countTree(join(here, 'game'));
  const shots = readdirSync(join(here, 'screenshots')).filter(n => !n.startsWith('.'));
  console.log(TITLE);
  console.log(`game/: ${game.files} files, ${game.bytes} bytes · screenshots/: ${shots.length} (${shots.sort().join(', ')})`);
  console.log(`dossier.json written to ${join(out, 'dossier.json')}`);
}

// Content audit printed on every run: the counts in the title are read back
// out of the shipped data module, so the hand-in can never claim a lock,
// skip, shot, ice state or shot type the game does not actually contain.
async function auditCounts(): Promise<void> {
  const data = await import('./game/src/data.js');
  const counts = {
    locks: data.LOCKS.length,
    skips: data.SKIPS.length,
    challenges: data.CHALLENGES.length,
    iceStates: data.ICE_STATES.length,
    shotTypes: data.SHOT_TYPES.length,
    setups: data.SETUP_COUNT,
    contracts: data.CONTRACTS.length,
    puzzles: data.PUZZLES.length,
    ballastClasses: data.BALLAST_CLASSES.length,
  };
  const expected = { locks: 24, skips: 48, challenges: 128, iceStates: 16, shotTypes: 10, setups: 184320, contracts: 36, puzzles: 36, ballastClasses: 3 };
  for (const [key, want] of Object.entries(expected)) {
    const got = counts[key as keyof typeof counts];
    if (got !== want) throw new Error(`content audit: ${key} is ${got}, title claims ${want}`);
  }
  console.log(`content audit: ${counts.locks} locks × ${counts.skips} skips × ${counts.iceStates} ice × ${counts.shotTypes} shots = ${counts.setups.toLocaleString('en-US')} setups, ${counts.challenges} named shots, ${counts.contracts} contracts, ${counts.puzzles} puzzles, ${counts.ballastClasses} ballast classes — matches title`);
}

handIn();
if (!process.exitCode) await auditCounts();
