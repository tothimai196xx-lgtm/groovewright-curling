// GROOVEWRIGHT — curling where the ice remembers.
// You are the lock-keeper. Stones carve grooves; later stones ride them;
// sweeping erases them. Full curling underneath: ends, hammer, free-guard
// zone, hog line, house scoring, a simulating skip who reads the writing.
import { LOCKS, SKIPS, ICE_STATES, SHOT_TYPES, CHALLENGES, lockById, iceById, shotById, makeRng, hashString } from './data.js';
import { SHEET, GrooveField, makeStone, cloneStones, stepPhysics, anyMoving, scoreEnd, simulateThrow, drawSpeed, distToButton, inFreeGuardZone, clamp } from './physics.js';
import { chooseThrow } from './ai.js';
import { drawScene, toPx, TEAM, SHEET_RECT, W, H } from './render.js';
import { ensureAudio, setRumble, setScrub, clack, bell } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');

const S = {
  mode: 'menu', time: 0, seed: Number(params.get('seed')) || 20261228,
  lock: LOCKS[0], ice: ICE_STATES[1], skip: SKIPS[11],
  stones: [], grooves: new GrooveField(), end: 1, endsTotal: 8,
  hammer: 0, totals: [0, 0], ledger: [], turnTeam: 1, thrownInEnd: 0,
  thrownByTeam: [0, 0], stonesLeft: [8, 8], countingIds: [],
  aim: { angle: 0.01, weightMul: 1.0, curl: 1, weight01: 0.5, line01: 0.5, weightLabel: '', lineLabel: '' },
  shotType: SHOT_TYPES[0], preview: null, previewDirty: true,
  movingStone: null, brush: { active: false, x: 0, y: 0, team: 0 }, brushTrail: [],
  auditLines: [], message: '', buttons: [], gaugeAngle: -0.6,
  controlsHint: 'SPACE throw / sweep · Q/E turn · 1–6 shot · M menu',
  endCardLine1: '', endCardLine2: '', challengePage: 0, challengesDone: [],
  tournament: null, career: null, hash: '', aiTimer: 0, aiPlan: null,
  sweepHeld: false, mouse: { x: 0, y: 0, down: false }, challenge: null,
};
S.rng = makeRng(S.seed);
loadCareer(); buildTournament(false); refreshHash();

function env() { return { lock: S.lock, ice: S.ice }; }
function refreshHash() { S.hash = hashString(`${S.seed}-${S.lock.id}-${S.ice.id}-${S.skip.name}`); }
function audit(line) { S.auditLines.push(line); if (S.auditLines.length > 8) S.auditLines.shift(); }
function saveCareer() {
  try { localStorage.setItem('groovewright', JSON.stringify({ career: S.career, done: S.challengesDone })); } catch (e) { /* private mode */ }
}
function loadCareer() {
  S.career = { season: 1, wins: 0, losses: 0, rating: 72, groovesRidden: 0, groovesErased: 0, table: [] };
  try {
    const raw = localStorage.getItem('groovewright');
    if (raw) { const p = JSON.parse(raw); S.career = p.career || S.career; S.challengesDone = p.done || []; }
  } catch (e) { /* fresh keeper */ }
  rebuildCareerTable();
}
function rebuildCareerTable() {
  const rng = makeRng(S.seed + S.career.season * 977);
  const rows = SKIPS.slice(0, 9).map(s => ({
    name: s.name, club: s.club, wins: Math.floor(rng() * 7), losses: Math.floor(rng() * 5),
  }));
  rows.push({ name: 'You, the Keeper', club: S.lock.name, wins: S.career.wins, losses: S.career.losses, you: true });
  rows.forEach(r => { r.points = r.wins * 3; });
  S.career.table = rows.sort((a, b) => b.points - a.points || b.wins - a.wins);
}
function buildTournament(started) {
  const field = ['You, the Keeper', ...SKIPS.filter(s => s.name !== S.skip.name).slice(0, 7).map(s => s.name)];
  const rng = makeRng(S.seed + 4242);
  const qf = [0, 1, 2, 3].map(i => ({ a: field[i * 2], b: field[i * 2 + 1], you: i === 0, score: '' }));
  S.tournament = {
    rounds: [qf,
      [{ a: 'Winner QF1', b: 'Winner QF2', score: '' }, { a: 'Winner QF3', b: 'Winner QF4', score: '' }],
      [{ a: 'Winner SF1', b: 'Winner SF2', score: '' }]],
    note: started ? 'Your quarter-final is on the sheet. Win to advance the flight.' :
      'Eight skips, one flight. Your quarter-final: beat the named skip on their lock.',
    rngState: rng,
  };
}

