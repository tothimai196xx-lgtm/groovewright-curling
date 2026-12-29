// GROOVEWRIGHT rendering: a frozen canal lock seen from above. The sheet
// runs left (hack) to right (house); length is compressed, width stretched,
// so grooves, guards and the house all read at a glance. Brass gauges,
// tarred timber and slate — the lock-keeper's yard, not an arena.
import { SHEET, distToButton } from './physics.js';
import { LOCKS, SKIPS, ICE_STATES, SHOT_TYPES, CHALLENGES, PUZZLES, CONTRACTS, BALLAST_CLASSES, ballastById, SETUP_COUNT } from './data.js';
import { caliper } from './systems.js';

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
  drawSluiceGate(ctx, S);
  drawGhost(ctx, S);
  drawPreview(ctx, S);
  drawCaliper(ctx, S);
  drawBrushTrail(ctx, S);
  drawStones(ctx, S);
  drawBrush(ctx, S);
  drawRightPanel(ctx, S);
  drawAuditStrip(ctx, S);
  if (S.mode === 'menu') drawMenu(ctx, S);
  if (S.mode === 'bracket') drawBracket(ctx, S);
  if (S.mode === 'career') drawCareer(ctx, S);
  if (S.mode === 'challenges') drawChallenges(ctx, S);
  if (S.mode === 'puzzles') drawPuzzles(ctx, S);
  if (S.mode === 'endScore' || S.mode === 'matchEnd') drawEndCard(ctx, S);
  drawButtons(ctx, S);
}

