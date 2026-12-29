// GROOVEWRIGHT rendering: a frozen canal lock seen from above. The sheet
// runs left (hack) to right (house); length is compressed, width stretched,
// so grooves, guards and the house all read at a glance. Brass gauges,
// tarred timber and slate — the lock-keeper's yard, not an arena.
import { SHEET, distToButton } from './physics.js';
import { LOCKS, SKIPS, ICE_STATES, SHOT_TYPES, CHALLENGES } from './data.js';

export const W = 1280, H = 800;
export const SHEET_RECT = { x: 34, y: 118, w: 852, h: 452 }; // px
const PX_PER_M_Y = SHEET_RECT.w / 34.6;        // along-sheet
const PX_PER_M_X = SHEET_RECT.h / 5.6;         // across-sheet (stretched)
export function toPx(x, y) {
  return {
    px: SHEET_RECT.x + (y + 0.3) * PX_PER_M_Y,
    py: SHEET_RECT.y + SHEET_RECT.h / 2 + x * PX_PER_M_X,
  };
}
export const TEAM = [
  { name: 'YOU · Brass', short: 'BRASS', color: '#c8402a', dark: '#8f2a1a', light: '#f2a08c' },
  { name: 'SKIP · Slate', short: 'SLATE', color: '#2456a6', dark: '#173a73', light: '#9db9e8' },
];
const INK = '#17242e', PAPER = '#f4ecd9', BRASS = '#b8862e';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function text(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}
function sans(ctx, s, x, y, size, color, align = 'left', weight = '700') {
  ctx.fillStyle = color; ctx.font = `${weight} ${size}px 'Segoe UI', Arial, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(s, x, y);
}

// Deterministic speckle so the ice texture is identical every frame.
function speckle(ctx, seed, n, color, alpha) {
  let a = seed >>> 0;
  const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  ctx.fillStyle = color; ctx.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    const x = SHEET_RECT.x + rnd() * SHEET_RECT.w, y = SHEET_RECT.y + rnd() * SHEET_RECT.h;
    ctx.fillRect(x, y, 2.2, 2.2);
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, S) {
  // Yard backdrop: tarred timber + slate.
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#22303a'); bg.addColorStop(0.55, '#2c3e47'); bg.addColorStop(1, '#1a262e');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  for (let x = 0; x < W; x += 86) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x - 30, H); ctx.stroke(); }

  drawTopBar(ctx, S);
  drawSheet(ctx, S);
  drawGrooves(ctx, S);
  drawPreview(ctx, S);
  drawBrushTrail(ctx, S);
  drawStones(ctx, S);
  drawBrush(ctx, S);
  drawRightPanel(ctx, S);
  drawAuditStrip(ctx, S);
  if (S.mode === 'menu') drawMenu(ctx, S);
  if (S.mode === 'bracket') drawBracket(ctx, S);
  if (S.mode === 'career') drawCareer(ctx, S);
  if (S.mode === 'challenges') drawChallenges(ctx, S);
  if (S.mode === 'endScore' || S.mode === 'matchEnd') drawEndCard(ctx, S);
  drawButtons(ctx, S);
}

function drawTopBar(ctx, S) {
  ctx.fillStyle = '#141f27'; ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 92, W, 3);
  text(ctx, 'GROOVEWRIGHT', 34, 32, 33, PAPER);
  sans(ctx, 'the ice remembers every groove', 36, 66, 14, '#c9b98a', 'left', '600');
  // End / hammer / score: the three facts a curling screenshot must carry.
  const cx = 700;
  sans(ctx, `END ${S.end} / ${S.endsTotal}`, cx - 235, 30, 21, '#ffffff', 'center', '800');
  sans(ctx, S.hammer === 0 ? 'HAMMER: YOU' : 'HAMMER: SKIP', cx - 235, 62, 16, S.hammer === 0 ? '#f2a08c' : '#9db9e8', 'center', '800');
  rr(ctx, cx - 140, 12, 290, 68, 10); ctx.fillStyle = PAPER; ctx.fill();
  sans(ctx, `${TEAM[0].short} ${S.totals[0]} — ${S.totals[1]} ${TEAM[1].short}`, cx + 5, 36, 25, INK, 'center', '900');
  sans(ctx, S.turnTeam === 0 ? 'your stone' : `${S.skip.name} to throw`, cx + 5, 64, 14, '#5a4a2a', 'center', '700');
  sans(ctx, S.lock.name, 1246, 28, 19, '#ffffff', 'right', '800');
  sans(ctx, `${S.ice.name} · vs ${S.skip.name} (${S.skip.rating})`, 1246, 54, 14, '#c9d4dc', 'right', '600');
  sans(ctx, `seed ${S.seed} · #${S.hash}`, 1246, 76, 12, '#8fa3b0', 'right', '600');
}

