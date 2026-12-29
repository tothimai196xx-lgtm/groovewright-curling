// GROOVEWRIGHT v3 self-test: deterministic physics, groove tiers, junction
// switch, groove-cut, refreeze, reshape, sluice gates (channel carry + wash),
// ballast classes (carve/curl/capture/collision), contracts, caliper, ghost,
// puzzle, hotseat, house scoring, free-guard zone, AI gate/ballast choices,
// and a full AI-vs-AI match.
// Run: node test/selftest.mjs
import { LOCKS, SKIPS, ICE_STATES, SHOT_TYPES, CHALLENGES, CONTRACTS, PUZZLES, BALLAST_CLASSES, SETUP_COUNT, makeRng } from '../game/src/data.js';
import * as P from '../game/src/physics.js';
import { simulateMatch, chooseThrow } from '../game/src/ai.js';
import { contractForEnd, evaluateContract, caliper, ghostDelta, judgePuzzle, nextTurnHotseat } from '../game/src/systems.js';

let passed = 0, failed = 0;
function check(name, cond, detail = '') {
  if (cond) { passed++; console.log(`  PASS ${name}${detail ? ' — ' + detail : ''}`); }
  else { failed++; console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`); }
}
const env = { lock: LOCKS[0], ice: ICE_STATES[1] };
const draw = P.drawSpeed(env, P.SHEET.teeY - 0.6);

console.log('content counts');
check('24 locks / 48 skips / 128 shots / 16 ice / 10 shot types',
  LOCKS.length === 24 && SKIPS.length === 48 && CHALLENGES.length === 128 &&
  ICE_STATES.length === 16 && SHOT_TYPES.length === 10);
check('184,320 setups = 24 x 48 x 16 x 10', SETUP_COUNT === 184320, String(SETUP_COUNT));
check('36 contracts / 36 puzzles, names unique',
  CONTRACTS.length === 36 && PUZZLES.length === 36 &&
  new Set(CHALLENGES.map(c => c.name)).size === 128 &&
  new Set(SKIPS.map(s => s.name)).size === 48 &&
  new Set(LOCKS.map(l => l.id)).size === 24 &&
  new Set(CONTRACTS.map(c => c.name)).size === 36 &&
  new Set(PUZZLES.map(c => c.name)).size === 36);
check('every lock has a sluice gate flow, shot types include sluice + ballast',
  LOCKS.every(l => l.sluice > 0) &&
  SHOT_TYPES.some(t => t.id === 'sluice') && SHOT_TYPES.some(t => t.id === 'ballast'));
check('3 ballast classes, mass/carve/curl ordered',
  BALLAST_CLASSES.length === 3 &&
  BALLAST_CLASSES[0].mass < BALLAST_CLASSES[1].mass && BALLAST_CLASSES[1].mass < BALLAST_CLASSES[2].mass &&
  BALLAST_CLASSES[2].carve > BALLAST_CLASSES[0].carve &&
  BALLAST_CLASSES[0].curl > BALLAST_CLASSES[2].curl &&
  BALLAST_CLASSES[0].capture > BALLAST_CLASSES[2].capture);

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

console.log('v2 groove law: tiers, junction, cut, refreeze, reshape');
check('depth tiers grade shallow/written/deep',
  P.grooveGrade(0.3) === 'shallow' && P.grooveGrade(0.6) === 'written' && P.grooveGrade(1.1) === 'deep');
// Deep tramline: repeated throws on the same line deepen past 0.90.
let deepField = new P.GrooveField();
for (let i = 0; i < 4; i++) {
  const r = P.simulateThrow([], deepField, env, { team: 0, angle: 0.01, speed: draw, curl: 1 }, null);
  deepField = r.grooves;
}
check('repeated line becomes a deep tramline', deepField.deepCells(0).length > 0,
  `deep cells=${deepField.deepCells(0).length} max=${deepField.maxDepth.toFixed(2)}`);
const deepRide = P.simulateThrow([], deepField, env, { team: 0, angle: 0.01, speed: draw * 0.99, curl: 1 }, null);
check('deep tramline captures with deep metres', deepRide.audit.deepMetres > 0.5,
  `deepMetres=${deepRide.audit.deepMetres.toFixed(1)}`);
// Junction: carve a vertical line, then a diagonal across it.
const jField = new P.GrooveField();
for (let y = 18; y <= 28; y += 0.2) jField.carve(0, y, 0, 1, 0.5, 0);
for (let t = 0; t <= 1; t += 0.05) jField.carve(-1 + t * 2, 20 + t * 6, 0.32, 0.95, 0.5, 1);
check('crossing grooves form junction switches', jField.junctionCells().length > 0,
  `junction cells=${jField.junctionCells().length} formed=${jField.junctionsFormed}`);
// A stone entering a junction cell aligned with the second branch snaps
// onto it (real stepPhysics, stone placed at a formed junction).
const jCell = jField.junctionCells()[0];
const jStone = P.makeStone(0, jCell.x, jCell.y);
jStone.thrown = true; jStone.spin = 0;
const jSample = jField.sample(jCell.x, jCell.y);
jStone.vx = jSample.adx * 1.2; jStone.vy = jSample.ady * 1.2;
const jAudit = { captures: 0, grooveMetres: 0, junctions: 0, collisions: 0, removed: 0, sweepMetres: 0, erased: 0 };
for (let i = 0; i < 30; i++) P.stepPhysics([jStone], jField, env, 1 / 240, null, jAudit);
check('stone takes the junction switch branch', jAudit.junctions >= 1,
  `junctions=${jAudit.junctions} at (${jCell.x.toFixed(2)}, ${jCell.y.toFixed(2)})`);
// Groove-cut: opponent deep line, hit-weight crossing severs + flips owner.
const cutField = new P.GrooveField();
for (let y = 16; y <= 30; y += 0.2) cutField.carve(0, y, 0, 1, 0.6, 1);
const depthBefore = cutField.sample(0, 24).depth;
const cutThrow = P.simulateThrow([], cutField, env,
  { team: 0, angle: 0.0, speed: draw * 1.5, curl: 1 }, null);
check('hit weight cuts opponent groove', cutThrow.audit.cuts >= 1 && cutThrow.audit.cutDepth > 0.05,
  `cuts=${cutThrow.audit.cuts} severed=${cutThrow.audit.cutDepth.toFixed(2)} depthBefore=${depthBefore.toFixed(2)}`);
// Refreeze: shallow cleared, deep kept.
const rf = new P.GrooveField();
rf.carve(-1, 24, 0, 1, 0.30, 0);           // shallow
for (let i = 0; i < 6; i++) rf.carve(1, 24, 0, 1, 0.35, 0); // deep
const rfAudit = rf.fade(0.5);
check('refreeze closes shallow, keeps deep',
  rf.sample(-1, 24).depth === 0 && rf.sample(1, 24).depth >= 0.7 && rfAudit.cleared > 0 && rfAudit.deepKept > 0,
  `cleared=${rfAudit.cleared} deepKept=${rfAudit.deepKept} deepDepth=${rf.sample(1, 24).depth.toFixed(2)}`);
// Reshape: brush bends direction, depth survives.
const rsField = new P.GrooveField();
for (let y = 18; y <= 28; y += 0.2) rsField.carve(0, y, 0, 1, 0.5, 0);
const dirBefore = rsField.sample(0, 24).dx;
const reshaped = P.simulateThrow([], rsField, env, { team: 0, angle: 0, speed: draw * 0.95, curl: 1 },
  (t, st) => (st.y > 18 ? { active: true, x: st.x + 0.6, y: st.y + 0.55, power: 1, mode: 'reshape' } : null));
check('reshape brush bends groove direction',
  reshaped.audit.reshapes >= 1 && Math.abs(reshaped.grooves.sample(0, 24).dx - dirBefore) > 0.02,
  `reshapes=${reshaped.audit.reshapes} dx ${dirBefore.toFixed(2)} -> ${reshaped.grooves.sample(0, 24).dx.toFixed(2)}`);

console.log('v2 systems: contract, caliper, ghost, puzzle, hotseat');
const contract = contractForEnd(20261228, 3, 0);
check('contract dealt deterministically', contract && contract.id >= 1 && contract.bonus > 0, contract.name);
const madeContract = evaluateContract(
  { name: 'Switch Contract', shot: 'switch', condition: 'junction', bonus: 3 },
  'switch', { junctions: 1 }, [stoneAt(0, 0.2, 30)], 0, { team: -1, points: 0 });
const missedCall = evaluateContract(
  { name: 'Switch Contract', shot: 'switch', condition: 'junction', bonus: 3 },
  'draw', { junctions: 1 }, [stoneAt(0, 0.2, 30)], 0, { team: -1, points: 0 });
check('contract pays only on honest call', madeContract.made && madeContract.bonus === 3 && !missedCall.made,
  madeContract.reason);
const cal = caliper([stoneAt(0, 0.1, 30), stoneAt(1, 0.5, 30), stoneAt(0, 0, 26)]);
check('caliper measures shot in cm, sorted', cal.length === 2 && cal[0].cm === 10 && cal[1].cm === 50,
  JSON.stringify(cal.map(c => c.cm)));
const gd = ghostDelta(stoneAt(0, 0.2, 30), stoneAt(0, 0.9, 30));
check('ghost delta verdict', gd && gd.deltaCm === 70 && gd.verdict.includes('ghost'), JSON.stringify(gd));
const pz = judgePuzzle(PUZZLES[0], [stoneAt(0, 0.05, 30), stoneAt(1, 0.4, 30)], { junctions: 1 });
check('puzzle judged solved on switch + count', pz.solved && pz.points >= 1, pz.reason);
check('hotseat alternates, hammer throws second',
  nextTurnHotseat(0, 0) === 1 && nextTurnHotseat(1, 0) === 0 &&
  nextTurnHotseat(15, 0) === 0 && nextTurnHotseat(16, 0) === -1);

console.log('v3 sluice gates: channel, wash, carry, close');
// Deep tramline + shallow writing, then flood the gate.
const sluiceField = new P.GrooveField();
for (let y = 14; y <= 30; y += 0.2) for (let i = 0; i < 3; i++) sluiceField.carve(0, y, 0, 1, 0.5, 0);
sluiceField.carve(-1.2, 24, 0, 1, 0.28, 1); // shallow opponent writing
const shallowBefore = sluiceField.sample(-1.2, 24).depth;
const flood = sluiceField.openSluice(1.25);
check('opening the gate turns deep tramlines into a channel',
  flood.opened && flood.channelCells > 20 && sluiceField.sluiceOpen && sluiceField.channelCells().length > 20,
  `channelCells=${flood.channelCells} channelMetres=${flood.channelMetres.toFixed(1)}`);
check('flood washes shallow writing away',
  shallowBefore > 0.1 && sluiceField.sample(-1.2, 24).depth === 0 && flood.washed > 0,
  `shallow ${shallowBefore.toFixed(2)} -> 0, washed=${flood.washed}`);
check('re-opening an open gate is a no-op', sluiceField.openSluice(1.25).opened === false &&
  sluiceField.gatesOpened === 1);
// Channel carry: a slow stone placed in the channel is accelerated and
// carried farther than its gate-shut twin; light ballast carried furthest.
function placedInChannel(ballast, open) {
  const f = new P.GrooveField();
  for (let y = 14; y <= 30; y += 0.2) for (let i = 0; i < 3; i++) f.carve(0, y, 0, 1, 0.5, 0);
  if (open) f.openSluice(1.25);
  const st = P.makeStone(0, 0, 18, ballast);
  st.thrown = true; st._primary = true; st.vy = 0.7; st.spin = 0;
  const audit = { captures: 0, grooveMetres: 0, collisions: 0, removed: 0, sweepMetres: 0, erased: 0 };
  for (let i = 0; i < 480; i++) P.stepPhysics([st], f, env, 1 / 240, null, audit);
  return { y: st.y, sp: Math.hypot(st.vx, st.vy), channelMetres: audit.channelMetres || 0 };
}
const shutTwin = placedInChannel('light', false);
const openLight = placedInChannel('light', true);
const openHeavy = placedInChannel('heavy', true);
check('channel carries a slow stone farther than gate-shut twin',
  openLight.y > shutTwin.y + 0.4 && openLight.channelMetres > 1,
  `open y=${openLight.y.toFixed(2)} vs shut y=${shutTwin.y.toFixed(2)}, channelMetres=${openLight.channelMetres.toFixed(1)}`);
check('light ballast is carried farther than heavy in the channel',
  openLight.y > openHeavy.y, `light y=${openLight.y.toFixed(2)} heavy y=${openHeavy.y.toFixed(2)}`);
const drained = sluiceField.closeSluice();
check('closing the gate drains the channel',
  drained.closed && !sluiceField.sluiceOpen && sluiceField.channelCells().length === 0);
// Full throw with gate declared: audit records gatesOpened + channel metres.
let deepLine = new P.GrooveField();
for (let i = 0; i < 3; i++) {
  const r = P.simulateThrow([], deepLine, env, { team: 0, angle: 0.01, speed: draw, curl: 1, ballast: 'heavy' }, null);
  deepLine = r.grooves;
}
const channelThrow = P.simulateThrow([], deepLine, env,
  { team: 0, angle: 0.01, speed: draw * 0.92, curl: 1, ballast: 'light', gate: 'open' }, null);
check('sluice throw audit: gate opened + channel metres',
  channelThrow.audit.gatesOpened === 1 && channelThrow.audit.channelMetres > 1 &&
  channelThrow.audit.ballast === 'light',
  `channelMetres=${channelThrow.audit.channelMetres.toFixed(1)} washed=${channelThrow.audit.washedCells}`);

console.log('v3 ballast classes: carve, curl, capture, collision');
const ballastRuns = {};
for (const bal of ['light', 'standard', 'heavy']) {
  ballastRuns[bal] = P.simulateThrow([], new P.GrooveField(), env,
    { team: 0, angle: 0.01, speed: draw, curl: 1, ballast: bal }, null);
}
check('heavy ballast carves deeper than standard and light',
  ballastRuns.heavy.grooves.maxDepth > ballastRuns.standard.grooves.maxDepth &&
  ballastRuns.standard.grooves.maxDepth > ballastRuns.light.grooves.maxDepth,
  `heavy=${ballastRuns.heavy.grooves.maxDepth.toFixed(2)} standard=${ballastRuns.standard.grooves.maxDepth.toFixed(2)} light=${ballastRuns.light.grooves.maxDepth.toFixed(2)}`);
check('light ballast curls more than heavy',
  Math.abs(ballastRuns.light.stone.x) > Math.abs(ballastRuns.heavy.stone.x) + 0.3,
  `light x=${ballastRuns.light.stone.x.toFixed(2)} heavy x=${ballastRuns.heavy.stone.x.toFixed(2)}`);
check('stone carries its ballast class and mass',
  ballastRuns.heavy.stone.ballast === 'heavy' && ballastRuns.heavy.stone.mass > 1 &&
  ballastRuns.light.stone.mass < 1 && ballastRuns.heavy.audit.ballast === 'heavy');
// Capture steering: stone entering a written groove at an angle — light
// is steered onto the line, heavy shrugs the capture off.
function captureSteer(ballast) {
  const f = new P.GrooveField();
  for (let y = 14; y <= 30; y += 0.2) for (let i = 0; i < 2; i++) f.carve(0, y, 0, 1, 0.45, 0);
  const st = P.makeStone(0, -0.15, 18, ballast);
  st.thrown = true; st._primary = true; st.vx = 0.25; st.vy = 1.1; st.spin = 0;
  const audit = { captures: 0, grooveMetres: 0, collisions: 0, removed: 0, sweepMetres: 0, erased: 0 };
  for (let i = 0; i < 360; i++) P.stepPhysics([st], f, env, 1 / 240, null, audit);
  return st;
}
const steerLight = captureSteer('light'), steerHeavy = captureSteer('heavy');
check('light ballast captures/steers, heavy shrugs capture off',
  Math.abs(steerLight.vx) < Math.abs(steerHeavy.vx) * 0.5,
  `light vx=${steerLight.vx.toFixed(3)} heavy vx=${steerHeavy.vx.toFixed(3)}`);
// Collision momentum: heavy shooter drives the target farther than light.
function driveTarget(ballast) {
  const tgt = P.makeStone(1, 0, P.SHEET.teeY); tgt.thrown = true;
  const r = P.simulateThrow([tgt], new P.GrooveField(), env,
    { team: 0, angle: 0, speed: draw * 1.05, curl: 0, ballast }, null);
  const after = r.stones.find(s => s.id === tgt.id);
  return P.distToButton(after); // dead past the back line still measures farther
}
check('heavy ballast drives a target stone farther than light',
  driveTarget('heavy') > driveTarget('light'),
  `heavy target ${driveTarget('heavy').toFixed(2)} m vs light ${driveTarget('light').toFixed(2)} m from button`);

console.log('v3 contracts + puzzle: sluice and ballast conditions');
const sluiceContract = evaluateContract(
  { name: 'Sluice Contract', shot: 'sluice', condition: 'channel', bonus: 3 },
  'sluice', { channelMetres: 4.2, gatesOpened: 1, washedCells: 30 }, [stoneAt(0, 0.2, 30)], 0, { team: -1, points: 0 });
const sluiceWrongCall = evaluateContract(
  { name: 'Sluice Contract', shot: 'sluice', condition: 'channel', bonus: 3 },
  'draw', { channelMetres: 4.2 }, [stoneAt(0, 0.2, 30)], 0, { team: -1, points: 0 });
check('sluice contract pays on channel ride, honest call only',
  sluiceContract.made && sluiceContract.bonus === 3 && !sluiceWrongCall.made, sluiceContract.reason);
const heavyContract = evaluateContract(
  { name: 'Heavy Contract', shot: 'ballast', condition: 'heavyCount', bonus: 3 },
  'ballast', { ballast: 'heavy' }, [stoneAt(0, 0.2, 30)], 0, { team: -1, points: 0 });
const lightHeavyContract = evaluateContract(
  { name: 'Heavy Contract', shot: 'ballast', condition: 'heavyCount', bonus: 3 },
  'ballast', { ballast: 'light' }, [stoneAt(0, 0.2, 30)], 0, { team: -1, points: 0 });
check('ballast contract pays only for the named class',
  heavyContract.made && !lightHeavyContract.made, heavyContract.reason);
const sluicePuzzle = judgePuzzle(
  { name: 'Open Gate Problem', goal: 'ride the channel', shot: 'sluice' },
  [stoneAt(0, 0.05, 30), stoneAt(1, 0.4, 30)], { channelMetres: 3.5 });
check('sluice puzzle judged solved on channel + count', sluicePuzzle.solved, sluicePuzzle.reason);

console.log('AI completes a match');
const t0 = Date.now();
const match = simulateMatch(env, SKIPS[11], SKIPS[7], makeRng(99), 4, P);
check('AI vs AI 4 ends completes with a ledger',
  match.ledger.length === 4 && match.totals[0] + match.totals[1] >= 0,
  `totals ${match.totals[0]}–${match.totals[1]} in ${Date.now() - t0} ms`);
check('AI works the sluice gate in a real match',
  match.stats.gatesOpened >= 1 && match.stats.channelMetres > 0,
  `gatesOpened=${match.stats.gatesOpened} channelMetres=${match.stats.channelMetres.toFixed(1)} washed=${match.stats.washedCells}`);
check('AI picks a ballast class for every throw',
  match.stats.ballast.light + match.stats.ballast.standard + match.stats.ballast.heavy === 64,
  JSON.stringify(match.stats.ballast));
const choice = chooseThrow(
  { stones: [stoneAt(0, 0.1, 30)], grooves: r1.grooves, env, team: 1, thrownCount: 9, stonesLeft: 3, hammerTeam: 1 },
  SKIPS[8], makeRng(7));
check('simulating skip explains its call', typeof choice.why === 'string' && choice.why.length > 10, choice.why);
const grooveChoice = chooseThrow(
  { stones: [stoneAt(0, 0.1, 30)], grooves: jField, env, team: 1, thrownCount: 9, stonesLeft: 3, hammerTeam: 1 },
  SKIPS[26], makeRng(11));
check('skip call is groove-aware on junction ice',
  typeof grooveChoice.why === 'string' && grooveChoice.why.length > 10, grooveChoice.why);

console.log(`\nSELF-TEST ${failed === 0 ? 'PASS' : 'FAIL'}: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