// ---------- match flow ----------
function startMatch(opts = {}) {
  S.lock = opts.lock || S.lock; S.ice = opts.ice || S.ice; S.skip = opts.skip || S.skip;
  S.endsTotal = opts.ends || S.endsTotal;
  S.end = 1; S.totals = [0, 0]; S.ledger = []; S.hammer = opts.hammer ?? (S.rng() < 0.5 ? 0 : 1);
  S.grooves = new GrooveField(); S.auditLines = []; S.challenge = opts.challenge || null;
  refreshHash();
  audit(`Match on ${S.lock.name} — ${S.ice.name}. ${S.ice.blurb}`);
  audit(S.hammer === 0 ? 'You hold the hammer in end 1.' : `${S.skip.name} holds the hammer in end 1.`);
  if (S.challenge) audit(`Named shot ${S.challenge.id}: ${S.challenge.name} — ${S.challenge.goal} (par ${S.challenge.par}).`);
  startEnd();
}
function startEnd() {
  S.stones = []; S.thrownInEnd = 0; S.thrownByTeam = [0, 0];
  S.stonesLeft = [SHEET.stonesPerEnd, SHEET.stonesPerEnd];
  S.countingIds = []; S.brushTrail = []; S.movingStone = null;
  S.turnTeam = 1 - S.hammer;
  S.message = `End ${S.end}: ${S.turnTeam === 0 ? 'you throw first' : S.skip.name + ' throws first'}`;
  beginTurn();
}
function beginTurn() {
  S.previewDirty = true;
  if (S.turnTeam === 0) {
    S.mode = 'aim';
    setShotType(S.shotType.id, true);
  } else {
    S.mode = 'aiWait'; S.aiTimer = 0.85;
  }
  refreshButtons();
}
function setShotType(id, keepAim) {
  S.shotType = shotById(id);
  if (!keepAim) S.aim.weightMul = S.shotType.weight;
  else if (S.thrownInEnd === 0) S.aim.weightMul = S.shotType.weight;
  S.previewDirty = true;
}
function aimSpec() {
  const draw = drawSpeed(env(), SHEET.teeY - 0.6);
  return { team: 0, angle: S.aim.angle, speed: draw * S.aim.weightMul, curl: S.aim.curl };
}
function updatePreview() {
  if (S.mode !== 'aim') return;
  const sim = simulateThrow(S.stones, S.grooves, env(), aimSpec(), null);
  S.preview = sim.path;
  S.previewAudit = sim.audit;
  const endStone = sim.stone;
  S.aim.weight01 = clamp((S.aim.weightMul - 0.72) / 0.85, 0, 1);
  S.aim.line01 = clamp(0.5 + S.aim.angle * 4.2, 0, 1);
  S.aim.weightLabel = `${(S.aim.weightMul * 100).toFixed(0)}% draw weight`;
  const d = distToButton(endStone);
  S.aim.lineLabel = sim.audit.captures ? `rides groove ${sim.audit.grooveMetres.toFixed(1)} m` :
    (endStone.live && d <= SHEET.houseR ? `${(d * 100).toFixed(0)} cm from button` : 'preview: no count');
  S.previewDirty = false;
}

