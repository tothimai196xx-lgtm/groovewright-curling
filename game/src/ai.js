// The simulating skip: candidate throws are actually played through the
// groove field (physics.simulateThrow) and scored by the position they
// leave. Personality bends the scoring — a groove-trusting skip pays for
// lines that ride written ice, an eraser pays for scrubbing yours away,
// a hitter pays for stones removed. v2: skips also aim at junction
// switches, throw hit-weight groove-cuts across your tramline, pay extra
// for deep-groove metres, and avoid riding your deep groove unless they
// trust it enough to steal it. v3: skips also work the sluice gate —
// opening it to flood deep tramlines into a carrying channel (and wash
// your shallow writing), closing it against your channel — and pick a
// ballast class per throw: heavy to cut/take out/write, light to curl,
// capture and ride the channel. Execution error comes from nerve.
import { SHEET, simulateThrow, scoreEnd, distToButton, inHouse, inFreeGuardZone, drawSpeed, clamp } from './physics.js';
import { ballastById } from './data.js';

// Position value from `team`'s point of view after a simulated throw.
export function evaluatePosition(stones, team, ctx) {
  const score = scoreEnd(stones);
  let v = 0;
  if (score.team === team) v += 2.2 + score.points * 1.55;
  else if (score.team !== -1) v -= 2.2 + score.points * 1.55;
  for (const s of stones) {
    if (!s.live) continue;
    const d = distToButton(s);
    const mine = s.team === team ? 1 : -1;
    if (inHouse(s)) v += mine * Math.max(0, 1.5 - d * 0.62);
    else if (inFreeGuardZone(s)) v += mine * (0.34 + ctx.guardBias * 0.30) * (Math.abs(s.x) < 0.7 ? 1.25 : 0.8);
    else if (s.y > SHEET.hogY - 2) v += mine * 0.08;
  }
  // Shot stone bonus: holding shot with hammer coming is worth real points.
  const live = stones.filter(s => s.live && inHouse(s)).sort((a, b) => distToButton(a) - distToButton(b));
  if (live.length) v += (live[0].team === team ? 0.9 : -0.9);
  return v;
}

