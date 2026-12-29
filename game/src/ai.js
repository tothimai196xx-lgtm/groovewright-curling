// The simulating skip: candidate throws are actually played through the
// groove field (physics.simulateThrow) and scored by the position they
// leave. Personality bends the scoring — a groove-trusting skip pays for
// lines that ride written ice, an eraser pays for scrubbing yours away,
// a hitter pays for stones removed. Execution error comes from nerve.
import { SHEET, simulateThrow, scoreEnd, distToButton, inHouse, inFreeGuardZone, drawSpeed, clamp } from './physics.js';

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

  for (const t of targets) {
    for (const curl of [1, -1]) {
      // Aim: solve angle so curl brings it to tx; crude but the simulation
      // judges the real result, and we keep the best simulated outcome.
      const dist = Math.max(4, t.ty - 0.6);
      const curlDrift = env.ice.curl * 9.5 * curl; // metres of late curl
      const aimX = t.tx + curlDrift * 0.82;
      const angle = Math.atan2(aimX, dist);
      const speed = drawSpeed(env, dist) * t.speedMul * (t.kind === 'guard' ? 0.985 : 1);
      out.push({ ...t, curl, angle, speed, team });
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
    const sim = simulateThrow(stones, grooves, env, cand, null);
    let value = evaluatePosition(sim.stones, team, ctx) - before;
    // Personality: groove riders pay for captures; hitters for removals.
    value += sim.audit.grooveMetres * 0.10 * skip.grooveTrust;
    value += sim.audit.captures * 0.35 * skip.grooveTrust;
    value += sim.audit.removed * 0.55 * skip.aggression;
    if (cand.kind === 'guard') value += skip.guardBias * 0.28;
    if (cand.kind === 'takeout') value += skip.aggression * 0.30 - (1 - skip.aggression) * 0.22;
    if (cand.kind === 'through') value += skip.patience * 0.5;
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
  return { spec, kind: best.kind, value: best.value, audit: best.audit, why, sweep: sweepPlanFor(skip, best) };
}

function describeChoice(best, skip) {
  const a = best.audit;
  const bits = [];
  if (a.captures > 0) bits.push(`rides a written groove (${a.grooveMetres.toFixed(1)} m captured)`);
  if (a.removed > 0) bits.push(`removes ${a.removed} stone${a.removed > 1 ? 's' : ''}`);
  if (best.kind === 'guard') bits.push('posts a guard');
  if (best.kind === 'freeze') bits.push('freezes on shot stone');
  if (best.kind === 'raise') bits.push('raises its own guard');
  if (best.kind === 'through') bits.push('throws through to keep hammer');
  if (!bits.length) bits.push('draws for the count');
  return `${skip.name} ${bits.join(', ')}`;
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
      thrown++;
    }
    const result = score(stones);
    if (result.team >= 0) { totals[result.team] += result.points; hammer = 1 - result.team; }
    ledger.push({ end, team: result.team, points: result.points, totals: [...totals] });
    grooves.fade(env.ice.decay);
  }
  return { totals, ledger, winner: totals[0] === totals[1] ? -1 : (totals[0] > totals[1] ? 0 : 1) };
}