let throwSnapshot = null, throwAudit = null, throwTeam = 0, aiSweepPlan = null, throwStartedAt = 0;
function launchStone(spec, team, sweepPlan, label) {
  throwSnapshot = { stones: cloneStones(S.stones), thrownInEnd: S.thrownInEnd };
  throwAudit = { captures: 0, grooveMetres: 0, sweepMetres: 0, erased: 0, collisions: 0, removed: 0 };
  throwTeam = team; aiSweepPlan = sweepPlan || null; throwStartedAt = S.time;
  const stone = makeStone(team, 0, 0.6);
  stone.thrown = true; stone.spin = spec.curl ?? 1;
  stone.vx = Math.sin(spec.angle) * spec.speed;
  stone.vy = Math.cos(spec.angle) * spec.speed;
  S.stones.push(stone); S.movingStone = stone;
  S.brushTrail = []; S.brush.active = false; S.brush.team = team;
  S.mode = 'sliding'; S.message = label || '';
  refreshButtons();
}
function finishThrow() {
  const stone = S.movingStone;
  setRumble(0); setScrub(false);
  // Hog-line rule.
  if (stone && stone.live && stone.y < SHEET.hogY && throwAudit.collisions === 0) {
    stone.live = false;
    audit(`Hog line: ${TEAM[throwTeam].short} stone never crossed — removed.`);
  }
  // Free-guard-zone: before the fifth stone, a protected opponent guard
  // cannot be removed; restore the position and remove the thrown stone.
  if (throwSnapshot.thrownInEnd < 4) {
    const removedGuard = throwSnapshot.stones.find(prev =>
      prev.live && prev.team !== throwTeam && inFreeGuardZone(prev) &&
      !S.stones.find(now => now.id === prev.id && now.live));
    if (removedGuard) {
      S.stones = throwSnapshot.stones;
      audit(`Free-guard zone: protected guard restored, ${TEAM[throwTeam].short} stone removed.`);
      bell(false);
    }
  }
  const a = throwAudit;
  const score = scoreEnd(S.stones);
  S.countingIds = score.counting;
  const who = throwTeam === 0 ? 'Your stone' : `${S.skip.name}'s stone`;
  const bits = [];
  if (a.captures) bits.push(`captured by a groove for ${a.grooveMetres.toFixed(1)} m`);
  if (a.sweepMetres > 0.4) bits.push(`swept ${a.sweepMetres.toFixed(1)} m, erased ${a.erased.toFixed(2)} groove-depth`);
  if (a.collisions) bits.push(`${a.collisions} collision${a.collisions > 1 ? 's' : ''}`);
  if (a.removed) bits.push(`${a.removed} stone${a.removed > 1 ? 's' : ''} removed`);
  const rest = stone && S.stones.includes(stone) && stone.live
    ? `rests ${(distToButton(stone) * 100).toFixed(0)} cm from the button`
    : 'is out of play';
  audit(`${who} ${rest}${bits.length ? ' — ' + bits.join('; ') : ''}. ${score.team >= 0 ? TEAM[score.team].short + ' counting ' + score.points : 'House empty'}.`);
  if (throwTeam === 0) {
    if (a.captures) S.career.groovesRidden++;
    if (a.erased > 0.15) S.career.groovesErased++;
  }
  S.thrownInEnd++; S.thrownByTeam[throwTeam]++;
  S.stonesLeft = [SHEET.stonesPerEnd - S.thrownByTeam[0], SHEET.stonesPerEnd - S.thrownByTeam[1]];
  S.movingStone = null; S.brush.active = false;
  if (S.thrownInEnd >= SHEET.stonesPerEnd * 2) endOfEnd(score);
  else { S.turnTeam = 1 - throwTeam; beginTurn(); }
}
function endOfEnd(score) {
  S.ledger.push({ end: S.end, team: score.team, points: score.points });
  if (score.team >= 0) { S.totals[score.team] += score.points; }
  const blank = score.team === -1;
  S.endCardLine1 = blank ? 'Blank end — hammer stays where it is.'
    : `${score.team === 0 ? 'You score' : S.skip.name + ' scores'} ${score.points} in end ${S.end}.`;
  S.endCardLine2 = blank ? 'The writing on the ice fades, but does not vanish.'
    : `Hammer passes to ${score.team === 0 ? S.skip.name : 'you'} for the next end.`;
  audit(`End ${S.end}: ${S.endCardLine1} Score ${S.totals[0]}–${S.totals[1]}.`);
  bell(score.team === 0);
  if (S.challenge && S.end === 1 && score.team === 0 && score.points >= 1) {
    if (!S.challengesDone.includes(S.challenge.id)) S.challengesDone.push(S.challenge.id);
    audit(`Named shot chalked off: ${S.challenge.name} (${S.challengesDone.length}/48).`);
    saveCareer();
  }
  if (!blank) S.hammer = 1 - score.team;
  S.grooves.fade(S.ice.decay);
  if (S.end >= S.endsTotal) {
    S.mode = 'matchEnd';
    const won = S.totals[0] > S.totals[1], tied = S.totals[0] === S.totals[1];
    S.endCardLine1 = tied ? 'Honours even on the lock.' : won ? `You beat ${S.skip.name}.` : `${S.skip.name} takes the match.`;
    S.endCardLine2 = `Career: ${S.career.wins + (won ? 1 : 0)}W – ${S.career.losses + (won || tied ? 0 : 1)}L · grooves ridden ${S.career.groovesRidden}, erased ${S.career.groovesErased}.`;
    if (!S._careerCounted) {
      S._careerCounted = true;
      if (won) { S.career.wins++; S.career.rating += 2; } else if (!tied) { S.career.losses++; S.career.rating = Math.max(50, S.career.rating - 1); }
      rebuildCareerTable(); saveCareer();
      advanceTournament(won);
    }
  } else S.mode = 'endScore';
  refreshButtons();
}
function advanceTournament(won) {
  if (!S.tournament || !S.tournament.live) return;
  const t = S.tournament;
  t.rounds[0][0].score = `${S.totals[0]}–${S.totals[1]}`;
  const rng = t.rngState;
  for (let i = 1; i < 4; i++) {
    const aWins = rng() < 0.5;
    t.rounds[0][i].score = aWins ? '6–4' : '4–6';
    t.rounds[0][i].winner = aWins ? t.rounds[0][i].a : t.rounds[0][i].b;
  }
  t.rounds[1][0].a = won ? 'You, the Keeper' : S.skip.name;
  t.rounds[1][0].b = t.rounds[0][1].winner;
  t.rounds[1][1].a = t.rounds[0][2].winner; t.rounds[1][1].b = t.rounds[0][3].winner;
  t.note = won ? 'Quarter-final won. The semi-final skip is waiting on the next lock.' : 'Out in the quarter-final. The flight goes on without you.';
  t.live = false;
}

