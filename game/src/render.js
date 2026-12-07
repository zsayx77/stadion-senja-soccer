// Everything the eye sees: the stadium and its crowd, the marked pitch,
// goals with nets, the players and the ball, the scoreboard, and the
// title, goal and full-time screens. One job: draw the state, nothing else.
import {
  BALL_RADIUS, CONTROLS_TEXT, CROWD_DOT_COUNT, GOAL_DEPTH, GOAL_HALF,
  PITCH, PITCH_CX, PITCH_CY, TEAMS, VIEW_H, VIEW_W,
} from './config.js';
import { clockText } from './match.js';
import { mulberry32 } from './random.js';

let crowdDots = null;
function crowd() {
  if (crowdDots) return crowdDots;
  const rng = mulberry32(20261207);
  const palette = ['#f5d0a9', '#e8b98a', '#c98d5f', '#ff7a1a', '#1e88e5', '#ffd23f', '#e8e8e8', '#7dff5e', '#ff5e7a'];
  crowdDots = [];
  for (let i = 0; i < CROWD_DOT_COUNT; i++) {
    const strip = Math.floor(rng() * 4);
    let x = 0;
    let y = 0;
    if (strip === 0) { x = 8 + rng() * (VIEW_W - 16); y = 8 + rng() * 58; }
    else if (strip === 1) { x = 8 + rng() * (VIEW_W - 16); y = VIEW_H - 66 + rng() * 58; }
    else if (strip === 2) { x = 8 + rng() * 58; y = 80 + rng() * (VIEW_H - 160); }
    else { x = VIEW_W - 66 + rng() * 58; y = 80 + rng() * (VIEW_H - 160); }
    crowdDots.push({ x, y, color: palette[Math.floor(rng() * palette.length)], phase: rng() * Math.PI * 2, size: 2.4 + rng() * 1.8 });
  }
  return crowdDots;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStadium(ctx, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#12233d');
  grad.addColorStop(0.5, '#0d1a2e');
  grad.addColorStop(1, '#12233d');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Floodlight glow at the corners.
  for (const [lx, ly] of [[40, 20], [VIEW_W - 40, 20], [40, VIEW_H - 20], [VIEW_W - 40, VIEW_H - 20]]) {
    const glow = ctx.createRadialGradient(lx, ly, 4, lx, ly, 120);
    glow.addColorStop(0, 'rgba(255, 244, 200, 0.20)');
    glow.addColorStop(1, 'rgba(255, 244, 200, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 120, ly - 120, 240, 240);
  }
  // The crowd: dots that jump when a goal goes in.
  const excite = state.crowdExcite;
  for (const dot of crowd()) {
    const jump = excite > 0 ? Math.abs(Math.sin(state.time * 7 + dot.phase)) * 7 * excite : 0;
    ctx.fillStyle = dot.color;
    ctx.beginPath();
    ctx.arc(dot.x, dot.y - jump, dot.size, 0, Math.PI * 2);
    ctx.fill();
  }
  // Stand rails separating the crowd from the pitch.
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PITCH.x - 8, PITCH.y - 8, PITCH.w + 16, PITCH.h + 16);
}

function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 14;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2fae4e' : '#2a9c46';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);
  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(PITCH_CX, PITCH.y);
  ctx.lineTo(PITCH_CX, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PITCH_CX, PITCH_CY, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty boxes, goal areas, penalty spots, corner arcs.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(x0, x0 + dir * 150), PITCH_CY - 150, 150, 300);
    ctx.strokeRect(Math.min(x0, x0 + dir * 68), PITCH_CY - 92, 68, 184);
    ctx.beginPath();
    ctx.arc(x0 + dir * 108, PITCH_CY, 4, 0, Math.PI * 2);
    ctx.fill();
    const cy = side === 0 ? PITCH.y : PITCH.y + PITCH.h;
    ctx.beginPath();
    ctx.arc(x0, cy, 14, side === 0 ? 0 : Math.PI, side === 0 ? Math.PI / 2 : (Math.PI * 3) / 2);
    ctx.stroke();
    const cy2 = side === 0 ? PITCH.y + PITCH.h : PITCH.y;
    ctx.beginPath();
    ctx.arc(x0, cy2, 14, side === 0 ? -Math.PI / 2 : Math.PI / 2, side === 0 ? 0 : Math.PI);
    ctx.stroke();
  }
}

