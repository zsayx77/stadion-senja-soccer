// The ten players: formations, running with stamina, and the AI —
// teammates holding shape and supporting, opponents pressing the carrier,
// and goalkeepers tracking the ball and diving at shots.
// One job: decide where every player runs and who can take the ball.
import {
  ACCEL, CROSSBAR_Z, FORMATION, FRICTION, PITCH, PITCH_CX, PITCH_CY, GOAL_HALF,
  SPRINT_SPEED, STAMINA_DRAIN, STAMINA_FLOOR, STAMINA_MAX, STAMINA_REGEN,
  TEAMS, WALK_SPEED,
} from './config.js';

export function createPlayers() {
  const list = [];
  for (const teamKey of ['home', 'away']) {
    for (const spot of FORMATION) {
      const fx = teamKey === 'home' ? spot.fx : 1 - spot.fx;
      list.push({
        team: teamKey, role: spot.role, num: spot.num,
        x: PITCH.x + fx * PITCH.w, y: PITCH.y + spot.fy * PITCH.h,
        hx: PITCH.x + fx * PITCH.w, hy: PITCH.y + spot.fy * PITCH.h,
        vx: 0, vy: 0,
        stamina: STAMINA_MAX, sprintLocked: false,
        faceX: TEAMS[teamKey].attack, faceY: 0,
        stealCd: 0, kickCd: 0, pressTime: 0,
      });
    }
  }
  return list;
}

export function resetPositions(players) {
  for (const p of players) {
    p.x = p.hx; p.y = p.hy; p.vx = 0; p.vy = 0;
    p.stamina = STAMINA_MAX; p.sprintLocked = false;
    p.stealCd = 0; p.kickCd = 0; p.pressTime = 0;
    p.faceX = TEAMS[p.team].attack; p.faceY = 0;
  }
}

export function teamOf(players, teamKey) {
  return players.filter((p) => p.team === teamKey);
}

export function nearestTo(players, x, y, wanted) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (wanted && !wanted(p)) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// The outfield player of `teamKey` closest to the ball: the one the human
// controls, re-picked whenever possession changes.
export function pickActivePlayer(players, ball, teamKey) {
  return nearestTo(
    players, ball.x, ball.y,
    (p) => p.team === teamKey && p.role !== 'GK',
  );
}

function clampToPitch(p, margin) {
  p.x = Math.max(PITCH.x + margin, Math.min(PITCH.x + PITCH.w - margin, p.x));
  p.y = Math.max(PITCH.y + margin, Math.min(PITCH.y + PITCH.h - margin, p.y));
}

// Accelerate toward a point at up to `topSpeed`, then integrate.
function seek(p, tx, ty, topSpeed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const len = Math.hypot(dx, dy);
  if (len > 4) {
    p.vx += (dx / len) * ACCEL;
    p.vy += (dy / len) * ACCEL;
  }
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > topSpeed) {
    p.vx = (p.vx / speed) * topSpeed;
    p.vy = (p.vy / speed) * topSpeed;
  }
  p.vx *= FRICTION;
  p.vy *= FRICTION;
  p.x += p.vx;
  p.y += p.vy;
  if (speed > 0.4) {
    p.faceX = p.vx / speed;
    p.faceY = p.vy / speed;
  }
  clampToPitch(p, 14);
}

function spendStamina(p, sprinting) {
  if (sprinting && !p.sprintLocked) {
    p.stamina -= STAMINA_DRAIN;
    if (p.stamina <= 0) { p.stamina = 0; p.sprintLocked = true; }
  } else {
    p.stamina += STAMINA_REGEN;
    if (p.stamina > STAMINA_MAX) p.stamina = STAMINA_MAX;
    if (p.sprintLocked && p.stamina > 35) p.sprintLocked = false;
  }
}

// The human's player: WASD/arrows to run, Shift to sprint on stamina.
export function updateHuman(p, move, sprintKey, ball) {
  const wantSprint = sprintKey && p.stamina > STAMINA_FLOOR && !p.sprintLocked;
  const top = wantSprint ? SPRINT_SPEED : WALK_SPEED;
  spendStamina(p, wantSprint && (move.x !== 0 || move.y !== 0));
  if (move.x !== 0 || move.y !== 0) {
    p.vx += move.x * ACCEL;
    p.vy += move.y * ACCEL;
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > top) { p.vx = (p.vx / speed) * top; p.vy = (p.vy / speed) * top; }
  }
  p.vx *= FRICTION;
  p.vy *= FRICTION;
  p.x += p.vx;
  p.y += p.vy;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > 0.4) { p.faceX = p.vx / speed; p.faceY = p.vy / speed; }
  clampToPitch(p, 14);
  if (p.stealCd > 0) p.stealCd -= 1 / 60;
  if (p.kickCd > 0) p.kickCd -= 1 / 60;
}