// ---------- buttons ----------
function refreshButtons() {
  const B = [];
  const add = (label, x, y, w, action, primary, size) => B.push({ label, x, y, w, h: 42, action, primary, size });
  if (S.mode === 'menu') {
    add('▶ Play match', 150, 520, 170, () => { S._careerCounted = false; startMatch(); }, true);
    add('Tournament', 335, 520, 150, () => { S.mode = 'bracket'; refreshButtons(); });
    add('Career', 500, 520, 120, () => { S.mode = 'career'; refreshButtons(); });
    add('48 shots', 635, 520, 130, () => { S.mode = 'challenges'; refreshButtons(); });
  } else if (S.mode === 'aim') {
    add('THROW (Space)', 902, 606, 170, () => launchStone(aimSpec(), 0, null, 'Your stone is away — sweep to erase'), true);
    add('Turn Q/E', 1084, 606, 80, () => { S.aim.curl *= -1; S.previewDirty = true; });
    add('Menu', 1174, 606, 80, () => { S.mode = 'menu'; refreshButtons(); });
  } else if (S.mode === 'bracket') {
    add('▶ Play quarter-final', 300, 606, 230, () => { S.tournament.live = true; S._careerCounted = false; startMatch(); }, true);
    add('Back', 550, 606, 110, () => { S.mode = 'menu'; refreshButtons(); });
  } else if (S.mode === 'career' || S.mode === 'challenges') {
    if (S.mode === 'challenges') add('Next page', 430, 606, 140, () => { S.challengePage = (S.challengePage + 1) % 3; refreshButtons(); });
    add('Back', S.mode === 'challenges' ? 590 : 500, 606, 110, () => { S.mode = 'menu'; refreshButtons(); });
  } else if (S.mode === 'endScore') {
    add('▶ Next end', 902, 606, 170, () => { S.end++; startEnd(); }, true);
  } else if (S.mode === 'matchEnd') {
    add('▶ Lock-house menu', 902, 606, 200, () => { S.mode = 'menu'; refreshButtons(); }, true);
    add('Tournament', 1114, 606, 140, () => { S.mode = 'bracket'; refreshButtons(); });
  }
  S.buttons = B;
}

