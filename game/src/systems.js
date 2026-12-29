// GROOVEWRIGHT v3 second-order systems: the ledger layer over the groove
// law. Called-shot contracts (call it before you throw it), ghost/what-if
// replay (your last line vs the no-sweep line), house caliper (measured
// distances to the button), puzzle problems (set positions, one throw),
// and 2P hotseat turn order. Pure functions where possible so the
// self-test can prove each system without a browser.
import { CONTRACTS, PUZZLES, makeRng } from './data.js';
import { SHEET, distToButton, inHouse, inFreeGuardZone, scoreEnd } from './physics.js';

// ---------- called-shot contracts ----------
export function contractForEnd(seed, end, team) {
  const rng = makeRng(seed + end * 131 + team * 17);
  return CONTRACTS[Math.floor(rng() * CONTRACTS.length)];
}

// Judge a contract after a throw. `calledShot` is the shot type the player
// declared before throwing; the contract only pays on an honest call.
export function evaluateContract(contract, calledShot, audit, stones, team, beforeScore) {
  if (!contract) return { made: false, bonus: 0, reason: 'no contract called' };
  if (calledShot !== contract.shot) {
    return { made: false, bonus: 0, reason: `called ${calledShot}, contract wanted ${contract.shot}` };
  }
  const score = scoreEnd(stones);
  const counting = score.team === team && score.points > 0;
  const steal = counting && beforeScore && beforeScore.team !== team;
  const checks = {
    count: counting,
    count2: counting && score.points >= 2,
    deepRide: (audit.deepMetres || 0) > 1.2,
    ride6: (audit.grooveMetres || 0) > 6,
    junction: (audit.junctions || 0) >= 1,
    junctionCount: (audit.junctions || 0) >= 1 && counting,
    cut: (audit.cuts || 0) >= 1,
    cutCount: (audit.cuts || 0) >= 1 && counting,
    removed: (audit.removed || 0) >= 1,
    removed2: (audit.removed || 0) >= 2,
    guard: stones.some(s => s.live && s.team === team && inFreeGuardZone(s)),
    steal,
    countNoSweep: counting && (audit.sweepMetres || 0) < 0.3,
    reshape: (audit.reshapes || 0) >= 1,
    erased: (audit.erased || 0) > 0.25,
    // v3 sluice + ballast conditions
    channel: (audit.channelMetres || 0) > 1.5,
    channel6: (audit.channelMetres || 0) > 6,
    channelCount: (audit.channelMetres || 0) > 1.5 && counting,
    channelSteal: (audit.channelMetres || 0) > 1.5 && steal,
    washed: (audit.washedCells || 0) > 0,
    gateOpened: (audit.gatesOpened || 0) >= 1,
    heavyCount: audit.ballast === 'heavy' && counting,
    heavyDeep: audit.ballast === 'heavy' && (audit.deepMetres || 0) > 0.5,
    heavyCut: audit.ballast === 'heavy' && (audit.cuts || 0) >= 1,
    lightRide: audit.ballast === 'light' && (audit.grooveMetres || 0) > 1.5,
    lightCapture: audit.ballast === 'light' && (audit.captures || 0) >= 1,
  };
  const made = !!checks[contract.condition];
  return {
    made, bonus: made ? contract.bonus : 0,
    reason: made ? `${contract.name} made (+${contract.bonus} contract pts)`
      : `${contract.name} missed (${contract.condition})`,
  };
}

// ---------- house caliper ----------
export function caliper(stones) {
  return stones
    .filter(s => s.live && inHouse(s))
    .map(s => ({ id: s.id, team: s.team, cm: Math.round(distToButton(s) * 100), x: s.x, y: s.y }))
    .sort((a, b) => a.cm - b.cm);
}
export function caliperLine(stones) {
  const rows = caliper(stones);
  if (!rows.length) return 'caliper: house empty';
  const shot = rows[0];
  const margin = rows.length > 1 ? `, next ${rows[1].cm} cm` : '';
  return `caliper: shot ${shot.cm} cm from button${margin}`;
}

// ---------- ghost / what-if replay ----------
// Compare the real rest position with the ghost (same throw, no sweeping,
// or the previous throw's line). Positive delta = real stone finished
// closer to the button than the ghost.
export function ghostDelta(realStone, ghostStone) {
  if (!realStone || !ghostStone) return null;
  const realCm = Math.round(distToButton(realStone) * 100);
  const ghostCm = Math.round(distToButton(ghostStone) * 100);
  return {
    realCm, ghostCm, deltaCm: ghostCm - realCm,
    verdict: ghostCm - realCm > 4 ? 'brush beat the ghost'
      : realCm - ghostCm > 4 ? 'ghost line was better' : 'dead level with the ghost',
  };
}

// ---------- puzzle problems ----------
export function puzzleSetup(puzzle) {
  return puzzle.stones.map(([team, x, y]) => ({ team, x, y }));
}
export function judgePuzzle(puzzle, stones, audit) {
  const score = scoreEnd(stones);
  const counting = score.team === 0 && score.points > 0;
  const byShot = {
    switch: (audit.junctions || 0) >= 1 && counting,
    cut: (audit.cuts || 0) >= 1 && counting,
    groove: (audit.grooveMetres || 0) > 1.0 && counting,
    freeze: counting,
    raise: counting,
    takeout: counting && (audit.removed || 0) >= 1,
    guard: stones.some(s => s.live && s.team === 0 && inFreeGuardZone(s)),
    draw: counting,
    sluice: (audit.channelMetres || 0) > 1.0 && counting,
    ballast: counting,
  };
  const solved = !!byShot[puzzle.shot];
  return {
    solved, points: score.team === 0 ? score.points : 0,
    reason: solved ? `Puzzle solved: ${puzzle.name}` : `Puzzle unsolved: ${puzzle.goal}`,
  };
}
export function puzzleById(id) { return PUZZLES.find(p => p.id === id) || PUZZLES[0]; }

// ---------- 2P hotseat ----------
export function nextTurnHotseat(thrownInEnd, hammer) {
  // Both keepers share the sheet: first thrower is the non-hammer team,
  // then strictly alternating; returns -1 when the end is complete.
  if (thrownInEnd >= SHEET.stonesPerEnd * 2) return -1;
  const first = 1 - hammer;
  return thrownInEnd % 2 === 0 ? first : 1 - first;
}
export function turnLabel(mode2P, turnTeam, skipName) {
  if (mode2P) return turnTeam === 0 ? 'Keeper 1 (Brass) to throw' : 'Keeper 2 (Slate) to throw';
  return turnTeam === 0 ? 'your stone' : `${skipName} to throw`;
}