function candidateThrows(state, skip) {
  const { stones, env, team, stonesLeft, hammerTeam } = state;
  const out = [];
  const draw = drawSpeed(env, SHEET.teeY - 0.6);
  const targets = [];
  const opp = stones.filter(s => s.live && s.team !== team);
  const mine = stones.filter(s => s.live && s.team === team);
  const oppHouse = opp.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  const myGuards = mine.filter(inFreeGuardZone);

  // Draws to spots in/around the house (both turns).
  for (const tx of [-0.85, -0.4, 0, 0.4, 0.85]) for (const ty of [SHEET.teeY - 0.9, SHEET.teeY, SHEET.teeY + 0.8]) {
    targets.push({ kind: 'draw', tx, ty, speedMul: 1 });
  }
  // Guards in front (centre + corners), weighted by guardBias.
  for (const tx of [-1.05, -0.45, 0, 0.45, 1.05]) {
    targets.push({ kind: 'guard', tx, ty: SHEET.hogY + 2.4 + Math.abs(tx), speedMul: 0.90 });
  }
  // Take-outs / freezes on opponent house stones; raises on my guards.
  for (const t of oppHouse.slice(0, 3)) {
    targets.push({ kind: 'takeout', tx: t.x, ty: t.y, speedMul: 1.32 + skip.aggression * 0.25, targetId: t.id });
    targets.push({ kind: 'freeze', tx: t.x, ty: t.y - 0.30, speedMul: 1.0, targetId: t.id });
  }
  for (const g of myGuards.slice(0, 2)) {
    targets.push({ kind: 'raise', tx: g.x, ty: g.y, speedMul: 1.16, targetId: g.id });
  }
  // Peel opponent guards when chasing.
  for (const g of opp.filter(inFreeGuardZone).slice(0, 2)) {
    targets.push({ kind: 'takeout', tx: g.x, ty: g.y, speedMul: 1.38, targetId: g.id });
  }
  // Blank-the-end throw-through for patient skips holding hammer late.
  if (hammerTeam === team && stonesLeft <= 2 && skip.patience > 0.6) {
    targets.push({ kind: 'through', tx: 0, ty: SHEET.backY + 2, speedMul: 1.5 });
  }
  // v2 groove law: aim through junction switches toward the house, and
  // throw hit-weight cuts across the opponent's deep tramline.
  const grooves = state.grooves;
  if (grooves) {
    for (const j of grooves.junctionCells().filter(c => c.y > 16 && c.y < 29).slice(0, 3)) {
      targets.push({ kind: 'switch', tx: j.x * 0.4, ty: SHEET.teeY - 0.4, speedMul: 1.0, viaX: j.x, viaY: j.y });
    }
    const oppDeep = grooves.deepCells(1 - team).filter(c => c.y > 18 && c.y < 30);
    if (oppDeep.length && (skip.cutBias ?? skip.aggression) > 0.35) {
      const mid = oppDeep[Math.floor(oppDeep.length / 2)];
      targets.push({ kind: 'cut', tx: mid.x, ty: Math.min(SHEET.teeY, mid.y + 3), speedMul: 1.42, viaX: mid.x, viaY: mid.y });
    }
    const myDeep = grooves.deepCells(team).filter(c => c.y > 18 && c.y < 30);
    if (myDeep.length && skip.grooveTrust > 0.5) {
      const mid = myDeep[Math.floor(myDeep.length / 2)];
      targets.push({ kind: 'groove', tx: mid.x * 0.5, ty: SHEET.teeY, speedMul: 0.98, viaX: mid.x, viaY: mid.y });
    }
    // v3 sluice law: ride a running channel, open the gate to make one
    // from deep tramlines, or close it against the opponent's channel.
    const sluiceTrust = skip.sluiceTrust ?? skip.grooveTrust;
    if (grooves.sluiceOpen) {
      const chan = grooves.channelCells().filter(c => c.y > 14 && c.y < 29.5);
      if (chan.length > 4) {
        const mid = chan[Math.floor(chan.length / 2)];
        targets.push({ kind: 'sluice', tx: mid.x * 0.5, ty: SHEET.teeY - 0.2, speedMul: 0.86, viaX: mid.x, viaY: mid.y });
      }
      const oppChan = chan.filter(c => c.owner === 1 - team).length;
      const myChan = chan.filter(c => c.owner === team).length;
      if (oppChan > myChan + 4) {
        targets.push({ kind: 'gateclose', tx: 0, ty: SHEET.teeY, speedMul: 1.0, gate: 'close' });
      }
    } else if (sluiceTrust > 0.35) {
      const deep = grooves.deepCells().filter(c => c.y > 14 && c.y < 29.5);
      if (deep.length > 6) {
        const mid = deep[Math.floor(deep.length / 2)];
        targets.push({ kind: 'sluice', tx: mid.x * 0.5, ty: SHEET.teeY - 0.2, speedMul: 0.88, viaX: mid.x, viaY: mid.y, gate: 'open' });
      }
    }
  }

  // Ballast class per kind: heavy writes/cuts/hits, light curls/captures/
  // rides channels; personality adds its favourite class to plain draws.
  const ballastFor = (kind) => {
    if (kind === 'takeout' || kind === 'cut' || kind === 'raise' || kind === 'through') return ['heavy'];
    if (kind === 'sluice' || kind === 'groove' || kind === 'switch') return ['light', 'standard'];
    if (kind === 'guard') return [(skip.ballastBias ?? 0) < -0.3 ? 'standard' : 'heavy'];
    if (kind === 'draw' && (skip.ballastBias ?? 0) > 0.5) return ['heavy'];
    if (kind === 'draw' && (skip.ballastBias ?? 0) < -0.5) return ['light'];
    return ['standard'];
  };
  for (const t of targets) {
    for (const curl of [1, -1]) for (const ballast of ballastFor(t.kind)) {
      // Aim: solve angle so curl brings it to tx; crude but the simulation
      // judges the real result, and we keep the best simulated outcome.
      // Ballast scales curl drift and the weight needed to die at ty.
      const bal = ballastById(ballast);
      const dist = Math.max(4, t.ty - 0.6);
      const curlDrift = env.ice.curl * 9.5 * curl * bal.curl; // metres of late curl
      const aimX = t.tx + curlDrift * 0.82;
      const angle = Math.atan2(aimX, dist);
      const speed = drawSpeed(env, dist) * t.speedMul * Math.sqrt(bal.friction) * (t.kind === 'guard' ? 0.985 : 1);
      out.push({ ...t, curl, angle, speed, team, ballast });
    }
  }
  return out;
}