// ---------- input ----------
function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
function pxToMetres(px, py) {
  return {
    x: (py - (SHEET_RECT.y + SHEET_RECT.h / 2)) / (SHEET_RECT.h / 5.6),
    y: (px - SHEET_RECT.x) / (SHEET_RECT.w / 34.6) - 0.3,
  };
}
canvas.addEventListener('pointerdown', e => {
  ensureAudio();
  const p = canvasPos(e); S.mouse = { ...p, down: true };
  for (const b of S.buttons) {
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.action(); return; }
  }
  if (S.mode === 'challenges') {
    CHALLENGES.slice(S.challengePage * 16, S.challengePage * 16 + 16).forEach((ch, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 105 + col * 385, y = 212 + row * 46;
      if (p.x >= x && p.x <= x + 365 && p.y >= y - 18 && p.y <= y + 22) {
        S._careerCounted = false;
        startMatch({ lock: lockById(ch.lock), ice: iceById(ch.ice), ends: 2, challenge: ch, hammer: 0 });
        setShotType(ch.shot);
      }
    });
    return;
  }
  if (S.mode === 'aim') aimFromPointer(p);
});
canvas.addEventListener('pointermove', e => {
  const p = canvasPos(e); S.mouse.x = p.x; S.mouse.y = p.y;
  if (S.mouse.down && S.mode === 'aim') aimFromPointer(p);
});
canvas.addEventListener('pointerup', () => { S.mouse.down = false; });
canvas.addEventListener('wheel', e => {
  if (S.mode !== 'aim') return;
  e.preventDefault();
  S.aim.weightMul = clamp(S.aim.weightMul - Math.sign(e.deltaY) * 0.012, 0.72, 1.62);
  S.previewDirty = true;
}, { passive: false });
function aimFromPointer(p) {
  const m = pxToMetres(p.x, p.y);
  S.aim.angle = clamp(Math.atan2(m.x, Math.max(4, m.y - 0.6)), -0.16, 0.16);
  S.previewDirty = true;
}
window.addEventListener('keydown', e => {
  ensureAudio();
  const k = e.key.toLowerCase();
  if (k === ' ') {
    e.preventDefault();
    if (S.mode === 'aim') launchStone(aimSpec(), 0, null, 'Your stone is away — hold SPACE to sweep & erase');
    else if (S.mode === 'endScore') { S.end++; startEnd(); }
    else if (S.mode === 'matchEnd' || S.mode === 'menu') { if (S.mode === 'menu') { S._careerCounted = false; startMatch(); } else { S.mode = 'menu'; refreshButtons(); } }
    S.sweepHeld = true;
  }
  if (k === 'q' || k === 'e') { S.aim.curl = k === 'q' ? 1 : -1; S.previewDirty = true; }
  if (k >= '1' && k <= '6') setShotType(SHOT_TYPES[Number(k) - 1].id);
  if (k === 'arrowleft') { S.aim.angle = clamp(S.aim.angle - 0.004, -0.16, 0.16); S.previewDirty = true; }
  if (k === 'arrowright') { S.aim.angle = clamp(S.aim.angle + 0.004, -0.16, 0.16); S.previewDirty = true; }
  if (k === 'arrowup') { S.aim.weightMul = clamp(S.aim.weightMul + 0.01, 0.72, 1.62); S.previewDirty = true; }
  if (k === 'arrowdown') { S.aim.weightMul = clamp(S.aim.weightMul - 0.01, 0.72, 1.62); S.previewDirty = true; }
  if (k === 'm') { S.mode = 'menu'; refreshButtons(); }
  if (k === 't') { S.mode = 'bracket'; refreshButtons(); }
  if (k === 'c') { S.mode = 'career'; refreshButtons(); }
  if (k === 'h') { S.mode = 'challenges'; refreshButtons(); }
  if (k === 'n' && S.mode === 'menu') {
    const i = LOCKS.indexOf(S.lock);
    S.lock = LOCKS[(i + 1) % LOCKS.length];
    S.ice = ICE_STATES[(ICE_STATES.indexOf(S.ice) + 1) % ICE_STATES.length];
    S.skip = SKIPS[(SKIPS.indexOf(S.skip) + 1) % SKIPS.length];
    refreshHash();
  }
});
window.addEventListener('keyup', e => { if (e.key === ' ') S.sweepHeld = false; });

