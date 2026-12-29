// GROOVEWRIGHT self-test: deterministic physics, groove capture + erasure,
// house scoring, free-guard zone, and a full AI-vs-AI match.
// Run: node test/selftest.mjs
import { LOCKS, SKIPS, ICE_STATES, SHOT_TYPES, CHALLENGES, SETUP_COUNT, makeRng } from '../game/src/data.js';
import * as P from '../game/src/physics.js';
import { simulateMatch, chooseThrow } from '../game/src/ai.js';

let passed = 0, failed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  PASS ${name}${detail ? ' — ' + detail : ''}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`); }
}
const env = { lock: LOCKS[0], ice: ICE_STATES[1] };
const draw = P.drawSpeed(env, P.SHEET.teeY - 0.6);

console.log('content counts');
check('12 locks / 24 skips / 48 shots / 8 ice / 6 shot types',
  LOCKS.length === 12 && SKIPS.length === 24 && CHALLENGES.length === 48 &&
  ICE_STATES.length === 8 && SHOT_TYPES.length === 6);
check('13,824 setups', SETUP_COUNT === 13824, String(SETUP_COUNT));

console.log('deterministic physics');
const spec = { team: 0, angle: 0.01, speed: draw, curl: 1 };
const r1 = P.simulateThrow([], new P.GrooveField(), env, spec, null);
const r2 = P.simulateThrow([], new P.GrooveField(), env, spec, null);
check('same throw, same rest position',
  Math.abs(r1.stone.x - r2.stone.x) < 1e-9 && Math.abs(r1.stone.y - r2.stone.y) < 1e-9,
  `rest (${r1.stone.x.toFixed(3)}, ${r1.stone.y.toFixed(3)})`);
check('draw weight reaches the house', P.inHouse(r1.stone), `${(P.distToButton(r1.stone) * 100).toFixed(0)} cm from button`);
const rOut = P.simulateThrow([], new P.GrooveField(), env, { ...spec, angle: -0.01, curl: -1 }, null);
check('opposite turn curls the other way', Math.sign(r1.stone.x) !== Math.sign(rOut.stone.x),
  `in-turn x=${r1.stone.x.toFixed(2)} out-turn x=${rOut.stone.x.toFixed(2)}`);

console.log('groove writing, riding, erasing');
check('first stone carves a groove', r1.grooves.maxDepth > 0.3, `max depth ${r1.grooves.maxDepth.toFixed(2)}`);
const ride = P.simulateThrow(r1.stones, r1.grooves, env, { team: 1, angle: 0.01, speed: draw * 0.99, curl: -1 }, null);
check('second stone is captured by the groove', ride.audit.captures >= 1 && ride.audit.grooveMetres > 0.5,
  `captures=${ride.audit.captures} grooveMetres=${ride.audit.grooveMetres.toFixed(1)}`);
const swept = P.simulateThrow(r1.stones, r1.grooves, env, { team: 1, angle: 0.01, speed: draw * 0.99, curl: -1 },
  (t, st) => (st.y > 14 ? { active: true, x: st.x, y: st.y + 0.55, power: 1 } : null));
check('sweeping erases groove depth', swept.audit.erased > 0.05 && swept.audit.sweepMetres > 1,
  `erased=${swept.audit.erased.toFixed(2)} sweepMetres=${swept.audit.sweepMetres.toFixed(1)}`);
check('swept stone runs farther than unswept twin',
  swept.stone.y > ride.stone.y, `swept y=${swept.stone.y.toFixed(2)} vs ride y=${ride.stone.y.toFixed(2)}`);

console.log('collisions + take-out');
const target = P.makeStone(1, 0, P.SHEET.teeY); target.thrown = true;
const hit = P.simulateThrow([target], new P.GrooveField(), env,
  { team: 0, angle: 0, speed: draw * 1.45, curl: 1 }, null);
const targetAfter = hit.stones.find(s => s.id === target.id);
check('take-out collides and moves the target',
  hit.audit.collisions >= 1 && (!targetAfter.live || P.distToButton(targetAfter) > 0.8),
  `collisions=${hit.audit.collisions} target live=${targetAfter.live}`);

console.log('house scoring');
function stoneAt(team, x, y) { const s = P.makeStone(team, x, y); s.thrown = true; return s; }
let sc = P.scoreEnd([stoneAt(0, 0.1, 30), stoneAt(0, 0.5, 30.4), stoneAt(1, 1.2, 30)]);
check('two closer stones score two', sc.team === 0 && sc.points === 2);
sc = P.scoreEnd([stoneAt(1, 0.05, 30), stoneAt(0, 0.4, 30)]);
check('shot stone steals the end', sc.team === 1 && sc.points === 1);
sc = P.scoreEnd([stoneAt(0, 0, 26)]);
check('guard alone blanks the end', sc.team === -1 && sc.points === 0);
check('free-guard zone detection', P.inFreeGuardZone(stoneAt(1, 0, 27)) && !P.inFreeGuardZone(stoneAt(1, 0, 30)));

console.log('AI completes a match');
const t0 = Date.now();
const match = simulateMatch(env, SKIPS[11], SKIPS[7], makeRng(99), 4, P);
check('AI vs AI 4 ends completes with a ledger',
  match.ledger.length === 4 && match.totals[0] + match.totals[1] >= 0,
  `totals ${match.totals[0]}–${match.totals[1]} in ${Date.now() - t0} ms`);
const choice = chooseThrow(
  { stones: [stoneAt(0, 0.1, 30)], grooves: r1.grooves, env, team: 1, thrownCount: 9, stonesLeft: 3, hammerTeam: 1 },
  SKIPS[8], makeRng(7));
check('simulating skip explains its call', typeof choice.why === 'string' && choice.why.length > 10, choice.why);

console.log(`\nSELF-TEST ${failed === 0 ? 'PASS' : 'FAIL'}: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