// Choose a throw for `skip`. rng supplies execution error (nerve-scaled).
// Returns {spec, kind, audit, value, why} — why feeds the audit strip.
export function chooseThrow(state, skip, rng) {
  const { stones, grooves, env, team, thrownCount } = state;
  const ctx = { guardBias: skip.guardBias };
  const before = evaluatePosition(stones, team, ctx);
  let best = null;
  for (const cand of candidateThrows(state, skip)) {
    // Free-guard-zone: early take-outs that would remove a protected guard
    // are illegal; the simulator restores, so simply skip peel candidates.
    if (thrownCount < 4 && cand.kind === 'takeout') {
      const tgt = stones.find(s => s.id === cand.targetId);
      if (tgt && inFreeGuardZone(tgt)) continue;
    }
    const sim = simulateThrow(stones, grooves, env, cand, null, 1 / 120);
    let value = evaluatePosition(sim.stones, team, ctx) - before;
    // Personality: groove riders pay for captures; hitters for removals.
    value += Math.min(sim.audit.grooveMetres, 10) * 0.10 * skip.grooveTrust;
    value += sim.audit.captures * 0.35 * skip.grooveTrust;
    value += sim.audit.removed * 0.55 * skip.aggression;
    // v2 law: deep tramline metres are worth more; junction switches and
    // groove-cuts pay by personality; riding the opponent's deep groove is
    // a steal only for skips who trust written ice.
    value += Math.min(sim.audit.deepMetres || 0, 8) * 0.16 * skip.grooveTrust;
    value += (sim.audit.junctions || 0) * 0.55 * (skip.switchTrust ?? skip.grooveTrust);
    value += (sim.audit.cuts || 0) * 0.60 * (skip.cutBias ?? skip.aggression);
    value += (sim.audit.cutDepth || 0) * 0.35 * (skip.cutBias ?? skip.aggression);
    value += (sim.audit.oppGrooveMetres || 0) * (skip.grooveTrust > 0.72 ? 0.06 : -0.10);
    if (cand.kind === 'guard') value += skip.guardBias * 0.28;
    if (cand.kind === 'takeout') value += skip.aggression * 0.30 - (1 - skip.aggression) * 0.22;
    if (cand.kind === 'switch') value += (skip.switchTrust ?? skip.grooveTrust) * 0.30;
    if (cand.kind === 'cut') value += (skip.cutBias ?? skip.aggression) * 0.30;
    if (cand.kind === 'through') value += skip.patience * 0.5;
    // v3: channel metres pay by sluice trust; opening the gate to wash
    // shallow writing is worth a little; closing against their channel
    // pays when they own more of it. Ballast taste bends the choice.
    const sluiceTrust = skip.sluiceTrust ?? skip.grooveTrust;
    value += Math.min(sim.audit.channelMetres || 0, 12) * 0.20 * sluiceTrust;
    if ((sim.audit.gatesOpened || 0) > 0 && (sim.audit.channelMetres || 0) > 1) value += 0.50 * sluiceTrust;
    value += Math.min(sim.audit.washedCells || 0, 60) * 0.002 * sluiceTrust;
    if (cand.kind === 'sluice') value += sluiceTrust * 0.50;
    if (cand.kind === 'gateclose') value += sluiceTrust * 0.25;
    const bias = skip.ballastBias ?? 0;
    if (cand.ballast === 'heavy') value += bias * 0.18;
    if (cand.ballast === 'light') value -= bias * 0.18;
    if (cand.ballast === 'heavy' && (cand.kind === 'cut' || cand.kind === 'takeout')) value += 0.12;
    if (cand.ballast === 'light' && cand.kind === 'sluice') value += 0.12;
    // Small deterministic jitter so equal lines vary by skip, not by clock.
    value += (rng() - 0.5) * 0.06;
    if (!best || value > best.value) best = { spec: cand, kind: cand.kind, value, audit: sim.audit, sim };
  }
  // Execution error: nerve under pressure (last stones, close score).
  const pressure = state.stonesLeft <= 2 ? 1.5 : 1;
  const err = (1 - skip.nerve) * 0.055 * pressure + (100 - skip.rating) * 0.0006;
  const spec = { ...best.spec };
  spec.angle += (rng() * 2 - 1) * err * 0.55;
  spec.speed *= 1 + (rng() * 2 - 1) * err;
  const why = describeChoice(best, skip);
  return { spec, kind: best.kind, value: best.value, audit: best.audit, why, sweep: sweepPlanFor(skip, best), gate: spec.gate || null, ballast: spec.ballast || 'standard' };
}