// ---------- staged screenshots (real renders of this code, seeded) ----------
function scriptedThrow(team, angle, weightMul, curl, sweep) {
  const draw = drawSpeed(env(), SHEET.teeY - 0.6);
  const spec = { team, angle, speed: draw * weightMul, curl };
  const plan = sweep ? (t, st) => (st.y > 18 ? { active: true, x: st.x + Math.sin(t * 20) * 0.25, y: st.y + 0.55, power: 1 } : null) : null;
  const sim = simulateThrow(S.stones, S.grooves, env(), spec, plan);
  S.stones = sim.stones; S.grooves = sim.grooves;
  return sim;
}
// Aim a scripted stone at a target spot, compensating for late curl
// (about 0.85 m of drift on pebbled ice, scaled by the ice's curl).
function scriptedTarget(team, tx, ty, curl, sweep) {
  const drift = 0.85 * (S.ice.curl / 0.075) * curl;
  const angle = Math.atan2(tx + drift, Math.max(6, ty - 0.6));
  const weightMul = Math.sqrt(Math.max(0.3, (ty - 0.6) / (SHEET.teeY - 0.6)));
  return scriptedThrow(team, angle, weightMul, curl, sweep);
}
// Place resting stones for a staged screenshot after the grooves have been
// written by real simulated throws (collisions would scatter the tableau).
function placeStones(list) {
  S.stones = list.map(([team, x, y]) => {
    const s = makeStone(team, x, y); s.thrown = true; s.spin = x >= 0 ? -1 : 1; return s;
  });
}
function stageShot(n) {
  S.mode = 'shot'; S.buttons = [];
  if (n === 1) {
    S.lock = LOCKS[7]; S.ice = ICE_STATES[5]; S.skip = SKIPS[7];
    S.end = 3; S.endsTotal = 8; S.totals = [2, 2]; S.hammer = 0; S.turnTeam = 0;
    S.ledger = [{ end: 1, team: 0, points: 2 }, { end: 2, team: 1, points: 2 }];
    scriptedTarget(1, -0.15, 26.6, 1);           // slate centre guard
    scriptedTarget(0, 0.55, 30.5, -1);          // brass draw writes the groove
    scriptedTarget(1, -0.75, 29.6, 1);          // slate draw, left of house
    scriptedTarget(0, 0.85, 27.4, -1);          // brass corner guard
    scriptedTarget(1, 0.25, 30.9, -1);          // slate back of house
    scriptedTarget(0, -0.45, 29.8, 1);          // brass front of house
    placeStones([[1, -0.15, 26.6], [0, 0.55, 30.5], [1, -0.75, 29.6], [0, 0.85, 27.4], [1, 0.25, 30.9], [0, -0.45, 29.8]]);
    S.thrownByTeam = [3, 3]; S.stonesLeft = [5, 5]; S.thrownInEnd = 6;
    // Seventh stone, caught mid-ride in the written groove, brushes down.
    const moving = makeStone(0, -0.28, 25.4);
    moving.thrown = true; moving.spin = 1; moving.vx = 0.05; moving.vy = 1.1;
    S.stones.push(moving); S.movingStone = moving;
    S.brush = { active: true, x: -0.28, y: 26.1, team: 0 };
    S.brushTrail = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      S.brushTrail.push({ x: -0.55 + Math.sin(t * 2.4) * 0.22 + t * 0.27, y: 19.5 + t * 6.6 });
    }
    S.countingIds = scoreEnd(S.stones).counting;
    audit('End 3 at Holloway Deep Lock — ridged freeze, grooves like tramlines.');
    audit('Your stone is captured by the groove you wrote two throws ago: 4.1 m ridden.');
    audit('Brushes down to erase the last metre so it dies on the button, not through.');
    S.message = 'Groove-ride called — ride it, then erase';
  } else if (n === 2) {
    S.lock = LOCKS[3]; S.ice = ICE_STATES[3]; S.skip = SKIPS[20];
    S.end = 5; S.endsTotal = 8; S.totals = [4, 3]; S.hammer = 1; S.turnTeam = 0;
    S.ledger = [{ end: 1, team: 0, points: 2 }, { end: 2, team: 1, points: 1 }, { end: 3, team: 0, points: 2 }, { end: 4, team: 1, points: 2 }];
    scriptedTarget(0, 0.30, 26.8, -1);          // brass guard
    scriptedTarget(1, -0.55, 30.2, 1);          // slate draw
    scriptedTarget(0, 0.80, 29.7, -1);          // brass draw
    scriptedTarget(1, -0.90, 27.6, 1);          // slate corner guard
    scriptedTarget(0, -0.20, 30.8, 1);          // brass back house
    scriptedTarget(1, 0.45, 30.4, -1);          // slate writes a deep line
    scriptedTarget(0, -1.05, 29.9, 1);          // brass wide draw
    placeStones([[0, 0.30, 26.8], [1, -0.55, 30.2], [0, 0.80, 29.7], [1, -0.90, 27.6], [0, -0.20, 30.8], [1, 0.45, 30.4], [0, -1.05, 29.9]]);
    S.thrownByTeam = [4, 3]; S.stonesLeft = [4, 5]; S.thrownInEnd = 7;
    const moving = makeStone(0, 0.34, 24.6);
    moving.thrown = true; moving.spin = -1; moving.vx = -0.04; moving.vy = 0.95;
    S.stones.push(moving); S.movingStone = moving;
    S.brush = { active: true, x: 0.34, y: 25.3, team: 0 };
    S.brushTrail = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24;
      S.brushTrail.push({ x: 0.62 - t * 0.28 + Math.sin(t * 9) * 0.16, y: 18.8 + t * 6.5 });
    }
    S.countingIds = scoreEnd(S.stones).counting;
    audit('End 5 at Dunmore Staircase — frost bloom grips, brushes earn their keep.');
    audit('Sweeping erases Noor Haddad\u2019s written line ahead of your draw: 0.42 depth scrubbed.');
    audit('Curl killed by the brush; stone holding the fall line toward the four-foot.');
    S.message = 'Erase the tramline, then draw';
  } else if (n === 3) {
    S.lock = LOCKS[11]; S.ice = ICE_STATES[1]; S.skip = SKIPS[11];
    S.end = 6; S.endsTotal = 8; S.totals = [5, 4]; S.hammer = 0; S.turnTeam = 1;
    S.ledger = [{ end: 1, team: 1, points: 2 }, { end: 2, team: 0, points: 2 }, { end: 3, team: 0, points: 1 }, { end: 4, team: 1, points: 2 }, { end: 5, team: 0, points: 2 }];
    const seq = [
      [1, -0.15, 26.6, 1], [0, 0.55, 30.5, -1], [1, -0.75, 29.6, 1], [0, 0.85, 27.4, -1],
      [1, 0.25, 30.9, -1], [0, -0.45, 29.8, 1], [1, 1.05, 30.1, -1], [0, -0.95, 30.6, 1],
      [1, -0.35, 27.8, 1], [0, 0.15, 29.5, -1], [1, -1.15, 29.8, 1], [0, 0.95, 30.9, -1],
    ];
    seq.forEach(([t, tx, ty, c]) => scriptedTarget(t, tx, ty, c, t === 0));
    placeStones(seq.map(([t, tx, ty]) => [t, tx, ty]));
    S.thrownByTeam = [6, 6]; S.stonesLeft = [2, 2]; S.thrownInEnd = 12;
    S.brushTrail = [];
    for (let i = 0; i <= 18; i++) { const t = i / 18; S.brushTrail.push({ x: -0.4 + t * 0.5, y: 21 + t * 6.4 }); }
    S.brush = { active: true, x: 0.1, y: 27.6, team: 0 };
    const score = scoreEnd(S.stones);
    S.countingIds = score.counting;
    audit(`End 6 at Larkspur Flight — ${score.team >= 0 ? TEAM[score.team].short + ' counting ' + score.points : 'house empty'} with two stones each to come.`);
    audit('Gold rings mark the counting stones; shot stone measured to the button above.');
    audit('Grooves from twelve throws still steer the last four — read the writing.');
    S.message = 'House counting — hammer still to come';
  } else {
    S.lock = LOCKS[11]; S.ice = ICE_STATES[7]; S.skip = SKIPS[11];
    S.end = 1; S.totals = [0, 0]; S.hammer = 0;
    scriptedTarget(1, -0.15, 26.6, 1); scriptedTarget(0, 0.55, 30.5, -1);
    scriptedTarget(1, -0.75, 29.6, 1); scriptedTarget(0, 0.85, 27.4, -1);
    S.thrownByTeam = [2, 2]; S.stonesLeft = [6, 6];
    S.brushTrail = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16; S.brushTrail.push({ x: 0.3 - t * 0.3, y: 20 + t * 6 }); }
    S.brush = { active: true, x: 0, y: 26.2, team: 0 };
    buildTournament(false);
    S.tournament.rounds[0][1].score = '6–4';
    S.tournament.rounds[0][2].score = '5–7';
    S.tournament.rounds[0][3].score = '8–3';
    S.mode = 'bracket'; S.buttons = [];
    audit('Flight tournament: 8 skips, quarter-finals on four locks, final at Larkspur.');
    audit('Career ledger, 48 named shots and every groove you ride are kept in the book.');
    S.message = 'Win the flight, chalk the wall';
  }
  refreshHash();
}