function drawTopBar(ctx, S) {
  ctx.fillStyle = '#141f27'; ctx.fillRect(0, 0, W, 92);
  ctx.fillStyle = BRASS; ctx.fillRect(0, 92, W, 3);
  text(ctx, 'GROOVEWRIGHT v3', 34, 32, 33, PAPER);
  sans(ctx, 'sluice gates · ballast stones · groove law', 36, 66, 13.5, '#c9b98a', 'left', '600');
  // End / hammer / score: the three facts a curling screenshot must carry.
  const cx = 700;
  sans(ctx, `END ${S.end} / ${S.endsTotal}`, cx - 235, 30, 21, '#ffffff', 'center', '800');
  sans(ctx, S.hammer === 0 ? 'HAMMER: YOU' : 'HAMMER: SKIP', cx - 235, 62, 16, S.hammer === 0 ? '#f2a08c' : '#9db9e8', 'center', '800');
  rr(ctx, cx - 140, 12, 290, 68, 10); ctx.fillStyle = PAPER; ctx.fill();
  sans(ctx, `${TEAM[0].short} ${S.totals[0]} — ${S.totals[1]} ${TEAM[1].short}`, cx + 5, 36, 25, INK, 'center', '900');
  sans(ctx, S.mode2P ? (S.turnTeam === 0 ? 'Keeper 1 · Brass' : 'Keeper 2 · Slate · 2P hotseat')
    : (S.turnTeam === 0 ? 'your stone' : `${S.skip.name} to throw`), cx + 5, 64, 14, '#5a4a2a', 'center', '700');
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

// Grooves by tier: shallow = pale scratch (refreezes shut), written = dark
// line, deep tramline = brass-edged rail. Owner tint on the edge; junction
// switches get a brass diamond where two written lines cross.
function drawGrooves(ctx, S) {
  const cells = S.grooves.cellsAbove(0.10);
  ctx.save(); rr(ctx, SHEET_RECT.x, SHEET_RECT.y, SHEET_RECT.w, SHEET_RECT.h, 8); ctx.clip();
  ctx.lineCap = 'round';
  for (const c of cells) {
    const p = toPx(c.x, c.y);
    const q = toPx(c.x + c.dx * 0.30, c.y + c.dy * 0.30);
    const a = Math.min(0.62, c.depth * 0.52);
    if (c.grade === 'deep') {
      ctx.strokeStyle = c.owner === 1 ? 'rgba(36,86,166,0.85)' : 'rgba(184,134,46,0.90)';
      ctx.lineWidth = 8.5;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(q.px, q.py); ctx.stroke();
    }
    ctx.strokeStyle = c.grade === 'shallow' ? `rgba(120,150,170,${a * 0.7})` : `rgba(38,64,84,${a})`;
    ctx.lineWidth = 2 + c.depth * 4.2;
    ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(q.px, q.py); ctx.stroke();
    ctx.strokeStyle = `rgba(240,248,252,${a * 0.8})`;
    ctx.lineWidth = 1.4 + c.depth * 2.2;
    ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(q.px, q.py); ctx.stroke();
  }
  // Sluice channel: running water in the deep tramlines, bright cyan
  // with flow chevrons pointing down-channel toward the house.
  if (S.grooves.sluiceOpen) {
    for (const c of cells) {
      if (!c.channel || c.channel <= 0.25) continue;
      const p = toPx(c.x, c.y);
      const q = toPx(c.x + c.dx * 0.34, c.y + c.dy * 0.34);
      ctx.strokeStyle = 'rgba(24,160,210,0.75)';
      ctx.lineWidth = 9 + c.channel * 5;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(q.px, q.py); ctx.stroke();
      ctx.strokeStyle = 'rgba(190,240,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(p.px, p.py); ctx.lineTo(q.px, q.py); ctx.stroke();
      if ((Math.round(c.x * 5) + Math.round(c.y * 5)) % 4 === 0) {
        const ang = Math.atan2(q.py - p.py, q.px - p.px);
        ctx.save(); ctx.translate(q.px, q.py); ctx.rotate(ang);
        ctx.fillStyle = '#e8fbff';
        ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(-4, -5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }
  // Junction switch diamonds (thinned so crossings read, not confetti).
  for (const c of cells) {
    if (!c.junction) continue;
    if ((Math.round(c.x * 5) + Math.round(c.y * 5)) % 5 !== 0) continue;
    const p = toPx(c.x, c.y);
    ctx.save(); ctx.translate(p.px, p.py); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = '#e9b949'; ctx.strokeStyle = '#17242e'; ctx.lineWidth = 1.6;
    ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12);
    ctx.restore();
  }
  ctx.restore();
  if (cells.length) {
    sans(ctx, S.grooves.sluiceOpen
      ? 'SLUICE CHANNEL running (cyan) · deep tramline grips · ◆ junction · shallow washed away'
      : 'grooves: shallow fades · written captures · DEEP tramline grips · ◆ junction switch',
      SHEET_RECT.x + 8, SHEET_RECT.y + SHEET_RECT.h + 22, 13.5, '#c9d4dc', 'left', '700');
  }
}

// The lock's sluice gate at the hack end: timber paddles + brass wheel.
// Open = paddles raised, water sheet pouring onto the ice; shut = closed.
function drawSluiceGate(ctx, S) {
  const open = S.grooves.sluiceOpen;
  const gx = SHEET_RECT.x + 16, gy = SHEET_RECT.y + SHEET_RECT.h / 2;
  ctx.save();
  // Gate frame across the sheet width at the hack end.
  rr(ctx, gx - 13, SHEET_RECT.y + 26, 26, SHEET_RECT.h - 52, 6);
  ctx.fillStyle = open ? 'rgba(20,88,110,0.88)' : 'rgba(92,64,38,0.92)'; ctx.fill();
  ctx.strokeStyle = '#17242e'; ctx.lineWidth = 2.5; ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const yy = SHEET_RECT.y + 52 + i * ((SHEET_RECT.h - 104) / 6);
    ctx.strokeStyle = open ? 'rgba(190,240,255,0.8)' : 'rgba(244,236,217,0.45)';
    ctx.lineWidth = open ? 4 : 2.5;
    ctx.beginPath(); ctx.moveTo(gx - 9, yy); ctx.lineTo(gx + 9, yy); ctx.stroke();
    if (open) { // water jets spilling onto the sheet
      ctx.strokeStyle = 'rgba(24,160,210,0.55)'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(gx + 13, yy); ctx.lineTo(gx + 52, yy + (yy < gy ? 7 : -7)); ctx.stroke();
    }
  }
  // Brass gate wheel.
  ctx.beginPath(); ctx.arc(gx, gy, 21, 0, Math.PI * 2);
  ctx.fillStyle = '#b8862e'; ctx.fill(); ctx.strokeStyle = '#17242e'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.arc(gx, gy, 13, 0, Math.PI * 2);
  ctx.fillStyle = open ? '#18a0d2' : '#f4ecd9'; ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#17242e'; ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const a = S.time * (open ? 1.6 : 0) + i * Math.PI / 2 + 0.4;
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(a) * 19, gy + Math.sin(a) * 19); ctx.stroke();
  }
  ctx.font = "900 13px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(244,236,217,0.95)'; ctx.lineWidth = 4;
  const label = open ? `SLUICE GATE OPEN · flow ${S.lock.sluice.toFixed(2)}` : 'SLUICE GATE SHUT [G]';
  ctx.strokeText(label, gx + 26, SHEET_RECT.y + 34);
  ctx.fillStyle = open ? '#0b6b82' : '#5a3a1a';
  ctx.fillText(label, gx + 26, SHEET_RECT.y + 34);
  ctx.restore();
}

