// GROOVEWRIGHT physics: a stone slides, curls, collides — and writes.
// The ice remembers: every moving stone carves a groove into a field of
// cells (depth + direction). A later stone crossing a deep groove is
// captured: steered along the written direction with lower friction.
// Sweeping ahead of a stone erases groove depth and straightens curl,
// so the brush decides whether a written line is ridden or killed.

export const SHEET = {
  length: 34,          // hack (y=0) to back boards, metres
  teeY: 30,            // house centre
  hogY: 23.6,          // far hog line
  backY: 31.9,         // back line: beyond this a stone is dead
  houseR: 1.83,        // 12-foot ring
  rings: [1.83, 1.22, 0.61, 0.15],
  stoneR: 0.145,
  stonesPerEnd: 8,     // per team
};
const CELL = 0.2;
const COLS = 26;                       // x from -2.6 to 2.6
const ROWS = Math.ceil(SHEET.length / CELL) + 2;

export class GrooveField {
  constructor() {
    this.depth = new Float32Array(COLS * ROWS);
    this.dirX = new Float32Array(COLS * ROWS);
    this.dirY = new Float32Array(COLS * ROWS);
    this.maxDepth = 0;
  }
  idx(x, y) {
    const c = Math.floor((x + 2.6) / CELL), r = Math.floor(y / CELL);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return -1;
    return r * COLS + c;
  }
  // A moving stone writes: depth grows with contact time and carve rate,
  // direction blends toward the stone's heading (the groove remembers way).
  carve(x, y, vx, vy, amount) {
    const sp = Math.hypot(vx, vy); if (sp < 0.05) return;
    const ux = vx / sp, uy = vy / sp;
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      const i = this.idx(x + dc * CELL * 0.8, y + dr * CELL * 0.8);
      if (i < 0) continue;
      const w = (dc === 0 && dr === 0) ? 1 : 0.35;
      const add = amount * w;
      const old = this.depth[i];
      const nd = Math.min(1.6, old + add);
      const blend = old <= 0.01 ? 1 : Math.min(0.6, add / (old + add) * 2);
      let dx = this.dirX[i] + (ux - this.dirX[i]) * blend;
      let dy = this.dirY[i] + (uy - this.dirY[i]) * blend;
      const m = Math.hypot(dx, dy) || 1;
      this.dirX[i] = dx / m; this.dirY[i] = dy / m;
      this.depth[i] = nd;
      if (nd > this.maxDepth) this.maxDepth = nd;
    }
  }
  sample(x, y) {
    const i = this.idx(x, y);
    if (i < 0) return { depth: 0, dx: 0, dy: 1 };
    return { depth: this.depth[i], dx: this.dirX[i], dy: this.dirY[i] };
  }
  // The brush erases: depth ahead of the stone is scrubbed toward zero.
  erase(x, y, radius, amount) {
    let erased = 0;
    const r = Math.ceil(radius / CELL);
    const c0 = Math.floor((x + 2.6) / CELL), r0 = Math.floor(y / CELL);
    for (let dc = -r; dc <= r; dc++) for (let dr = -r; dr <= r; dr++) {
      const c = c0 + dc, rr = r0 + dr;
      if (c < 0 || c >= COLS || rr < 0 || rr >= ROWS) continue;
      const i = rr * COLS + c;
      const cut = Math.min(this.depth[i], amount);
      this.depth[i] -= cut; erased += cut;
    }
    return erased;
  }
  fade(factor) { // between ends the ice partly forgets
    for (let i = 0; i < this.depth.length; i++) this.depth[i] *= factor;
    this.maxDepth *= factor;
  }
  clone() {
    const g = new GrooveField();
    g.depth.set(this.depth); g.dirX.set(this.dirX); g.dirY.set(this.dirY);
    g.maxDepth = this.maxDepth;
    return g;
  }
  cellsAbove(threshold) {
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      if (this.depth[i] > threshold) out.push({ x: -2.6 + (c + 0.5) * CELL, y: (r + 0.5) * CELL, depth: this.depth[i], dx: this.dirX[i], dy: this.dirY[i] });
    }
    return out;
  }
}