function drawSheet(ctx, S) {
  const R = SHEET_RECT;
  // Lock walls: stone coping + timber gates at both ends.
  rr(ctx, R.x - 14, R.y - 16, R.w + 28, R.h + 32, 14);
  ctx.fillStyle = '#3d4a52'; ctx.fill(); ctx.strokeStyle = '#10181e'; ctx.lineWidth = 3; ctx.stroke();
  const ice = ctx.createLinearGradient(R.x, R.y, R.x + R.w, R.y);
  ice.addColorStop(0, S.lock.tint); ice.addColorStop(0.7, '#eef5f8'); ice.addColorStop(1, '#e3eef4');
  rr(ctx, R.x, R.y, R.w, R.h, 8); ctx.fillStyle = ice; ctx.fill();
  ctx.save(); rr(ctx, R.x, R.y, R.w, R.h, 8); ctx.clip();
  speckle(ctx, 12345, 900, '#ffffff', 0.5);
  speckle(ctx, 777, 500, '#9db8c6', 0.35);
  // Side lines at the lock's playable width.
  for (const sx of [-S.lock.width, S.lock.width]) {
    const a = toPx(sx, -0.3), b = toPx(sx, 34.3);
    ctx.strokeStyle = S.lock.trim; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke();
  }
  // Centre line.
  let a = toPx(0, -0.3), b = toPx(0, 34.3);
  ctx.strokeStyle = 'rgba(36,86,166,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(a.px, a.py); ctx.lineTo(b.px, b.py); ctx.stroke(); ctx.setLineDash([]);
  // Hack.
  a = toPx(0, 0.6);
  ctx.fillStyle = '#2b2b2b'; rr(ctx, a.px - 5, a.py - 26, 10, 52, 4); ctx.fill();
  sans(ctx, 'HACK', a.px, a.py + 44, 12, '#4a5a64', 'center', '800');
  // Hog line + free-guard-zone shading.
  const hog = toPx(0, SHEET.hogY), tee = toPx(0, SHEET.teeY);
  ctx.fillStyle = 'rgba(184,134,46,0.13)';
  ctx.fillRect(hog.px, R.y, tee.px - hog.px, R.h);
  ctx.strokeStyle = '#c8402a'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hog.px, R.y + 4); ctx.lineTo(hog.px, R.y + R.h - 4); ctx.stroke();
  sans(ctx, 'HOG LINE', hog.px, R.y + 18, 13, '#a03020', 'center', '900');
  sans(ctx, 'FREE GUARD ZONE', (hog.px + tee.px) / 2, R.y + R.h - 16, 12, '#8a6a24', 'center', '800');
  // House rings (ellipses: width is stretched so the house reads).
  const ringColors = ['#2456a6', '#ffffff', '#c8402a', '#ffffff'];
  for (let i = 0; i < 4; i++) {
    const r = SHEET.rings[i];
    ctx.beginPath();
    ctx.ellipse(tee.px, tee.py, r * PX_PER_M_Y * 1.55, r * PX_PER_M_X, 0, 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(23,36,46,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(tee.px, tee.py, 5, 9, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#17242e'; ctx.fill();
  // Tee + back lines.
  ctx.strokeStyle = 'rgba(23,36,46,0.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(tee.px, R.y + 6); ctx.lineTo(tee.px, R.y + R.h - 6); ctx.stroke();
  const back = toPx(0, SHEET.backY);
  ctx.strokeStyle = '#17242e'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(back.px, R.y + 4); ctx.lineTo(back.px, R.y + R.h - 4); ctx.stroke();
  sans(ctx, 'BACK', back.px, R.y + 18, 12, INK, 'center', '900');
  sans(ctx, 'HOUSE', tee.px, tee.py - SHEET.houseR * PX_PER_M_X - 16, 14, '#173a73', 'center', '900');
  ctx.restore();
  // Brass gauge on the coping.
  const gx = R.x + 40, gy = R.y + R.h - 30;
  ctx.beginPath(); ctx.arc(gx, gy, 17, 0, Math.PI * 2); ctx.fillStyle = BRASS; ctx.fill();
  ctx.beginPath(); ctx.arc(gx, gy, 12, 0, Math.PI * 2); ctx.fillStyle = PAPER; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath();
  ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(S.gaugeAngle) * 10, gy + Math.sin(S.gaugeAngle) * 10); ctx.stroke();
}

// Grooves: the written ice. Deep cells draw as dark tramlines with a pale
// polished centre; direction ticks show which way the writing runs.
function drawGrooves(ctx, S) {
  const cells = S.grooves.cellsAbove(0.10);
  ctx.save(); rr(ctx, SHEET_RECT.x, SHEET_RECT.y, SHEET_RECT.w, SHEET_RECT.h, 8); ctx.clip();
  ctx.lineCap = 'round';
  for (const c of cells) {
    const p = toPx(c.x, c.y);
    const q = toPx(c.x + c.dx * 0.30, c.y + c.dy * 0.30);
    const a = Math.min(0.62, c.depth * 0.52);
    ctx.strokeStyle = `rgba(38,64,84,${a})`;
    ctx.lineWidth = 2 + c.depth * 4.2;
    ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(q.px, q.py); ctx.stroke();
    ctx.strokeStyle = `rgba(240,248,252,${a * 0.8})`;
    ctx.lineWidth = 1.4 + c.depth * 2.2;
    ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(q.px, q.py); ctx.stroke();
  }
  ctx.restore();
  if (cells.length) {
    sans(ctx, 'written grooves — later stones ride them · sweep to erase', SHEET_RECT.x + 8, SHEET_RECT.y + SHEET_RECT.h + 22, 14, '#c9d4dc', 'left', '700');
  }
}

function drawPreview(ctx, S) {
  if (S.mode !== 'aim' || !S.preview || S.preview.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(200,64,42,0.85)'; ctx.lineWidth = 3.5; ctx.setLineDash([7, 7]);
  ctx.beginPath();
  S.preview.forEach((p, i) => { const q = toPx(p.x, p.y); i ? ctx.lineTo(q.px, q.py) : ctx.moveTo(q.px, q.py); });
  ctx.stroke(); ctx.setLineDash([]);
  const end = toPx(S.preview[S.preview.length - 1].x, S.preview[S.preview.length - 1].y);
  ctx.beginPath(); ctx.arc(end.px, end.py, 19, 0, Math.PI * 2);
  ctx.strokeStyle = '#c8402a'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}

function drawBrushTrail(ctx, S) {
  if (!S.brushTrail || S.brushTrail.length < 2) return;
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 1; i < S.brushTrail.length; i++) {
    const a = S.brushTrail[i - 1], b = S.brushTrail[i];
    const pa = toPx(a.x, a.y), pb = toPx(b.x, b.y);
    const fade = i / S.brushTrail.length;
    ctx.strokeStyle = `rgba(255,255,255,${0.10 + fade * 0.55})`;
    ctx.lineWidth = 6 + fade * 10;
    ctx.beginPath(); ctx.moveTo(pa.px, pa.py); ctx.lineTo(pb.px, pb.py); ctx.stroke();
    ctx.strokeStyle = `rgba(120,170,200,${fade * 0.5})`;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pa.px, pa.py - 9); ctx.lineTo(pb.px, pb.py - 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(pa.px, pa.py + 9); ctx.lineTo(pb.px, pb.py + 9); ctx.stroke();
  }
  ctx.restore();
}

function drawStones(ctx, S) {
  const counting = new Set(S.countingIds || []);
  const sorted = [...S.stones].filter(s => s.live).sort((a, b) => a.y - b.y);
  for (const s of sorted) {
    const p = toPx(s.x, s.y);
    const r = 17;
    ctx.beginPath(); ctx.ellipse(p.px + 3, p.py + 5, r, r * 0.82, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(20,35,45,0.30)'; ctx.fill();
    const body = ctx.createRadialGradient(p.px - 6, p.py - 7, 3, p.px, p.py, r + 2);
    body.addColorStop(0, '#e8ecee'); body.addColorStop(0.55, '#9aa6ad'); body.addColorStop(1, '#5d6a72');
    ctx.beginPath(); ctx.arc(p.px, p.py, r, 0, Math.PI * 2); ctx.fillStyle = body; ctx.fill();
    ctx.strokeStyle = '#2c383f'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.arc(p.px, p.py, r * 0.62, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(44,56,63,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    // Handle in team colour, rotated by spin so curl direction reads.
    const ang = (s.spin || 0) * 0.9 + (s.id % 5) * 0.35;
    ctx.save(); ctx.translate(p.px, p.py); ctx.rotate(ang);
    rr(ctx, -11, -4.5, 22, 9, 4.5); ctx.fillStyle = TEAM[s.team].color; ctx.fill();
    ctx.strokeStyle = TEAM[s.team].dark; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
    if (counting.has(s.id)) {
      ctx.beginPath(); ctx.arc(p.px, p.py, r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = '#e9b949'; ctx.lineWidth = 4; ctx.stroke();
      sans(ctx, 'COUNT', p.px, p.py - r - 13, 11, '#8a6a10', 'center', '900');
    }
    if (S.movingStone && s.id === S.movingStone.id) {
      ctx.beginPath(); ctx.arc(p.px, p.py, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2.5; ctx.stroke();
    }
  }
  // Distance readout for shot stone.
  const inHouseStones = S.stones.filter(s => s.live && distToButton(s) <= SHEET.houseR + SHEET.stoneR)
    .sort((a, b) => distToButton(a) - distToButton(b));
  if (inHouseStones.length) {
    const shot = inHouseStones[0];
    sans(ctx, `shot: ${TEAM[shot.team].short} ${(distToButton(shot) * 100).toFixed(0)} cm from button`,
      SHEET_RECT.x + SHEET_RECT.w - 6, SHEET_RECT.y + SHEET_RECT.h + 22, 14, '#e9d9a8', 'right', '800');
  }
}

function drawBrush(ctx, S) {
  if (!S.brush || !S.brush.active) return;
  const p = toPx(S.brush.x, S.brush.y);
  ctx.save(); ctx.translate(p.px, p.py); ctx.rotate(Math.sin(S.time * 26) * 0.30);
  for (const off of [-15, 15]) {
    rr(ctx, -6, off - 8, 34, 16, 5);
    ctx.fillStyle = S.brush.team === 0 ? '#c8402a' : '#2456a6'; ctx.fill();
    ctx.strokeStyle = '#17242e'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(244,236,217,0.9)'; ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(24, off - 6 + i * 4); ctx.lineTo(33, off - 6 + i * 4); ctx.stroke(); }
  }
  ctx.restore();
  ctx.font = "900 13px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(244,236,217,0.95)'; ctx.lineWidth = 4;
  ctx.strokeText('SWEEPING — groove erasing', p.px, p.py - 46);
  ctx.fillStyle = '#8f2a1a'; ctx.fillText('SWEEPING — groove erasing', p.px, p.py - 46);
}

function drawRightPanel(ctx, S) {
  const x = 902, w = 352;
  rr(ctx, x, 108, w, 486, 12); ctx.fillStyle = 'rgba(244,236,217,0.97)'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  let y = 134;
  text(ctx, 'Lock ledger', x + 18, y, 24, INK); y += 30;
  // Scoreboard by end.
  sans(ctx, 'END', x + 18, y, 12, '#6a5a3a', 'left', '900');
  for (let e = 1; e <= S.endsTotal; e++) sans(ctx, String(e), x + 62 + (e - 1) * 30, y, 13, '#6a5a3a', 'center', '900');
  sans(ctx, 'TOT', x + w - 26, y, 12, '#6a5a3a', 'center', '900'); y += 20;
  for (let t = 0; t < 2; t++) {
    ctx.beginPath(); ctx.arc(x + 26, y, 8, 0, Math.PI * 2); ctx.fillStyle = TEAM[t].color; ctx.fill();
    for (let e = 1; e <= S.endsTotal; e++) {
      const row = S.ledger[e - 1];
      const v = row && row.team === t ? String(row.points) : (row ? '·' : '');
      sans(ctx, v, x + 62 + (e - 1) * 30, y, 16, INK, 'center', '800');
    }
    sans(ctx, String(S.totals[t]), x + w - 26, y, 19, INK, 'center', '900');
    y += 26;
  }
  y += 2;
  ctx.fillStyle = '#d8c9a3'; ctx.fillRect(x + 16, y, w - 32, 2); y += 20;
  // Stones remaining this end.
  sans(ctx, `Stones left — end ${S.end}`, x + 18, y, 14, INK, 'left', '800'); y += 20;
  for (let t = 0; t < 2; t++) {
    sans(ctx, TEAM[t].short, x + 18, y, 12, TEAM[t].dark, 'left', '900');
    for (let i = 0; i < SHEET.stonesPerEnd; i++) {
      ctx.beginPath(); ctx.arc(x + 82 + i * 23, y, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = i < S.stonesLeft[t] ? TEAM[t].color : '#d9d2bd'; ctx.fill();
      ctx.strokeStyle = '#8a7a52'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    if (S.hammer === t) sans(ctx, 'HAMMER', x + w - 38, y, 10.5, '#8a6a10', 'center', '900');
    y += 24;
  }
  y += 4;
  // Shot call + meters (aim mode) or skip card.
  if (S.mode === 'aim') {
    sans(ctx, `Call: ${S.shotType.name} — ${S.shotType.blurb}`, x + 18, y, 13.5, INK, 'left', '700'); y += 24;
    meter(ctx, x + 18, y, w - 36, 'WEIGHT', S.aim.weight01, '#c8402a', S.aim.weightLabel); y += 34;
    meter(ctx, x + 18, y, w - 36, 'LINE (aim)', S.aim.line01, '#2456a6', S.aim.lineLabel); y += 34;
    sans(ctx, `Turn: ${S.aim.curl > 0 ? 'IN-TURN (curls left)' : 'OUT-TURN (curls right)'}  [Q/E]`, x + 18, y, 14, INK, 'left', '800'); y += 22;
    sans(ctx, 'Drag on sheet to aim · wheel = weight · SPACE throw', x + 18, y, 13, '#5a4a2a', 'left', '700'); y += 20;
    sans(ctx, 'While sliding: hold SPACE / mouse to sweep & erase', x + 18, y, 13, '#5a4a2a', 'left', '700'); y += 20;
  } else {
    sans(ctx, `${S.skip.name} · ${S.skip.club}`, x + 18, y, 16, INK, 'left', '900'); y += 22;
    sans(ctx, `“${S.skip.line}”`, x + 18, y, 13.5, '#5a4a2a', 'left', '600'); y += 24;
    meter(ctx, x + 18, y, w - 36, 'GROOVE TRUST', S.skip.grooveTrust, '#2456a6', ''); y += 32;
    meter(ctx, x + 18, y, w - 36, 'AGGRESSION', S.skip.aggression, '#c8402a', ''); y += 32;
    meter(ctx, x + 18, y, w - 36, 'BRUSHES', S.skip.sweepSkill, '#3f6b35', ''); y += 32;
  }
  y = Math.max(y, 470);
  ctx.fillStyle = '#d8c9a3'; ctx.fillRect(x + 16, y, w - 32, 2); y += 20;
  sans(ctx, `${LOCKS.length} locks · ${SKIPS.length} skips · ${CHALLENGES.length} named shots`, x + 18, y, 13.5, INK, 'left', '800'); y += 20;
  sans(ctx, `${ICE_STATES.length} ice states · ${SHOT_TYPES.length} shot types · 13,824 setups`, x + 18, y, 13.5, INK, 'left', '800'); y += 20;
  sans(ctx, S.message || '', x + 18, y, 13.5, '#8f2a1a', 'left', '800');
}

function meter(ctx, x, y, w, label, v01, color, valueLabel) {
  sans(ctx, label, x, y, 12, '#6a5a3a', 'left', '900');
  if (valueLabel) sans(ctx, valueLabel, x + w, y, 12, INK, 'right', '800');
  rr(ctx, x, y + 9, w, 12, 6); ctx.fillStyle = '#ddd2b4'; ctx.fill();
  rr(ctx, x, y + 9, Math.max(10, w * Math.min(1, Math.max(0, v01))), 12, 6); ctx.fillStyle = color; ctx.fill();
}

function drawAuditStrip(ctx, S) {
  rr(ctx, 34, 648, 1220, 128, 12); ctx.fillStyle = 'rgba(20,31,39,0.94)'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2.5; ctx.stroke();
  sans(ctx, 'AUDIT — why the last stone stopped where it did', 54, 672, 14, '#e9d9a8', 'left', '900');
  const lines = S.auditLines.slice(-3);
  lines.forEach((line, i) => sans(ctx, line, 54, 698 + i * 24, 16.5, '#f4ecd9', 'left', i === lines.length - 1 ? '800' : '600'));
  if (!lines.length) sans(ctx, 'No stone thrown yet. The first writing is yours.', 54, 698, 16, '#c9d4dc', 'left', '600');
  sans(ctx, S.controlsHint, 1234, 758, 13, '#8fa3b0', 'right', '700');
}

function panel(ctx, x, y, w, h, title) {
  rr(ctx, x, y, w, h, 16); ctx.fillStyle = 'rgba(244,236,217,0.98)'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 4; ctx.stroke();
  text(ctx, title, x + w / 2, y + 42, 36, INK, 'center');
}

function drawMenu(ctx, S) {
  ctx.fillStyle = 'rgba(10,18,24,0.55)'; ctx.fillRect(0, 95, 900, 540);
  panel(ctx, 70, 128, 760, 470, 'GROOVEWRIGHT');
  sans(ctx, 'Curling on the frozen canal locks, where the ice remembers.', 450, 196, 18, '#5a4a2a', 'center', '700');
  const lines = [
    'Every stone carves a GROOVE. Later stones crossing it are captured',
    'and steered along the written line, running keener and straighter.',
    'Sweeping ahead of your stone ERASES the groove and kills the curl —',
    'so the brush decides: ride the writing, or scrub it out.',
    '',
    `${LOCKS.length} canal locks · ${SKIPS.length} named skips · ${CHALLENGES.length} named shots · ${ICE_STATES.length} ice states`,
    `${SHOT_TYPES.length} shot types · 13,824 setups · ends, hammer, free-guard zone`,
  ];
  lines.forEach((l, i) => sans(ctx, l, 450, 232 + i * 27, 17, INK, 'center', i > 4 ? '800' : '600'));
  sans(ctx, `Lock: ${S.lock.name}   ·   Ice: ${S.ice.name}   ·   Skip: ${S.skip.name} (${S.skip.rating})`, 450, 446, 16, '#173a73', 'center', '900');
  sans(ctx, 'Keys: 1-6 shot type · Q/E turn · arrows aim/weight · SPACE throw & sweep', 450, 476, 14.5, '#5a4a2a', 'center', '700');
  sans(ctx, 'M menu · T tournament · C career · H challenges · N next lock', 450, 502, 14.5, '#5a4a2a', 'center', '700');
}

function drawBracket(ctx, S) {
  ctx.fillStyle = 'rgba(10,18,24,0.60)'; ctx.fillRect(0, 95, 900, 540);
  panel(ctx, 60, 118, 780, 500, 'Flight Tournament — 8 skips');
  const rounds = S.tournament.rounds;
  rounds.forEach((round, ri) => {
    const x = 110 + ri * 255;
    sans(ctx, ['QUARTER-FINALS', 'SEMI-FINALS', 'FLIGHT FINAL'][ri] || '', x + 95, 196, 14, '#8a6a10', 'center', '900');
    round.forEach((m, mi) => {
      const y = 232 + mi * (ri === 0 ? 86 : ri === 1 ? 150 : 220);
      rr(ctx, x, y, 210, 64, 10); ctx.fillStyle = m.you ? '#f6dfc9' : '#ffffff'; ctx.fill();
      ctx.strokeStyle = '#b8a678'; ctx.lineWidth = 2; ctx.stroke();
      sans(ctx, m.a, x + 12, y + 20, 14.5, INK, 'left', '800');
      sans(ctx, m.b, x + 12, y + 44, 14.5, INK, 'left', '800');
      if (m.score) sans(ctx, m.score, x + 196, y + 32, 15, '#8f2a1a', 'right', '900');
    });
  });
  sans(ctx, S.tournament.note, 450, 592, 15, '#5a4a2a', 'center', '800');
}

function drawCareer(ctx, S) {
  ctx.fillStyle = 'rgba(10,18,24,0.60)'; ctx.fillRect(0, 95, 900, 540);
  panel(ctx, 60, 118, 780, 500, 'Lock-Keeper Career');
  const c = S.career;
  sans(ctx, `Season ${c.season} · ${c.wins}W – ${c.losses}L · keeper rating ${c.rating} · grooves ridden ${c.groovesRidden} · erased ${c.groovesErased}`, 450, 196, 16, INK, 'center', '900');
  c.table.slice(0, 10).forEach((row, i) => {
    const y = 238 + i * 34;
    if (row.you) { rr(ctx, 130, y - 15, 640, 30, 8); ctx.fillStyle = '#f6dfc9'; ctx.fill(); }
    sans(ctx, `${i + 1}.`, 160, y, 16, '#6a5a3a', 'right', '900');
    sans(ctx, row.name, 180, y, 16, INK, 'left', row.you ? '900' : '700');
    sans(ctx, row.club, 430, y, 14, '#5a4a2a', 'left', '600');
    sans(ctx, `${row.wins}W ${row.losses}L · ${row.points} pts`, 750, y, 15, INK, 'right', '800');
  });
  sans(ctx, 'Win matches to climb the flight; the top four contest the Larkspur final.', 450, 592, 15, '#5a4a2a', 'center', '800');
}

function drawChallenges(ctx, S) {
  ctx.fillStyle = 'rgba(10,18,24,0.60)'; ctx.fillRect(0, 95, 900, 540);
  panel(ctx, 60, 118, 780, 500, '48 Named Shots — the lock-house wall');
  CHALLENGES.slice(S.challengePage * 16, S.challengePage * 16 + 16).forEach((ch, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 105 + col * 385, y = 212 + row * 46;
    const done = S.challengesDone.includes(ch.id);
    rr(ctx, x, y - 18, 365, 40, 8); ctx.fillStyle = done ? '#dcead2' : '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#b8a678'; ctx.lineWidth = 1.6; ctx.stroke();
    sans(ctx, `${ch.id}. ${ch.name}`, x + 12, y - 4, 14.5, INK, 'left', '900');
    sans(ctx, `${ch.goal} · par ${ch.par}${done ? ' · DONE' : ''}`, x + 12, y + 13, 12, '#5a4a2a', 'left', '600');
  });
  sans(ctx, `Page ${S.challengePage + 1} / 3 · click a shot to play it · ${S.challengesDone.length}/48 chalked off`, 450, 592, 15, '#5a4a2a', 'center', '800');
}

function drawEndCard(ctx, S) {
  ctx.fillStyle = 'rgba(10,18,24,0.45)'; ctx.fillRect(0, 95, 900, 540);
  panel(ctx, 190, 210, 520, 300, S.mode === 'matchEnd' ? 'Match decided' : `End ${S.end} scored`);
  sans(ctx, S.endCardLine1, 450, 300, 21, INK, 'center', '900');
  sans(ctx, S.endCardLine2, 450, 340, 17, '#5a4a2a', 'center', '700');
  sans(ctx, `${TEAM[0].short} ${S.totals[0]} — ${S.totals[1]} ${TEAM[1].short}`, 450, 392, 34, INK, 'center', '900');
  sans(ctx, S.mode === 'matchEnd' ? 'SPACE: back to the lock-house menu' : 'SPACE: next end — grooves fade, writing remains', 450, 452, 15, '#8f2a1a', 'center', '800');
}

function drawButtons(ctx, S) {
  for (const b of S.buttons) {
    rr(ctx, b.x, b.y, b.w, b.h, 9);
    ctx.fillStyle = b.primary ? '#c8402a' : 'rgba(244,236,217,0.96)'; ctx.fill();
    ctx.strokeStyle = b.primary ? '#8f2a1a' : BRASS; ctx.lineWidth = 2.4; ctx.stroke();
    sans(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2, b.size || 15, b.primary ? '#ffffff' : INK, 'center', '900');
  }
}