function drawGoals(ctx) {
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? -1 : 1;
    // Net: a shallow box behind the line with a mesh.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(Math.min(x0, x0 + dir * GOAL_DEPTH), PITCH_CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    ctx.strokeRect(Math.min(x0, x0 + dir * GOAL_DEPTH), PITCH_CY - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + dir * ((GOAL_DEPTH / 4) * i), PITCH_CY - GOAL_HALF);
      ctx.lineTo(x0 + dir * ((GOAL_DEPTH / 4) * i), PITCH_CY + GOAL_HALF);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x0, PITCH_CY - GOAL_HALF + ((GOAL_HALF * 2) / 6) * i);
      ctx.lineTo(x0 + dir * GOAL_DEPTH, PITCH_CY - GOAL_HALF + ((GOAL_HALF * 2) / 6) * i);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x0, PITCH_CY - GOAL_HALF);
    ctx.lineTo(x0, PITCH_CY + GOAL_HALF);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  }
}

function drawPlayers(ctx, state) {
  for (const p of state.players) {
    const team = TEAMS[p.team];
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 13, 12, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    // Controlled player: white ring and a marker.
    if (p === state.active && state.phase === 'play') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30);
      ctx.lineTo(p.x - 6, p.y - 21);
      ctx.lineTo(p.x + 6, p.y - 21);
      ctx.closePath();
      ctx.fill();
    }
    // Jersey.
    ctx.fillStyle = team.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = team.dark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Facing tick.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.faceX * 17, p.y + p.faceY * 17);
    ctx.stroke();
  }
}