let stoneSeq = 0;
export function makeStone(team, x, y) {
  return { id: ++stoneSeq, team, x, y, vx: 0, vy: 0, spin: 0, live: true, thrown: false, guard: false };
}
export function cloneStones(stones) { return stones.map(s => ({ ...s })); }

// One fixed physics step. env: {lock, ice}; sweep: {active, x, y, power}
// brush position in metres; audit collects groove captures / erasures.
export function stepPhysics(stones, grooves, env, dt, sweep, audit) {
  const { lock, ice } = env;
  for (const s of stones) {
    if (!s.live) continue;
    const sp = Math.hypot(s.vx, s.vy);
    if (sp <= 0.001) { s.vx = 0; s.vy = 0; continue; }
    const ux = s.vx / sp, uy = s.vy / sp;

    // Groove capture: a deep written line steers the stone along itself.
    const g = grooves.sample(s.x, s.y);
    let friction = ice.friction * lock.pebble;
    let curlScale = 1;
    if (g.depth > 0.22 && s.thrown) {
      const align = ux * g.dx + uy * g.dy; // travelling with the writing?
      if (align > 0.55) {
        const grip = Math.min(1, (g.depth - 0.22) * 1.5);
        const steer = grip * 2.6 * dt; // turn rate toward groove heading
        s.vx += (g.dx * sp - s.vx) * Math.min(1, steer);
        s.vy += (g.dy * sp - s.vy) * Math.min(1, steer);
        friction *= 1 - 0.38 * grip;      // the groove is polished: runs keener
        curlScale *= 1 - 0.75 * grip;     // and holds the stone straight
        if (audit && grip > 0.35) audit.grooveMetres += sp * dt;
        if (audit && grip > 0.6 && !s._captured) { s._captured = true; audit.captures++; }
      }
    }

    // Sweeping: brush ahead cuts friction, kills curl, erases the groove.
    let sweepingThis = false;
    if (sweep && sweep.active && s.thrown) {
      const bx = s.x + ux * 0.55, by = s.y + uy * 0.55;
      const dBrush = Math.hypot(sweep.x - bx, sweep.y - by);
      if (dBrush < 0.85) {
        sweepingThis = true;
        const power = sweep.power || 1;
        friction *= 1 - ice.sweep * 0.42 * power;
        curlScale *= 1 - 0.72 * power;
        const erased = grooves.erase(bx, by, 0.42, dt * 1.15 * power);
        if (audit) { audit.sweepMetres += sp * dt; audit.erased += erased; }
      }
    }

    // Curl: lateral acceleration, stronger as the stone slows (real curling).
    const curlA = ice.curl * curlScale * Math.min(2.2, 0.55 / (sp + 0.25)) * s.spin;
    s.vx += -uy * curlA * dt;
    s.vy += ux * curlA * dt;
    // Cross-fall of the lock + a whisper of centre wear.
    s.vx += lock.fall * 0.55 * dt;

    // Friction opposes motion.
    const nsp = Math.hypot(s.vx, s.vy);
    const dec = friction * dt;
    if (nsp <= dec) { s.vx = 0; s.vy = 0; }
    else { const k = (nsp - dec) / nsp; s.vx *= k; s.vy *= k; }

    s.x += s.vx * dt; s.y += s.vy * dt;

    // The stone writes its groove (slower = deeper bite, capped).
    if (s.thrown && nsp > 0.12) {
      const bite = lock.carve * ice.carve * dt * (0.55 + 0.5 / (nsp + 0.6));
      grooves.carve(s.x, s.y, s.vx, s.vy, bite * (sweepingThis ? 0.35 : 1));
    }
  }

  // Stone-stone collisions: equal mass, restitution 0.92, spin transfer.
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.live || !b.live) continue;
    const dx = b.x - a.x, dy = b.y - a.y;
    const d2 = dx * dx + dy * dy, min = SHEET.stoneR * 2;
    if (d2 >= min * min || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
    const overlap = (min - d) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
    const along = rvx * nx + rvy * ny;
    if (along >= 0) continue;
    const rest = 0.92;
    const impulse = -(1 + rest) * along / 2;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    // Tangential rub passes a little spin to the struck stone.
    const tangent = rvx * -ny + rvy * nx;
    b.spin = clamp(b.spin + tangent * 0.18, -1.4, 1.4);
    a.spin = clamp(a.spin - tangent * 0.10, -1.4, 1.4);
    if (audit) audit.collisions++;
  }

  // Dead stones: side lines and back line remove a stone from play.
  for (const s of stones) {
    if (!s.live) continue;
    if (Math.abs(s.x) > lock.width || s.y > SHEET.backY || s.y < -0.5) {
      if (Math.hypot(s.vx, s.vy) > 0 || s.thrown) { s.live = false; s.vx = 0; s.vy = 0; if (audit) audit.removed++; }
    }
  }
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function anyMoving(stones) { return stones.some(s => s.live && Math.hypot(s.vx, s.vy) > 0.012); }
export function distToButton(s) { return Math.hypot(s.x, s.y - SHEET.teeY); }
export function inHouse(s) { return s.live && distToButton(s) <= SHEET.houseR + SHEET.stoneR; }
export function inFreeGuardZone(s) {
  return s.live && s.y > SHEET.hogY && s.y < SHEET.teeY && !inHouse(s);
}

