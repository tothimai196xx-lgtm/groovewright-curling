// GROOVEWRIGHT v3 physics: a stone slides, curls, collides — and writes.
// The ice remembers, under named law:
//  1. DEPTH TIERS — shallow (<0.45) barely steers, written (<0.90) captures,
//     deep tramline (>=0.90) grips hard, runs keenest, survives refreeze.
//  2. JUNCTION SWITCH — a groove carved across another stores a second
//     branch; a stone entering the crossing takes the branch it aligns
//     with, snapping onto the deeper written line.
//  3. GROOVE-CUT — hit weight (speed >= 2.0 m/s) crossing an opponent's
//     groove severs it: depth is cut away and ownership flips to the cutter.
//  4. REFREEZE — between ends shallow writing closes shut (cleared), deep
//     tramlines only fade a little. Old shallow lines cannot be farmed.
//  5. RESHAPE — a reshape brush bends groove direction sideways instead of
//     erasing depth, steering a written line around a guard.
// Sweeping still erases; the brush decides ride, reshape, or scrub out.
// v3 layers, both acting on the groove field itself:
//  6. SLUICE GATES — open a lock's gate between throws and meltwater runs
//     down the DEEP tramlines: those cells become a running channel that
//     accelerates and steers a stone along the written line (light ballast
//     carried furthest). Shallow writing is washed away by the flood;
//     written lines are scoured thinner. Close the gate and the channel
//     drains. Refreeze also drains it.
//  7. STONE BALLAST — light / standard / heavy chosen before the throw:
//     heavy carves deeper, curls less, capture grips it weakly, and its
//     mass wins collisions; light curls hard, captures eagerly, and the
//     channel carries it furthest.

import { ballastById } from './data.js';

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

export const GROOVE_TIERS = { shallow: 0.45, deep: 0.90, cutSpeed: 2.0 };
export function grooveGrade(depth) {
  if (depth >= GROOVE_TIERS.deep) return 'deep';
  if (depth >= GROOVE_TIERS.shallow) return 'written';
  if (depth > 0.10) return 'shallow';
  return 'none';
}