// Demo autopilot: plays the home side when nobody is at the keyboard,
// so the game can show a real goal on its own.
export function updateDemoPlayer(p, ball, players, dt) {
  const goalX = PITCH.x + PITCH.w;
  const distGoal = Math.hypot(goalX - p.x, PITCH_CY - p.y);
  if (ball.owner === p) {
    if (distGoal < 330) return { action: 'shoot' };
    const nearFoe = nearestTo(players, p.x, p.y, (q) => q.team === 'away' && q.role !== 'GK');
    if (nearFoe && Math.hypot(nearFoe.x - p.x, nearFoe.y - p.y) < 42) return { action: 'pass' };
    seek(p, goalX - 60, PITCH_CY + Math.sin(p.y * 0.01) * 40, SPRINT_SPEED);
    spendStamina(p, true);
    return { action: null };
  }
  seek(p, ball.x, ball.y, ball.owner ? SPRINT_SPEED : WALK_SPEED);
  spendStamina(p, Math.hypot(ball.x - p.x, ball.y - p.y) > 200);
  return { action: null };
}

// Everyone the human does not control: shape, support, press, keep.
export function updateAI(players, ball, activeHome) {
  const carrier = ball.owner;
  for (const p of players) {
    if (p === activeHome) continue;
    if (p.stealCd > 0) p.stealCd -= 1 / 60;
    if (p.kickCd > 0) p.kickCd -= 1 / 60;
    if (p.role === 'GK') { updateGoalkeeper(p, ball); continue; }

    const mates = teamOf(players, p.team);
    const hasBall = carrier && carrier.team === p.team;
    const loose = !carrier;
    if (hasBall) {
      // Support: hold a shifted shape, nearest mate makes a forward run.
      const nearestMate = nearestTo(mates, ball.x, ball.y, (q) => q !== carrier && q.role !== 'GK');
      if (p === nearestMate) {
        const attackX = p.team === 'home' ? PITCH.x + PITCH.w * 0.86 : PITCH.x + PITCH.w * 0.14;
        seek(p, attackX, p.hy, WALK_SPEED * 1.15);
      } else {
        seek(p, p.hx + (ball.x - p.hx) * 0.35, p.hy + (ball.y - p.hy) * 0.35, WALK_SPEED);
      }
    } else if (loose) {
      const chaser = nearestTo(mates, ball.x, ball.y, (q) => q.role !== 'GK');
      if (p === chaser) seek(p, ball.x, ball.y, SPRINT_SPEED * 0.9);
      else seek(p, p.hx + (ball.x - p.hx) * 0.3, p.hy + (ball.y - p.hy) * 0.3, WALK_SPEED);
    } else {
      // Pressing: the two nearest outfielders hunt the carrier.
      const foes = teamOf(players, p.team).filter((q) => q.role !== 'GK')
        .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y));
      if (foes[0] === p || foes[1] === p) {
        seek(p, ball.x, ball.y, SPRINT_SPEED * 0.92);
      } else {
        seek(p, p.hx + (ball.x - p.hx) * 0.3, p.hy + (ball.y - p.hy) * 0.3, WALK_SPEED);
      }
    }
    spendStamina(p, false);
  }
}

function updateGoalkeeper(p, ball) {
  const ownLineX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const dir = p.team === 'home' ? 1 : -1;
  let gx = ownLineX + dir * 26;
  let gy = Math.max(PITCH_CY - GOAL_HALF - 46, Math.min(PITCH_CY + GOAL_HALF + 46, ball.y));
  const ballComing = ball.owner === null && Math.hypot(ball.vx, ball.vy) > 6
    && Math.sign(ball.vx) === -dir && Math.abs(ball.x - ownLineX) < 260;
  if (ballComing || Math.abs(ball.x - ownLineX) < 170) {
    gx = ownLineX + dir * 58;
    gy = ball.y;
  }
  seek(p, gx, gy, ballComing ? 5.2 : 3.4);
  spendStamina(p, false);
}

// A defender glued to the carrier for a beat wins the ball.
export function trySteals(players, ball, dt) {
  const carrier = ball.owner;
  if (!carrier || ball.z > 26) return null;
  for (const p of players) {
    if (p.team === carrier.team || p.role === 'GK' || p.stealCd > 0) continue;
    if (Math.hypot(p.x - carrier.x, p.y - carrier.y) < 24) {
      p.pressTime += dt;
      if (p.pressTime > 0.35) {
        p.pressTime = 0;
        p.stealCd = 1.0;
        carrier.stealCd = 0.6;
        ball.owner = p;
        ball.lastTouch = p;
        return p;
      }
    } else {
      p.pressTime = 0;
    }
  }
  return null;
}

// A loose, low ball at a player's feet is theirs.
export function tryPickup(players, ball) {
  if (ball.owner || ball.z > 26) return null;
  const taker = nearestTo(players, ball.x, ball.y, (p) => p.kickCd <= 0);
  if (taker && Math.hypot(taker.x - ball.x, taker.y - ball.y) < 26) {
    ball.owner = taker;
    ball.lastTouch = taker;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    return taker;
  }
  return null;
}

// A goalkeeper in the shot's path parries it away.
export function tryGoalkeeperSave(players, ball) {
  if (ball.owner || ball.z > CROSSBAR_Z) return false;
  for (const p of players) {
    if (p.role !== 'GK') continue;
    const ownLineX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
    if (Math.abs(ball.x - ownLineX) > 60) continue;
    if (Math.hypot(p.x - ball.x, p.y - ball.y) < 34) {
      ball.vx = -ball.vx * 0.55;
      ball.vy = (Math.random() - 0.5) * 9;
      ball.vz = 2.5;
      return true;
    }
  }
  return false;
}

export { PITCH_CX };