// House scoring: closest stone's team scores one per stone closer than the
// opponent's best. Returns {team: 0|1|-1, points, counting:[ids], order}.
export function scoreEnd(stones) {
  const inPlay = stones.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b));
  if (!inPlay.length) return { team: -1, points: 0, counting: [], order: [] };
  const winner = inPlay[0].team;
  const counting = [];
  for (const s of inPlay) { if (s.team !== winner) break; counting.push(s.id); }
  return { team: winner, points: counting.length, counting, order: inPlay.map(s => s.id) };
}

// Simulate one throw to rest (used by AI, aim preview and the self-test).
// Returns final stones, the groove field after writing, and an audit.
export function simulateThrow(stonesIn, groovesIn, env, throwSpec, sweepPlan) {
  const stones = cloneStones(stonesIn);
  const grooves = groovesIn.clone();
  const audit = { captures: 0, grooveMetres: 0, sweepMetres: 0, erased: 0, collisions: 0, removed: 0, steps: 0 };
  const stone = makeStone(throwSpec.team, throwSpec.x ?? 0, throwSpec.y ?? 0.6);
  stone.thrown = true;
  stone.spin = throwSpec.curl ?? 1;
  const ang = throwSpec.angle ?? 0; // radians from +y, + = toward +x
  stone.vx = Math.sin(ang) * throwSpec.speed;
  stone.vy = Math.cos(ang) * throwSpec.speed;
  stones.push(stone);
  const dt = 1 / 240;
  const path = [];
  for (let step = 0; step < 240 * 26; step++) {
    let sweep = null;
    if (sweepPlan) sweep = sweepPlan(step * dt, stone);
    stepPhysics(stones, grooves, env, dt, sweep, audit);
    audit.steps++;
    if (step % 12 === 0) path.push({ x: stone.x, y: stone.y });
    if (!anyMoving(stones)) break;
  }
  path.push({ x: stone.x, y: stone.y });
  // Hog-line rule: a thrown stone that never crosses the hog line (and hit
  // nothing) is removed.
  if (stone.live && stone.y < SHEET.hogY && audit.collisions === 0) stone.live = false;
  return { stones, grooves, audit, stone, path };
}

// Weight helper: speed that dies at distance d on this ice (draw weight).
export function drawSpeed(env, distance) {
  const a = env.ice.friction * env.lock.pebble;
  return Math.sqrt(2 * a * Math.max(1, distance));
}