export class GrooveField {
  constructor() {
    this.depth = new Float32Array(COLS * ROWS);
    this.dirX = new Float32Array(COLS * ROWS);
    this.dirY = new Float32Array(COLS * ROWS);
    // Junction switch: second branch carved across the first.
    this.altDepth = new Float32Array(COLS * ROWS);
    this.altDirX = new Float32Array(COLS * ROWS);
    this.altDirY = new Float32Array(COLS * ROWS);
    this.owner = new Int8Array(COLS * ROWS).fill(-1); // team that wrote it
    // Sluice channel: meltwater running in deep tramlines while gate open.
    this.channel = new Float32Array(COLS * ROWS);
    this.sluiceOpen = false;
    this.sluiceFlow = 0;      // lock flow strength while open
    this.gatesOpened = 0;     // lifetime audit for the ledger
    this.washedCells = 0;     // shallow cells washed away by floods
    this.maxDepth = 0;
    this.junctionsFormed = 0;
  }
  // Open the sluice gate: deep tramlines become a running channel,
  // shallow writing is washed away, written lines scour thinner.
  // Returns an audit the ledger can quote. No-op if already open.
  openSluice(flow = 1) {
    if (this.sluiceOpen) return { opened: false, channelCells: this.channelCells().length, washed: 0, scoured: 0 };
    this.sluiceOpen = true;
    this.sluiceFlow = flow;
    this.gatesOpened++;
    let channelCells = 0, washed = 0, scoured = 0;
    for (let i = 0; i < this.depth.length; i++) {
      const d = this.depth[i];
      if (d >= GROOVE_TIERS.deep) {
        this.channel[i] = Math.min(1.25, d); channelCells++;
      } else if (d > 0.10 && d < GROOVE_TIERS.shallow) {
        this.depth[i] = 0; this.altDepth[i] *= 0.4; washed++;
        if (this.altDepth[i] < 0.05) this.owner[i] = -1;
      } else if (d >= GROOVE_TIERS.shallow) {
        this.depth[i] = d * 0.72; scoured++;
      }
    }
    this.washedCells += washed;
    return { opened: true, channelCells, channelMetres: channelCells * CELL, washed, scoured, flow };
  }
  // Close the gate: the channel drains, grooves remain as written.
  closeSluice() {
    if (!this.sluiceOpen) return { closed: false };
    this.sluiceOpen = false;
    this.sluiceFlow = 0;
    this.channel.fill(0);
    return { closed: true };
  }
  channelCells() {
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      if (this.channel[i] > 0.25) out.push({
        x: -2.6 + (c + 0.5) * CELL, y: (r + 0.5) * CELL, channel: this.channel[i],
        dx: this.dirX[i], dy: this.dirY[i], owner: this.owner[i], depth: this.depth[i],
      });
    }
    return out;
  }
  idx(x, y) {
    const c = Math.floor((x + 2.6) / CELL), r = Math.floor(y / CELL);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return -1;
    return r * COLS + c;
  }
  // A moving stone writes: depth grows with contact time and carve rate,
  // direction blends toward the stone's heading (the groove remembers way).
  carve(x, y, vx, vy, amount, team = -1) {
    const sp = Math.hypot(vx, vy); if (sp < 0.05) return;
    const ux = vx / sp, uy = vy / sp;
    // Dedupe cells (offsets can land in the same cell at boundaries),
    // keeping the strongest weight per cell.
    const cells = new Map();
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      const i = this.idx(x + dc * CELL * 0.8, y + dr * CELL * 0.8);
      if (i < 0) continue;
      const w = (dc === 0 && dr === 0) ? 1 : 0.35;
      if (!cells.has(i) || cells.get(i) < w) cells.set(i, w);
    }
    for (const [i, w] of cells) {
      const add = amount * w;
      const old = this.depth[i];
      // Junction switch: carving across an existing written line at a
      // distinctly different heading (>~6 degrees — real curling lines
      // cross shallow) stores this heading as the cell's second branch
      // instead of overwriting the first: the crossing becomes a switch.
      const crossDot = old > 0.25 ? ux * this.dirX[i] + uy * this.dirY[i] : 1;
      if (old > 0.25 && crossDot < 0.995 && crossDot > -0.2) {
        const wasJunction = this.altDepth[i] >= 0.35;
        const aOld = this.altDepth[i];
        const aBlend = aOld <= 0.01 ? 1 : Math.min(0.6, add / (aOld + add) * 2);
        let ax = this.altDirX[i] + (ux - this.altDirX[i]) * aBlend;
        let ay = this.altDirY[i] + (uy - this.altDirY[i]) * aBlend;
        const am = Math.hypot(ax, ay) || 1;
        this.altDirX[i] = ax / am; this.altDirY[i] = ay / am;
        this.altDepth[i] = Math.min(1.6, aOld + add * 1.6);
        this.depth[i] = Math.min(1.6, old + add * 0.35); // crossing also deepens
        if (!wasJunction && this.altDepth[i] >= 0.35 && w === 1) this.junctionsFormed++;
        if (team >= 0 && this.altDepth[i] > old) this.owner[i] = team;
        if (this.sluiceOpen && this.depth[i] >= GROOVE_TIERS.deep) this.channel[i] = Math.min(1.25, this.depth[i]);
        continue;
      }
      const nd = Math.min(1.6, old + add);
      const blend = old <= 0.01 ? 1 : Math.min(0.6, add / (old + add) * 2);
      let dx = this.dirX[i] + (ux - this.dirX[i]) * blend;
      let dy = this.dirY[i] + (uy - this.dirY[i]) * blend;
      const m = Math.hypot(dx, dy) || 1;
      this.dirX[i] = dx / m; this.dirY[i] = dy / m;
      this.depth[i] = nd;
      if (team >= 0 && (old < 0.30 || add > old * 0.45)) this.owner[i] = team;
      if (nd > this.maxDepth) this.maxDepth = nd;
      // A fresh deep tramline dug while the gate runs fills with water.
      if (this.sluiceOpen && nd >= GROOVE_TIERS.deep) this.channel[i] = Math.min(1.25, nd);
    }
  }
  sample(x, y) {
    const i = this.idx(x, y);
    if (i < 0) return { depth: 0, dx: 0, dy: 1, grade: 'none', owner: -1, altDepth: 0, adx: 0, ady: 1, junction: false, channel: 0 };
    return {
      depth: this.depth[i], dx: this.dirX[i], dy: this.dirY[i],
      grade: grooveGrade(this.depth[i]), owner: this.owner[i],
      altDepth: this.altDepth[i], adx: this.altDirX[i], ady: this.altDirY[i],
      junction: this.altDepth[i] >= 0.35 && this.depth[i] > 0.25,
      channel: this.sluiceOpen ? this.channel[i] : 0,
    };
  }
  // Groove-cut: hit weight severs an opponent's groove under the stone.
  cutAt(x, y, team, amount) {
    let cut = 0, flipped = 0;
    for (let dc = -1; dc <= 1; dc++) for (let dr = -1; dr <= 1; dr++) {
      const i = this.idx(x + dc * CELL * 0.8, y + dr * CELL * 0.8);
      if (i < 0 || this.owner[i] === team || this.owner[i] < 0) continue;
      const w = (dc === 0 && dr === 0) ? 1 : 0.4;
      const sever = Math.min(this.depth[i], amount * w);
      if (sever <= 0) continue;
      this.depth[i] -= sever; cut += sever;
      if (this.depth[i] < 0.30) { this.owner[i] = team; flipped++; }
    }
    return { cut, flipped };
  }
  // Reshape brush: bend groove direction toward (bendX, bendY), keep depth.
  reshape(x, y, radius, bendX, bendY, amount) {
    let bent = 0;
    const r = Math.ceil(radius / CELL);
    const c0 = Math.floor((x + 2.6) / CELL), r0 = Math.floor(y / CELL);
    for (let dc = -r; dc <= r; dc++) for (let dr = -r; dr <= r; dr++) {
      const c = c0 + dc, rr = r0 + dr;
      if (c < 0 || c >= COLS || rr < 0 || rr >= ROWS) continue;
      const i = rr * COLS + c;
      if (this.depth[i] < 0.12) continue;
      const k = Math.min(0.5, amount);
      let dx = this.dirX[i] + bendX * k, dy = this.dirY[i] + bendY * k;
      const m = Math.hypot(dx, dy) || 1;
      bent += Math.abs(dx / m - this.dirX[i]) + Math.abs(dy / m - this.dirY[i]);
      this.dirX[i] = dx / m; this.dirY[i] = dy / m;
    }
    return bent;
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
      this.altDepth[i] = Math.max(0, this.altDepth[i] - amount * 0.8);
      this.channel[i] = Math.max(0, this.channel[i] - amount * 0.6);
      if (this.depth[i] < 0.05 && this.altDepth[i] < 0.05) this.owner[i] = -1;
    }
    return erased;
  }
  // Refreeze between ends: shallow writing closes shut (cleared outright),
  // written lines fade by `factor`, deep tramlines barely fade. Returns an
  // audit the ledger can quote.
  fade(factor) {
    const drained = this.sluiceOpen;
    this.closeSluice();
    let cleared = 0, deepKept = 0, writtenKept = 0;
    for (let i = 0; i < this.depth.length; i++) {
      const d = this.depth[i];
      if (d <= 0) continue;
      if (d < GROOVE_TIERS.shallow) {
        this.depth[i] = 0; this.altDepth[i] *= factor * 0.5; cleared++;
        if (this.altDepth[i] < 0.05) this.owner[i] = -1;
      } else if (d >= GROOVE_TIERS.deep) {
        this.depth[i] = d * Math.sqrt(Math.max(factor, 0.55)); deepKept++;
      } else {
        this.depth[i] = d * factor; writtenKept++;
      }
      this.altDepth[i] *= factor;
    }
    this.maxDepth = 0;
    for (let i = 0; i < this.depth.length; i++) if (this.depth[i] > this.maxDepth) this.maxDepth = this.depth[i];
    return { cleared, deepKept, writtenKept, drained };
  }
  clone() {
    const g = new GrooveField();
    g.depth.set(this.depth); g.dirX.set(this.dirX); g.dirY.set(this.dirY);
    g.altDepth.set(this.altDepth); g.altDirX.set(this.altDirX); g.altDirY.set(this.altDirY);
    g.owner.set(this.owner);
    g.channel.set(this.channel);
    g.sluiceOpen = this.sluiceOpen; g.sluiceFlow = this.sluiceFlow;
    g.gatesOpened = this.gatesOpened; g.washedCells = this.washedCells;
    g.maxDepth = this.maxDepth; g.junctionsFormed = this.junctionsFormed;
    return g;
  }
  cellsAbove(threshold) {
    const out = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const i = r * COLS + c;
      if (this.depth[i] > threshold) out.push({
        x: -2.6 + (c + 0.5) * CELL, y: (r + 0.5) * CELL, depth: this.depth[i],
        dx: this.dirX[i], dy: this.dirY[i], grade: grooveGrade(this.depth[i]),
        owner: this.owner[i], altDepth: this.altDepth[i],
        channel: this.sluiceOpen ? this.channel[i] : 0,
        junction: this.altDepth[i] >= 0.35 && this.depth[i] > 0.25,
      });
    }
    return out;
  }
  junctionCells() { return this.cellsAbove(0.25).filter(c => c.junction); }
  deepCells(team = -1) {
    return this.cellsAbove(GROOVE_TIERS.deep - 0.001)
      .filter(c => c.depth >= GROOVE_TIERS.deep && (team < 0 || c.owner === team));
  }
}