function drawBall(ctx, state) {
  const ball = state.ball;
  // Trail while it flies.
  for (let i = 0; i < ball.trail.length; i++) {
    const t = ball.trail[i];
    const alpha = (i / ball.trail.length) * 0.25;
    ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y - t.z, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Shadow stays on the grass and shrinks as the ball rises.
  const shadowScale = Math.max(0.35, 1 - ball.z / 240);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 4, 10 * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  // The ball itself, lifted by its height.
  const r = BALL_RADIUS + ball.z * 0.045;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - ball.z, 2.6, 0, Math.PI * 2);
  ctx.fill();
  for (const [dx, dy] of [[-5, -4], [5, -4], [0, 6]]) {
    ctx.beginPath();
    ctx.arc(ball.x + dx * 0.8, ball.y - ball.z + dy * 0.8, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Who has it.
  if (ball.owner) {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - ball.z, r + 4, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawConfetti(ctx, state) {
  for (const c of state.confetti) {
    ctx.globalAlpha = Math.max(0, c.life);
    ctx.fillStyle = c.color;
    ctx.fillRect(c.x - 2, c.y - 2, 5, 5);
  }
  ctx.globalAlpha = 1;
}

function drawScoreboard(ctx, state) {
  const w = 430;
  const h = 46;
  const x = (VIEW_W - w) / 2;
  const y = 10;
  ctx.fillStyle = 'rgba(8, 16, 30, 0.88)';
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textBaseline = 'middle';
  // Home chip.
  ctx.fillStyle = TEAMS.home.color;
  roundRect(ctx, x + 10, y + 8, 92, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SENJA', x + 56, y + 24);
  // Away chip.
  ctx.fillStyle = TEAMS.away.color;
  roundRect(ctx, x + w - 102, y + 8, 92, 30, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillText('OMBAK', x + w - 56, y + 24);
  // Score.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText(`${state.scoreH}  :  ${state.scoreA}`, x + w / 2 - 34, y + 24);
  // Clock.
  ctx.font = 'bold 17px monospace';
  ctx.fillStyle = state.clock < 15 && state.phase === 'play' ? '#ff5e5e' : '#ffd23f';
  ctx.fillText(clockText(state), x + w / 2 + 62, y + 24);
}

function drawHud(ctx, state) {
  drawScoreboard(ctx, state);
  // Stamina of the controlled player.
  const active = state.active;
  if (active && state.phase === 'play') {
    const bx = 24;
    const by = VIEW_H - 34;
    ctx.fillStyle = 'rgba(8,16,30,0.8)';
    roundRect(ctx, bx - 8, by - 8, 210, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`STAMINA #${active.num}`, bx, by + 7);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, bx + 92, by, 100, 10, 5);
    ctx.fill();
    const ratio = active.stamina / 100;
    ctx.fillStyle = ratio > 0.35 ? '#7dff5e' : '#ff5e5e';
    if (ratio > 0.02) {
      roundRect(ctx, bx + 92, by, 100 * ratio, 10, 5);
      ctx.fill();
    }
  }
  // Controls, bottom right.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '11px sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText(CONTROLS_TEXT, VIEW_W - 24, VIEW_H - 20);
  if (state.demo) {
    ctx.fillStyle = 'rgba(255,210,63,0.9)';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('DEMO — AI main sendiri (D untuk ambil alih)', 24, 26);
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(8,16,30,0.75)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('JEDA', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = '16px sans-serif';
    ctx.fillText('Tekan P untuk lanjut', VIEW_W / 2, VIEW_H / 2 + 28);
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(6, 12, 24, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('STADION SENJA', VIEW_W / 2, 218);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('Senja Strikers  vs  Ombak Biru', VIEW_W / 2, 268);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('Sepak bola 5 lawan 5 di bawah lampu senja — umpan, sprint, tembak, dan jaga gawangmu.', VIEW_W / 2, 306);
  ctx.font = '15px sans-serif';
  ctx.fillText('WASD / Panah gerak  ·  SPACE / X umpan  ·  C tembak  ·  SHIFT sprint (pakai stamina)', VIEW_W / 2, 344);
  ctx.fillText('Klik mouse untuk umpan ke arah kursor  ·  D demo otomatis  ·  M suara', VIEW_W / 2, 370);
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#7dff5e';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('TEKAN ENTER UNTUK KICK-OFF', VIEW_W / 2, 428);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.font = '13px sans-serif';
  ctx.fillText('Pertandingan 2 menit · gol terbanyak menang', VIEW_W / 2, 468);
}

function drawGoalBanner(ctx, state) {
  const team = TEAMS[state.goalScorer];
  const progress = 1 - state.celebration / 3.2;
  const pop = progress < 0.18 ? 0.6 + (progress / 0.18) * 0.4 : 1;
  ctx.save();
  ctx.translate(VIEW_W / 2, 250);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 84px sans-serif';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText('GOOOL!', 0, 0);
  ctx.fillStyle = team.color;
  ctx.fillText('GOOOL!', 0, 0);
  ctx.font = 'bold 26px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeText(`${team.full} mencetak gol!`, 0, 62);
  ctx.fillText(`${team.full} mencetak gol!`, 0, 62);
  ctx.restore();
}

function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(6, 12, 24, 0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const pw = 560;
  const ph = 300;
  const px = (VIEW_W - pw) / 2;
  const py = (VIEW_H - ph) / 2 - 10;
  ctx.fillStyle = 'rgba(10, 20, 38, 0.95)';
  roundRect(ctx, px, py, pw, ph, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText('FULL TIME', VIEW_W / 2, py + 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 58px sans-serif';
  ctx.fillText(`${state.scoreH}  :  ${state.scoreA}`, VIEW_W / 2, py + 128);
  ctx.font = 'bold 20px sans-serif';
  const winner = state.scoreH > state.scoreA
    ? 'Senja Strikers menang!'
    : state.scoreA > state.scoreH ? 'Ombak Biru menang!' : 'Seri — sama kuat!';
  ctx.fillStyle = state.scoreH === state.scoreA ? '#ffffff' : TEAMS[state.scoreH > state.scoreA ? 'home' : 'away'].color;
  ctx.fillText(winner, VIEW_W / 2, py + 182);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.font = '16px sans-serif';
  ctx.fillText(`${TEAMS.home.full} ${state.scoreH} — ${state.scoreA} ${TEAMS.away.full}`, VIEW_W / 2, py + 216);
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = '#7dff5e';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('TEKAN ENTER UNTUK MAIN LAGI', VIEW_W / 2, py + 258);
  }
}

export function render(ctx, state) {
  ctx.save();
  if (state.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  drawStadium(ctx, state);
  drawPitch(ctx);
  drawGoals(ctx);
  drawPlayers(ctx, state);
  drawBall(ctx, state);
  drawConfetti(ctx, state);
  ctx.restore();
  drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'goal') drawGoalBanner(ctx, state);
  if (state.phase === 'end') drawFullTime(ctx, state);
}