function describeChoice(best, skip) {
  const a = best.audit;
  const bits = [];
  if ((a.gatesOpened || 0) > 0) bits.push(`opens the sluice gate (washes ${a.washedCells || 0} shallow cells)`);
  if (best.spec && best.spec.gate === 'close') bits.push('closes the sluice gate against your channel');
  if ((a.channelMetres || 0) > 1) bits.push(`rides the sluice channel (${a.channelMetres.toFixed(1)} m carried)`);
  if ((a.junctions || 0) > 0) bits.push('takes the junction switch onto the deeper branch');
  if ((a.cuts || 0) > 0) bits.push(`cuts your groove at hit weight (${(a.cutDepth || 0).toFixed(2)} depth severed)`);
  if ((a.deepMetres || 0) > 1.2) bits.push(`rides the deep tramline (${a.deepMetres.toFixed(1)} m deep)`);
  else if (a.captures > 0) bits.push(`rides a written groove (${a.grooveMetres.toFixed(1)} m captured)`);
  if ((a.oppGrooveMetres || 0) > 1.5 && !(a.cuts > 0)) bits.push('steals your written line');
  if (a.removed > 0) bits.push(`removes ${a.removed} stone${a.removed > 1 ? 's' : ''}`);
  if (best.kind === 'guard') bits.push('posts a guard');
  if (best.kind === 'freeze') bits.push('freezes on shot stone');
  if (best.kind === 'raise') bits.push('raises its own guard');
  if (best.kind === 'through') bits.push('throws through to keep hammer');
  if (!bits.length) bits.push('draws for the count');
  const bal = best.spec && best.spec.ballast && best.spec.ballast !== 'standard'
    ? ` [${best.spec.ballast} ballast]` : '';
  return `${skip.name} ${bits.join(', ')}${bal}`;
}

// AI sweeping plan: brush when the stone is slow and off the written line,
// harder for high sweepSkill. Erasers sweep early to kill your groove.
export function sweepPlanFor(skip, best) {
  const eraser = skip.grooveTrust < 0.45;
  return (t, stone) => {
    const sp = Math.hypot(stone.vx, stone.vy);
    const want = eraser ? (stone.y > SHEET.hogY - 6 && sp > 0.4) : (sp < 1.35 && stone.y > SHEET.hogY - 4);
    if (!want) return null;
    const wobble = Math.sin(t * 22) * 0.28;
    return { active: true, x: stone.x + wobble, y: stone.y + 0.55, power: clamp(0.45 + skip.sweepSkill * 0.65, 0, 1.15) };
  };
}

// Play a whole AI-vs-AI match headlessly (self-test + career simulation).
export function simulateMatch(env, skipA, skipB, rng, ends = 4, physics) {
  const { GrooveField, scoreEnd: score } = physics;
  let grooves = new GrooveField();
  let stones = [];
  const totals = [0, 0];
  const stats = { gatesOpened: 0, channelMetres: 0, washedCells: 0, ballast: { light: 0, standard: 0, heavy: 0 } };
  const ledger = [];
  let hammer = 1;
  for (let end = 1; end <= ends; end++) {
    stones = [];
    let thrown = 0;
    const order = [];
    for (let i = 0; i < SHEET.stonesPerEnd; i++) { order.push(1 - hammer, hammer); }
    for (const team of order) {
      const skip = team === 0 ? skipA : skipB;
      const choice = chooseThrow(
        { stones, grooves, env, team, thrownCount: thrown, stonesLeft: SHEET.stonesPerEnd - Math.floor(thrown / 2), hammerTeam: hammer },
        skip, rng);
      const sim = simulateThrow(stones, grooves, env, choice.spec,
        (t, st) => choice.sweep(t, st));
      stones = sim.stones; grooves = sim.grooves;
      stats.gatesOpened += sim.audit.gatesOpened || 0;
      stats.channelMetres += sim.audit.channelMetres || 0;
      stats.washedCells += sim.audit.washedCells || 0;
      stats.ballast[choice.ballast || 'standard']++;
      thrown++;
    }
    const result = score(stones);
    if (result.team >= 0) { totals[result.team] += result.points; hammer = 1 - result.team; }
    const refreeze = grooves.fade(env.ice.decay);
    ledger.push({ end, team: result.team, points: result.points, totals: [...totals], refreeze });
  }
  return { totals, ledger, stats, winner: totals[0] === totals[1] ? -1 : (totals[0] > totals[1] ? 0 : 1) };
}