let stoneSeq = 0;
export function makeStone(team, x, y, ballast = 'standard') {
  const b = ballastById(ballast);
  return {
    id: ++stoneSeq, team, x, y, vx: 0, vy: 0, spin: 0, live: true, thrown: false, guard: false,
    ballast: b.id, mass: b.mass,
  };
}
export function stoneBallast(stone) { return ballastById(stone && stone.ballast); }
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
    const bal = stoneBallast(s);

    // Groove-cut first: hit weight crossing an opponent's groove severs it
    // before the groove can capture the cutter.
    const g0 = grooves.sample(s.x, s.y);
    if (s.thrown && sp >= GROOVE_TIERS.cutSpeed && g0.owner >= 0 && g0.owner !== s.team && g0.depth > 0.25) {
      const severed = grooves.cutAt(s.x, s.y, s.team, dt * 2.4 * bal.mass);
      if (audit && severed.cut > 0) {
        audit.cutDepth = (audit.cutDepth || 0) + severed.cut;
        if (!s._cutting) { s._cutting = true; audit.cuts = (audit.cuts || 0) + 1; }
      }
    } else if (sp < GROOVE_TIERS.cutSpeed * 0.8) s._cutting = false;

    // Groove capture by tier, with junction switch: at a crossing the stone
    // takes the branch it aligns with better (the deeper branch wins ties),
    // snapping onto that written line.
    const g = grooves.sample(s.x, s.y);
    let friction = ice.friction * lock.pebble * bal.friction;
    let curlScale = 1;
    if (g.depth > 0.22 && s.thrown) {
      let bx = g.dx, by = g.dy, bDepth = g.depth;
      const alignMain = ux * g.dx + uy * g.dy;
      const alignAlt = g.junction ? ux * g.adx + uy * g.ady : -1;
      if (g.junction && alignAlt > alignMain + 0.005 && alignAlt > 0.45) {
        bx = g.adx; by = g.ady; bDepth = Math.max(g.depth, g.altDepth);
        if (audit && !s._switched) { s._switched = true; audit.junctions = (audit.junctions || 0) + 1; }
      }
      const align = ux * bx + uy * by; // travelling with the writing?
      if (align > 0.55) {
        const grade = grooveGrade(bDepth);
        const tierGrip = grade === 'deep' ? 1.35 : grade === 'written' ? 1.0 : 0.45;
        const grip = Math.min(1, (bDepth - 0.22) * 1.5 * tierGrip * bal.capture);
        const steer = grip * (grade === 'deep' ? 3.6 : 2.6) * dt;
        s.vx += (bx * sp - s.vx) * Math.min(1, steer);
        s.vy += (by * sp - s.vy) * Math.min(1, steer);
        friction *= 1 - (grade === 'deep' ? 0.48 : 0.38) * grip;
        curlScale *= 1 - 0.75 * grip;     // and holds the stone straight
        if (audit && grip > 0.35 && s._primary) {
          audit.grooveMetres += sp * dt;
          if (grade === 'deep') audit.deepMetres = (audit.deepMetres || 0) + sp * dt;
          if (g.owner >= 0 && g.owner !== s.team) audit.oppGrooveMetres = (audit.oppGrooveMetres || 0) + sp * dt;
        }
        if (audit && grip > 0.6 && !s._captured) { s._captured = true; audit.captures++; }
      }
    }

    // Sluice channel: running water in a deep tramline carries the stone
    // along the written line — acceleration down-channel plus steering
    // onto the channel heading. Light ballast is carried furthest
    // (carry scales with 1/mass); heavy ballast barely feels the current.
    if (grooves.sluiceOpen && s.thrown && g.channel > 0.25) {
      const alignCh = ux * g.dx + uy * g.dy;
      if (alignCh > 0.35) {
        const carry = grooves.sluiceFlow * g.channel * (1 / bal.mass);
        const boost = 0.17 * carry * Math.max(0, 1 - sp / 2.2); // current carries slow stones, not hit weight
        s.vx += g.dx * boost * dt;
        s.vy += g.dy * boost * dt;
        const steerCh = Math.min(1, 2.2 * carry * bal.capture * dt);
        const spNow = Math.hypot(s.vx, s.vy) || sp;
        s.vx += (g.dx * spNow - s.vx) * steerCh;
        s.vy += (g.dy * spNow - s.vy) * steerCh;
        friction *= 1 - 0.30 * Math.min(1, carry);
        curlScale *= 1 - 0.6 * Math.min(1, carry * bal.capture);
        if (audit && s._primary) {
          audit.channelMetres = (audit.channelMetres || 0) + sp * dt;
          if (!s._channelled) { s._channelled = true; audit.channelRides = (audit.channelRides || 0) + 1; }
        }
      }
    }

    // Sweeping: erase mode scrubs the groove out; reshape mode bends its
    // direction toward the brush offset, keeping depth. Both cut friction.
    let sweepingThis = false;
    if (sweep && sweep.active && s.thrown) {
      const bx = s.x + ux * 0.55, by = s.y + uy * 0.55;
      const dBrush = Math.hypot(sweep.x - bx, sweep.y - by);
      if (dBrush < 0.85) {
        sweepingThis = true;
        const power = sweep.power || 1;
        friction *= 1 - ice.sweep * 0.42 * power;
        curlScale *= 1 - 0.72 * power;
        if (sweep.mode === 'reshape') {
          const bendX = clamp((sweep.x - s.x) * 1.6, -1, 1);
          const bent = grooves.reshape(bx, by, 0.5, bendX, 0.25, dt * 1.9 * power);
          if (audit) {
            audit.sweepMetres += sp * dt;
            audit.reshaped = (audit.reshaped || 0) + bent;
            if (bent > 0.001 && !s._reshaped) { s._reshaped = true; audit.reshapes = (audit.reshapes || 0) + 1; }
          }
        } else {
          const erased = grooves.erase(bx, by, 0.42, dt * 1.15 * power);
          if (audit) { audit.sweepMetres += sp * dt; audit.erased += erased; }
        }
      }
    }

    // Curl: lateral acceleration, stronger as the stone slows (real curling).
    const curlA = ice.curl * bal.curl * curlScale * Math.min(2.2, 0.55 / (sp + 0.25)) * s.spin;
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
      const bite = lock.carve * ice.carve * bal.carve * dt * (0.55 + 0.5 / (nsp + 0.6)) * 1.35;
      grooves.carve(s.x, s.y, s.vx, s.vy, bite * (sweepingThis ? 0.35 : 1), s.team);
    }
  }

  // Stone-stone collisions: ballast mass, restitution 0.92, spin transfer.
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
    // Ballast mass: a heavy stone drives through, a light stone rebounds.
    const ma = a.mass || 1, mb = b.mass || 1;
    const impulse = -(1 + rest) * along / (1 / ma + 1 / mb);
    a.vx -= impulse / ma * nx; a.vy -= impulse / ma * ny;
    b.vx += impulse / mb * nx; b.vy += impulse / mb * ny;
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
export function simulateThrow(stonesIn, groovesIn, env, throwSpec, sweepPlan, dtOverride) {
  const stones = cloneStones(stonesIn);
  const grooves = groovesIn.clone();
  const audit = {
    captures: 0, grooveMetres: 0, deepMetres: 0, oppGrooveMetres: 0,
    junctions: 0, cuts: 0, cutDepth: 0, reshapes: 0, reshaped: 0,
    sweepMetres: 0, erased: 0, collisions: 0, removed: 0, steps: 0,
    channelMetres: 0, channelRides: 0, gatesOpened: 0, washedCells: 0,
    ballast: throwSpec.ballast || 'standard',
  };
  // Gate action declared with the throw (between throws in real play):
  // opening floods deep tramlines into channels and washes shallow
  // writing; closing drains the channel before the stone is thrown.
  if (throwSpec.gate === 'open') {
    const flood = grooves.openSluice(env.lock.sluice ?? 1);
    if (flood.opened) { audit.gatesOpened = 1; audit.washedCells = flood.washed; audit.channelCells = flood.channelCells; }
  } else if (throwSpec.gate === 'close') {
    grooves.closeSluice();
  }
  for (const s of stones) s._primary = false;
  const stone = makeStone(throwSpec.team, throwSpec.x ?? 0, throwSpec.y ?? 0.6, throwSpec.ballast || 'standard');
  stone.thrown = true; stone._primary = true;
  stone.spin = throwSpec.curl ?? 1;
  const ang = throwSpec.angle ?? 0; // radians from +y, + = toward +x
  stone.vx = Math.sin(ang) * throwSpec.speed;
  stone.vy = Math.cos(ang) * throwSpec.speed;
  stones.push(stone);
  const dt = dtOverride || 1 / 240;
  const path = [];
  for (let step = 0; step < 26 / dt; step++) {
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