// Ghost / what-if replay: the no-sweep line (or last throw) in cyan dashes.
function drawGhost(ctx, S) {
  if (!S.ghostPath || S.ghostPath.length < 2) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,160,190,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([4, 7]);
  ctx.beginPath();
  S.ghostPath.forEach((p, i) => { const q = toPx(p.x, p.y); i ? ctx.lineTo(q.px, q.py) : ctx.moveTo(q.px, q.py); });
  ctx.stroke(); ctx.setLineDash([]);
  const end = toPx(S.ghostPath[S.ghostPath.length - 1].x, S.ghostPath[S.ghostPath.length - 1].y);
  ctx.beginPath(); ctx.arc(end.px, end.py, 15, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(20,160,190,0.95)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.font = "900 12px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = 'center';
  ctx.strokeStyle = 'rgba(244,236,217,0.95)'; ctx.lineWidth = 4;
  const label = S.ghostLabel || 'GHOST (no-sweep line)';
  const mid = S.ghostPath[Math.floor(S.ghostPath.length * 0.55)];
  const mp = toPx(mid.x, mid.y);
  ctx.strokeText(label, mp.px, mp.py - 30);
  ctx.fillStyle = '#0b6b82'; ctx.fillText(label, mp.px, mp.py - 30);
  ctx.restore();
}

// Caliper: measured lines from the button to the closest house stones.
function drawCaliper(ctx, S) {
  const rows = caliper(S.stones).slice(0, 3);
  if (!rows.length) return;
  const tee = toPx(0, SHEET.teeY);
  ctx.save();
  rows.forEach((r, i) => {
    const p = toPx(r.x, r.y);
    ctx.strokeStyle = i === 0 ? 'rgba(233,185,73,0.95)' : 'rgba(90,74,42,0.55)';
    ctx.lineWidth = i === 0 ? 2.6 : 1.6; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(tee.px, tee.py); ctx.lineTo(p.px, p.py); ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = "900 12px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(244,236,217,0.95)'; ctx.lineWidth = 4;
    ctx.strokeText(`${r.cm} cm`, (tee.px + p.px) / 2, (tee.py + p.py) / 2 - 8);
    ctx.fillStyle = '#5a4a2a'; ctx.fillText(`${r.cm} cm`, (tee.px + p.px) / 2, (tee.py + p.py) / 2 - 8);
  });
  ctx.restore();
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
    const bal = ballastById(s.ballast);
    const r = s.ballast === 'heavy' ? 19.5 : s.ballast === 'light' ? 14.5 : 17;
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
    // Ballast badge: L light / S standard / H heavy, on every stone.
    ctx.beginPath(); ctx.arc(p.px + r * 0.78, p.py - r * 0.78, 9, 0, Math.PI * 2);
    ctx.fillStyle = s.ballast === 'heavy' ? '#3a2c14' : s.ballast === 'light' ? '#e8fbff' : '#f4ecd9';
    ctx.fill(); ctx.strokeStyle = '#17242e'; ctx.lineWidth = 1.8; ctx.stroke();
    sans(ctx, bal.badge, p.px + r * 0.78, p.py - r * 0.78 + 0.5, 11.5,
      s.ballast === 'heavy' ? '#f2d98c' : '#17242e', 'center', '900');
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
  const brushLabel = S.brushMode === 'reshape' ? 'RESHAPE — bending the groove' : 'SWEEPING — groove erasing';
  ctx.strokeText(brushLabel, p.px, p.py - 46);
  ctx.fillStyle = S.brushMode === 'reshape' ? '#0b6b82' : '#8f2a1a';
  ctx.fillText(brushLabel, p.px, p.py - 46);
}

function drawRightPanel(ctx, S) {
  const x = 902, w = 352;
  rr(ctx, x, 108, w, 486, 12); ctx.fillStyle = 'rgba(244,236,217,0.97)'; ctx.fill();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 3; ctx.stroke();
  let y = 130;
  text(ctx, 'Lock ledger', x + 18, y, 24, INK); y += 26;
  // Scoreboard by end.
  sans(ctx, 'END', x + 18, y, 12, '#6a5a3a', 'left', '900');
  for (let e = 1; e <= S.endsTotal; e++) sans(ctx, String(e), x + 62 + (e - 1) * 30, y, 13, '#6a5a3a', 'center', '900');
  sans(ctx, 'TOT', x + w - 26, y, 12, '#6a5a3a', 'center', '900'); y += 18;
  for (let t = 0; t < 2; t++) {
    ctx.beginPath(); ctx.arc(x + 26, y, 8, 0, Math.PI * 2); ctx.fillStyle = TEAM[t].color; ctx.fill();
    for (let e = 1; e <= S.endsTotal; e++) {
      const row = S.ledger[e - 1];
      const v = row && row.team === t ? String(row.points) : (row ? '·' : '');
      sans(ctx, v, x + 62 + (e - 1) * 30, y, 16, INK, 'center', '800');
    }
    sans(ctx, String(S.totals[t]), x + w - 26, y, 19, INK, 'center', '900');
    y += 23;
  }
  y += 2;
  ctx.fillStyle = '#d8c9a3'; ctx.fillRect(x + 16, y, w - 32, 2); y += 16;
  // Stones remaining this end.
  sans(ctx, `Stones left — end ${S.end}`, x + 18, y, 14, INK, 'left', '800'); y += 18;
  for (let t = 0; t < 2; t++) {
    sans(ctx, TEAM[t].short, x + 18, y, 12, TEAM[t].dark, 'left', '900');
    for (let i = 0; i < SHEET.stonesPerEnd; i++) {
      ctx.beginPath(); ctx.arc(x + 82 + i * 23, y, 8.5, 0, Math.PI * 2);
      ctx.fillStyle = i < S.stonesLeft[t] ? TEAM[t].color : '#d9d2bd'; ctx.fill();
      ctx.strokeStyle = '#8a7a52'; ctx.lineWidth = 1.4; ctx.stroke();
    }
    if (S.hammer === t) sans(ctx, 'HAMMER', x + w - 38, y, 10.5, '#8a6a10', 'center', '900');
    y += 21;
  }
  y += 2;
  // Shot call + meters (aim mode) or skip card.
  if (S.mode === 'aim') {
    sans(ctx, `Call: ${S.shotType.name} — ${S.shotType.blurb}`, x + 18, y, 13.5, INK, 'left', '700'); y += 24;
    meter(ctx, x + 18, y, w - 36, 'WEIGHT', S.aim.weight01, '#c8402a', S.aim.weightLabel); y += 34;
    meter(ctx, x + 18, y, w - 36, 'LINE (aim)', S.aim.line01, '#2456a6', S.aim.lineLabel); y += 34;
    sans(ctx, `Turn: ${S.aim.curl > 0 ? 'IN-TURN (curls left)' : 'OUT-TURN (curls right)'}  [Q/E]`, x + 18, y, 14, INK, 'left', '800'); y += 22;
    sans(ctx, 'Drag on sheet to aim · wheel = weight · SPACE throw', x + 18, y, 13, '#5a4a2a', 'left', '700'); y += 20;
    sans(ctx, 'While sliding: hold SPACE / mouse to sweep & erase', x + 18, y, 13, '#5a4a2a', 'left', '700'); y += 20;
  } else {
    sans(ctx, `${S.skip.name} · ${S.skip.club}`, x + 18, y, 16, INK, 'left', '900'); y += 20;
    sans(ctx, `“${S.skip.line.length > 46 ? S.skip.line.slice(0, 45) + '…' : S.skip.line}”`, x + 18, y, 13, '#5a4a2a', 'left', '600'); y += 18;
    meter(ctx, x + 18, y, w - 36, 'GROOVE TRUST', S.skip.grooveTrust, '#2456a6', ''); y += 30;
    meter(ctx, x + 18, y, w - 36, 'AGGRESSION', S.skip.aggression, '#c8402a', ''); y += 30;
    meter(ctx, x + 18, y, w - 36, 'BRUSHES', S.skip.sweepSkill, '#3f6b35', ''); y += 30;
  }
  y = Math.max(y, 386);
  ctx.fillStyle = '#d8c9a3'; ctx.fillRect(x + 16, y, w - 32, 2); y += 16;
  // v3 sluice gate status + ballast selector chips.
  const gateOpen = S.grooves.sluiceOpen;
  sans(ctx, gateOpen ? `SLUICE GATE: OPEN · flow ${S.lock.sluice.toFixed(2)} · channel ${S.channelMetres[0].toFixed(1)}–${S.channelMetres[1].toFixed(1)} m`
    : `SLUICE GATE: SHUT [G] · gates opened ${S.gatesOpened[0]}–${S.gatesOpened[1]}`,
    x + 18, y, 12.5, gateOpen ? '#0b6b82' : '#5a3a1a', 'left', '900'); y += 17;
  sans(ctx, 'BALLAST [B]:', x + 18, y, 12, INK, 'left', '900');
  BALLAST_CLASSES.forEach((b, i) => {
    const cx0 = x + 108 + i * 78;
    rr(ctx, cx0, y - 10, 70, 20, 6);
    ctx.fillStyle = S.ballast === b.id ? (b.id === 'heavy' ? '#3a2c14' : b.id === 'light' ? '#18a0d2' : '#c8402a') : '#e6dcc0';
    ctx.fill(); ctx.strokeStyle = '#8a7a52'; ctx.lineWidth = 1.4; ctx.stroke();
    sans(ctx, `${b.badge} ${b.name}`, cx0 + 35, y + 0.5, 11.5,
      S.ballast === b.id ? '#ffffff' : INK, 'center', '900');
  });
  y += 18;
  // Called-shot contract + caliper/ghost readouts (v2 ledger layer).
  if (S.contract) {
    sans(ctx, `CONTRACT: ${S.contract.name} — call ${S.contract.shot}, +${S.contract.bonus} pts`,
      x + 18, y, 13, '#8f2a1a', 'left', '900'); y += 16;
  }
  if (S.puzzle) {
    sans(ctx, `PUZZLE ${S.puzzle.id}: ${S.puzzle.name} — one throw`, x + 18, y, 12.5, '#173a73', 'left', '900'); y += 16;
  }
  const cal = caliper(S.stones);
  sans(ctx, cal.length ? `CALIPER shot ${cal[0].cm} cm${cal[1] ? ` · next ${cal[1].cm} cm` : ''}`
    : 'CALIPER: house empty', x + 18, y, 12.5, INK, 'left', '800'); y += 8;
  drawHouseZoom(ctx, S, x + 18, y, 150, 58);
  sans(ctx, `${LOCKS.length} locks · ${SKIPS.length} skips`, x + 182, y + 7, 12.5, INK, 'left', '800');
  sans(ctx, `${CHALLENGES.length} named shots`, x + 182, y + 18, 12.5, INK, 'left', '800');
  sans(ctx, `${CONTRACTS.length} contracts · ${PUZZLES.length} puzzles`, x + 182, y + 29, 12.5, INK, 'left', '800');
  sans(ctx, `${ICE_STATES.length} ice · ${SHOT_TYPES.length} shot types`, x + 182, y + 40, 12.5, INK, 'left', '800');
  sans(ctx, `${SETUP_COUNT.toLocaleString('en-US')} setups`, x + 182, y + 52, 14, '#8f2a1a', 'left', '900');
  y += 66;
  sans(ctx, S.message || '', x + 18, y, 13.5, '#8f2a1a', 'left', '800');
}

// House zoom inset: rings + stones at readable scale, caliper in miniature.
function drawHouseZoom(ctx, S, x, y, w, h) {
  rr(ctx, x, y, w, h, 8); ctx.fillStyle = '#eef5f8'; ctx.fill();
  ctx.strokeStyle = '#8a7a52'; ctx.lineWidth = 1.6; ctx.stroke();
  const cx = x + w / 2, cy = y + h / 2 + 4;
  const scaleX = (w / 2 - 8) / SHEET.houseR, scaleY = (h / 2 - 12) / SHEET.houseR;
  const ringColors = ['#2456a6', '#ffffff', '#c8402a', '#ffffff'];
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, SHEET.rings[i] * scaleX, SHEET.rings[i] * scaleY, 0, 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i]; ctx.fill();
    ctx.strokeStyle = 'rgba(23,36,46,0.5)'; ctx.lineWidth = 1; ctx.stroke();
  }
  for (const s of S.stones) {
    if (!s.live || distToButton(s) > SHEET.houseR + 0.35) continue;
    const px = cx + (s.y - SHEET.teeY) * scaleX, py = cy + s.x * scaleY;
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#9aa6ad'; ctx.fill(); ctx.strokeStyle = '#2c383f'; ctx.stroke();
    ctx.beginPath(); ctx.arc(px, py, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = TEAM[s.team].color; ctx.fill();
  }
  sans(ctx, 'HOUSE ZOOM', x + w / 2, y + 9, 10.5, '#173a73', 'center', '900');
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
  lines.forEach((line, i) => sans(ctx, line, 54, 694 + i * 23, 16, '#f4ecd9', 'left', i === lines.length - 1 ? '800' : '600'));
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
    'Every stone carves a GROOVE: shallow fades, written captures,',
    'DEEP tramline grips. Crossings become JUNCTION SWITCHES; hit',
    'weight CUTS their groove; shallow writing REFREEZES shut.',
    'Open the SLUICE GATE (G) and deep tramlines run as a CHANNEL',
    'that carries your stone; pick BALLAST (B): light curls and',
    'captures, heavy carves a trench and shrugs capture off.',
    `${LOCKS.length} canal locks · ${SKIPS.length} named skips · ${CHALLENGES.length} named shots · ${ICE_STATES.length} ice states`,
    `${SHOT_TYPES.length} shot types · ${SETUP_COUNT.toLocaleString('en-US')} setups · ${CONTRACTS.length} contracts · ${PUZZLES.length} puzzles · 2P`,
  ];
  lines.forEach((l, i) => sans(ctx, l, 450, 232 + i * 27, 17, INK, 'center', i > 4 ? '800' : '600'));
  sans(ctx, `Lock: ${S.lock.name}   ·   Ice: ${S.ice.name}   ·   Skip: ${S.skip.name} (${S.skip.rating})`, 450, 446, 16, '#173a73', 'center', '900');
  sans(ctx, 'Keys: 1-0 shot type · Q/E turn · G sluice gate · B ballast · SPACE throw & sweep', 450, 476, 14.5, '#5a4a2a', 'center', '700');
  sans(ctx, 'R reshape brush · V ghost · P puzzles · X hotseat · M menu · T tournament · H shots', 450, 502, 14.5, '#5a4a2a', 'center', '700');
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
  panel(ctx, 60, 118, 780, 500, `${CHALLENGES.length} Named Shots — the lock-house wall`);
  CHALLENGES.slice(S.challengePage * 16, S.challengePage * 16 + 16).forEach((ch, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 105 + col * 385, y = 212 + row * 46;
    const done = S.challengesDone.includes(ch.id);
    rr(ctx, x, y - 18, 365, 40, 8); ctx.fillStyle = done ? '#dcead2' : '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#b8a678'; ctx.lineWidth = 1.6; ctx.stroke();
    sans(ctx, `${ch.id}. ${ch.name}`, x + 12, y - 4, 14.5, INK, 'left', '900');
    sans(ctx, `${ch.goal} · par ${ch.par}${done ? ' · DONE' : ''}`, x + 12, y + 13, 12, '#5a4a2a', 'left', '600');
  });
  sans(ctx, `Page ${S.challengePage + 1} / 8 · click a shot to play it · ${S.challengesDone.length}/${CHALLENGES.length} chalked off`, 450, 592, 15, '#5a4a2a', 'center', '800');
}

function drawPuzzles(ctx, S) {
  ctx.fillStyle = 'rgba(10,18,24,0.60)'; ctx.fillRect(0, 95, 900, 540);
  panel(ctx, 60, 118, 780, 500, `${PUZZLES.length} Puzzle Problems — one throw`);
  PUZZLES.slice((S.puzzlePage || 0) * 16, (S.puzzlePage || 0) * 16 + 16).forEach((pz, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 105 + col * 385, y = 212 + row * 46;
    rr(ctx, x, y - 18, 365, 40, 8); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.strokeStyle = '#b8a678'; ctx.lineWidth = 1.6; ctx.stroke();
    sans(ctx, `${pz.id}. ${pz.name} (${pz.shot})`, x + 12, y - 4, 14.5, INK, 'left', '900');
    sans(ctx, pz.goal, x + 12, y + 13, 12, '#5a4a2a', 'left', '600');
  });
  sans(ctx, `Page ${(S.puzzlePage || 0) + 1} / 3 · click a problem to set the position · one throw to solve it`, 450, 592, 15, '#5a4a2a', 'center', '800');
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