// ---------- main loop ----------
let last = performance.now(), accumulator = 0;
function frame(now) {
  const dtReal = Math.min(0.05, (now - last) / 1000); last = now;
  S.time += dtReal;
  S.gaugeAngle = -0.6 + Math.sin(S.time * 0.7) * 0.25 + (S.movingStone ? Math.hypot(S.movingStone.vx, S.movingStone.vy) * 0.22 : 0);

  if (S.mode === 'aiWait') {
    S.aiTimer -= dtReal;
    if (S.aiTimer <= 0) {
      const choice = chooseThrow(
        { stones: S.stones, grooves: S.grooves, env: env(), team: 1, thrownCount: S.thrownInEnd, stonesLeft: S.stonesLeft[1], hammerTeam: S.hammer },
        S.skip, S.rng);
      audit(`Skip's call: ${choice.why}.`);
      launchStone(choice.spec, 1, choice.sweep, `${S.skip.name} throws`);
    }
  }
  if (S.mode === 'sliding' && S.movingStone) {
    accumulator += dtReal * 1.65; // a throw at readable speed
    const dt = 1 / 240;
    const beforeCollisions = throwAudit.collisions;
    while (accumulator >= dt && S.mode === 'sliding') {
      accumulator -= dt;
      let sweep = null;
      const stone = S.movingStone;
      const sp = Math.hypot(stone.vx, stone.vy);
      if (throwTeam === 0 && (S.sweepHeld || S.mouse.down) && sp > 0.05) {
        const m = pxToMetres(S.mouse.x, S.mouse.y);
        const bx = clamp(m.x, stone.x - 1.1, stone.x + 1.1);
        const by = clamp(Math.max(m.y, stone.y + 0.25), stone.y + 0.25, stone.y + 1.6);
        sweep = { active: true, x: bx, y: by, power: 1 };
        S.brush = { active: true, x: bx, y: by, team: 0 };
        if (!S.brushTrail.length || Math.hypot(bx - S.brushTrail[S.brushTrail.length - 1].x, by - S.brushTrail[S.brushTrail.length - 1].y) > 0.22) {
          S.brushTrail.push({ x: bx, y: by });
          if (S.brushTrail.length > 90) S.brushTrail.shift();
        }
      } else if (throwTeam === 1 && aiSweepPlan) {
        sweep = aiSweepPlan(S.time - throwStartedAt, stone);
        if (sweep) {
          S.brush = { active: true, x: sweep.x, y: sweep.y, team: 1 };
          if (!S.brushTrail.length || Math.hypot(sweep.x - S.brushTrail[S.brushTrail.length - 1].x, sweep.y - S.brushTrail[S.brushTrail.length - 1].y) > 0.22) {
            S.brushTrail.push({ x: sweep.x, y: sweep.y });
            if (S.brushTrail.length > 90) S.brushTrail.shift();
          }
        } else S.brush.active = false;
      } else S.brush.active = false;
      stepPhysics(S.stones, S.grooves, env(), dt, sweep, throwAudit);
      if (!anyMoving(S.stones)) { finishThrow(); break; }
    }
    if (throwAudit.collisions > beforeCollisions) clack(1 + throwAudit.collisions * 0.3);
    if (S.movingStone) {
      setRumble(Math.hypot(S.movingStone.vx, S.movingStone.vy));
      setScrub(S.brush.active);
    }
  }
  if (S.mode === 'aim' && S.previewDirty) updatePreview();
  drawScene(ctx, S);
  requestAnimationFrame(frame);
}

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

if (SHOT) stageShot(Number(SHOT));
else { S.mode = 'menu'; refreshButtons(); }
requestAnimationFrame(frame);
