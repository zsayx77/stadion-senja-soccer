// The ball: position on the pitch plus a height (z) for lofted shots,
// with friction, gravity, a shadow-friendly trail and goal-line bounces.
// One job: move the ball and say what happened at the lines.
import {
  BALL_RADIUS, BALL_FRICTION, BALL_Z_GRAVITY, CROSSBAR_Z,
  DRIBBLE_OFFSET, GOAL_HALF, PITCH, PITCH_CY, GOAL_DEPTH,
} from './config.js';

export function createBall() {
  return {
    x: PITCH.x + PITCH.w / 2, y: PITCH_CY, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null, lastTouch: null, trail: [],
  };
}

export function placeBallAtKickoff(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH_CY;
  ball.z = 0;
  ball.vx = 0; ball.vy = 0; ball.vz = 0;
  ball.trail.length = 0;
}

// Send the ball toward (tx, ty) at `speed`, lifting it `loft` high.
export function kickBall(ball, tx, ty, speed, loft) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const len = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / len) * speed;
  ball.vy = (dy / len) * speed;
  ball.vz = loft;
  ball.owner = null;
}

// One physics step. Returns 'goal-home' when SENJA scores (ball in the
// right-hand goal), 'goal-away' for the left-hand goal, otherwise null.
export function stepBall(ball) {
  const owner = ball.owner;
  if (owner) {
    // Dribbling: the ball rides just ahead of its owner.
    ball.x = owner.x + owner.faceX * DRIBBLE_OFFSET;
    ball.y = owner.y + owner.faceY * DRIBBLE_OFFSET;
    if (ball.z > 0) {
      ball.vz -= BALL_Z_GRAVITY;
      ball.z += ball.vz;
      if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
    }
    ball.vx = 0; ball.vy = 0;
    pushTrail(ball);
    return null;
  }

  ball.vx *= BALL_FRICTION;
  ball.vy *= BALL_FRICTION;
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vz -= BALL_Z_GRAVITY;
  ball.z += ball.vz;
  if (ball.z < 0) {
    ball.z = 0;
    ball.vz = -ball.vz * 0.45;
    if (Math.abs(ball.vz) < 1.2) ball.vz = 0;
  }
  pushTrail(ball);

  const r = BALL_RADIUS;
  if (ball.y < PITCH.y + r) { ball.y = PITCH.y + r; ball.vy = Math.abs(ball.vy) * 0.55; }
  if (ball.y > PITCH.y + PITCH.h - r) { ball.y = PITCH.y + PITCH.h - r; ball.vy = -Math.abs(ball.vy) * 0.55; }

  const inMouth = Math.abs(ball.y - PITCH_CY) < GOAL_HALF;
  if (ball.x < PITCH.x - r) {
    if (inMouth && ball.z < CROSSBAR_Z) return 'goal-away';
    ball.x = PITCH.x + r; ball.vx = Math.abs(ball.vx) * 0.55; ball.vz = 0;
  }
  if (ball.x > PITCH.x + PITCH.w + r) {
    if (inMouth && ball.z < CROSSBAR_Z) return 'goal-home';
    ball.x = PITCH.x + PITCH.w - r; ball.vx = -Math.abs(ball.vx) * 0.55; ball.vz = 0;
  }
  // Keep a celebrating ball inside the net instead of past the stands.
  if (ball.x < PITCH.x - GOAL_DEPTH) { ball.x = PITCH.x - GOAL_DEPTH; ball.vx = Math.abs(ball.vx) * 0.4; }
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH) { ball.x = PITCH.x + PITCH.w + GOAL_DEPTH; ball.vx = -Math.abs(ball.vx) * 0.4; }
  return null;
}

function pushTrail(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  ball.trail.push({ x: ball.x, y: ball.y, z: ball.z });
  if (ball.trail.length > (speed > 7 ? 10 : 4)) ball.trail.shift();
}
