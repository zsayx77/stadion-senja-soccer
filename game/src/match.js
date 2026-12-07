// The match itself: phases (title, play, goal celebration, full time),
// the clock, goals, kick-offs, pass/shot actions and the debug hook the
// screenshot run polls. One job: the rules and the flow of a match.
import {
  GOAL_CELEBRATION_SECONDS, MATCH_MINUTES_DEFAULT, PASS_SPEED, PITCH,
  PITCH_CX, PITCH_CY, SHOT_SPEED, TEAMS,
} from './config.js';
import { createBall, kickBall, placeBallAtKickoff, stepBall } from './ball.js';
import {
  createPlayers, nearestTo, pickActivePlayer, resetPositions, teamOf,
  tryGoalkeeperSave, tryPickup, trySteals, updateAI, updateDemoPlayer,
  updateHuman,
} from './players.js';
import { mulberry32 } from './random.js';

export function createMatch(params = {}) {
  const minutes = Number(params.minutes) > 0 ? Number(params.minutes) : MATCH_MINUTES_DEFAULT;
  const state = {
    phase: params.demo ? 'play' : 'title',
    minutes,
    clock: minutes * 60,
    scoreH: 0,
    scoreA: 0,
    players: createPlayers(),
    ball: createBall(),
    active: null,
    demo: Boolean(params.demo),
    kickoffTeam: 'home',
    celebration: 0,
    goalScorer: null,
    shake: 0,
    crowdExcite: 0,
    confetti: [],
    paused: false,
    time: 0,
    goals: 0,
  };
  resetKickoff(state, 'home');
  return state;
}

function resetKickoff(state, teamKey) {
  resetPositions(state.players);
  placeBallAtKickoff(state.ball);
  const kicker = teamOf(state.players, teamKey).find((p) => p.role === 'FW');
  state.ball.owner = kicker;
  state.ball.lastTouch = kicker;
  state.kickoffTeam = teamKey;
  state.active = pickActivePlayer(state.players, state.ball, 'home');
}

function spawnConfetti(state, scorerTeam) {
  const rng = mulberry32((Date.now() % 100000) + state.goals * 7919);
  const goalX = scorerTeam === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const colors = ['#ff7a1a', '#ffd23f', '#ffffff', '#1e88e5', '#7dff5e'];
  for (let i = 0; i < 130; i++) {
    state.confetti.push({
      x: goalX + (rng() - 0.5) * 120,
      y: PITCH_CY + (rng() - 0.5) * 220,
      vx: (rng() - 0.5) * 3.4,
      vy: -2 - rng() * 4.5,
      color: colors[Math.floor(rng() * colors.length)],
      life: 1,
    });
  }
}

function onGoal(state, teamKey, sounds) {
  if (teamKey === 'home') state.scoreH += 1;
  else state.scoreA += 1;
  state.goals += 1;
  state.goalScorer = teamKey;
  state.phase = 'goal';
  state.celebration = GOAL_CELEBRATION_SECONDS;
  state.crowdExcite = 1;
  state.shake = 7;
  state.ball.owner = null;
  spawnConfetti(state, teamKey);
  sounds.cheer();
  sounds.whistleBlast();
}

// Pick the pass target: the mate best aligned with where the passer aims.
function choosePassTarget(state, passer, aimX, aimY) {
  const mates = teamOf(state.players, passer.team).filter((p) => p !== passer);
  let best = null;
  let bestScore = -Infinity;
  const adx = aimX - passer.x;
  const ady = aimY - passer.y;
  const alen = Math.hypot(adx, ady) || 1;
  for (const mate of mates) {
    const dx = mate.x - passer.x;
    const dy = mate.y - passer.y;
    const dist = Math.hypot(dx, dy) || 1;
    const align = (dx * adx + dy * ady) / (dist * alen);
    const score = align * 2 - dist * 0.002 + (mate.role === 'FW' ? 0.25 : 0);
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  return best;
}

function doPass(state, sounds) {
  const passer = state.ball.owner;
  if (!passer) return;
  const input = state.input;
  let aimX = passer.x + TEAMS[passer.team].attack * 200;
  let aimY = passer.y;
  if (input.mouse.clicked) { aimX = input.mouse.clickX; aimY = input.mouse.clickY; }
  else {
    const move = input.moveVector();
    if (move.x !== 0 || move.y !== 0) { aimX = passer.x + move.x * 200; aimY = passer.y + move.y * 200; }
  }
  const target = choosePassTarget(state, passer, aimX, aimY);
  if (!target) return;
  passer.kickCd = 0.3;
  const leadX = target.x + target.vx * 10;
  const leadY = target.y + target.vy * 10;
  kickBall(state.ball, leadX, leadY, PASS_SPEED, 1.6);
  state.ball.lastTouch = passer;
  sounds.pass();
  if (passer.team === 'home') state.active = target;
}

function doShoot(state, sounds) {
  const shooter = state.ball.owner;
  if (!shooter) return;
  const goalX = shooter.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const input = state.input;
  const move = input.moveVector();
  let aimY = PITCH_CY;
  if (move.y < 0) aimY = PITCH_CY - 52;
  else if (move.y > 0) aimY = PITCH_CY + 52;
  else aimY = PITCH_CY + (Math.random() - 0.5) * 60;
  shooter.kickCd = 0.35;
  kickBall(state.ball, goalX, aimY, SHOT_SPEED, 3.5 + Math.random() * 3);
  state.ball.lastTouch = shooter;
  state.shake = 6;
  sounds.kick();
}

export function stepMatch(state, input, sounds, dt) {
  state.input = input;
  state.time += dt;
  if (input.wasPressed('m')) sounds.muted = !sounds.muted;
  if (input.wasPressed('d')) state.demo = !state.demo;
  if (input.wasPressed('p') && (state.phase === 'play' || state.phase === 'goal')) {
    state.paused = !state.paused;
  }
  if (input.wasPressed('enter')) {
    sounds.unlock();
    if (state.phase === 'title') {
      state.phase = 'play';
      sounds.whistleBlast();
    } else if (state.phase === 'end') {
      const fresh = createMatch({ minutes: state.minutes, demo: state.demo });
      Object.assign(state, fresh);
      state.phase = 'play';
      sounds.whistleBlast();
    }
  }
  if (input.mouse.clicked) sounds.unlock();

  if (state.paused) return;
  if (state.phase !== 'play' && state.phase !== 'goal') {
    updateHook(state);
    return;
  }

  if (state.phase === 'play') {
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'end';
      sounds.whistleLong();
      updateHook(state);
      return;
    }
  }

  const ball = state.ball;
  const active = state.active;

  if (state.phase === 'play') {
    // Control the home side: a human, or the autopilot in demo mode.
    if (state.demo) {
      const demoAction = updateDemoPlayer(active, ball, state.players, dt);
      if (demoAction.action === 'shoot' && ball.owner === active) doShoot(state, sounds);
      else if (demoAction.action === 'pass' && ball.owner === active) doPass(state, sounds);
    } else {
      updateHuman(active, input.moveVector(), input.down('shift'), ball);
      if (ball.owner === active) {
        if (input.wasPressed(' ', 'x') || input.mouse.clicked) doPass(state, sounds);
        if (input.wasPressed('c')) doShoot(state, sounds);
      } else if (input.wasPressed(' ', 'x')) {
        // A loose-ball lunge: the active player dashes at the ball.
        active.vx += (ball.x - active.x) * 0.02;
        active.vy += (ball.y - active.y) * 0.02;
      }
    }
    // Away shooters take their chance near the home goal.
    const awayCarrier = ball.owner && ball.owner.team === 'away' ? ball.owner : null;
    if (awayCarrier && Math.abs(awayCarrier.x - PITCH.x) < 300 && Math.random() < 0.006) {
      doShoot(state, sounds);
    }

    updateAI(state.players, ball, active);
    trySteals(state.players, ball, dt);
    tryPickup(state.players, ball);
    if (ball.owner && ball.owner.role === 'GK') {
      // A goalkeeper never dribbles: distribute to the nearest outfielder.
      const keeper = ball.owner;
      const mate = nearestTo(state.players, keeper.x, keeper.y,
        (p) => p.team === keeper.team && p.role !== 'GK');
      if (mate) {
        keeper.kickCd = 0.3;
        kickBall(ball, mate.x, mate.y, PASS_SPEED, 1.6);
        ball.lastTouch = keeper;
        sounds.pass();
      }
    }

    const goal = stepBall(ball);
    if (goal) {
      onGoal(state, goal === 'goal-home' ? 'home' : 'away', sounds);
    } else {
      tryGoalkeeperSave(state.players, ball);
    }

    // Re-pick the controlled player when the ball changes hands.
    const holder = ball.owner;
    if (holder && holder.team === 'home' && holder !== state.active && holder.role !== 'GK') {
      state.active = holder;
    } else if (!holder) {
      const near = pickActivePlayer(state.players, ball, 'home');
      if (near && near !== state.active) state.active = near;
    }
  } else {
    // Celebration: let the ball settle in the net, confetti falls.
    ball.vx *= 0.9;
    ball.vy *= 0.9;
    stepBall(ball);
    for (const c of state.confetti) {
      c.vy += 0.12;
      c.x += c.vx;
      c.y += c.vy;
      c.life -= dt * 0.45;
    }
    state.confetti = state.confetti.filter((c) => c.life > 0 && c.y < PITCH.y + PITCH.h + 60);
    state.celebration -= dt;
    state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.25);
    if (state.celebration <= 0) {
      resetKickoff(state, state.goalScorer === 'home' ? 'away' : 'home');
      state.phase = 'play';
      state.goalScorer = null;
      sounds.whistleBlast();
    }
  }

  state.shake = Math.max(0, state.shake - dt * 14);
  if (state.phase === 'play') state.crowdExcite = Math.max(0, state.crowdExcite - dt * 0.05);
  updateHook(state);
}

export function clockText(state) {
  const total = Math.max(0, Math.ceil(state.clock));
  const mm = String(Math.floor(total / 60)).padStart(2, '0');
  const ss = String(total % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

function updateHook(state) {
  window.__senja = {
    phase: state.phase,
    clock: state.clock,
    scoreH: state.scoreH,
    scoreA: state.scoreA,
    goals: state.goals,
    goalScorer: state.goalScorer,
    demo: state.demo,
    paused: state.paused,
    ball: { x: Math.round(state.ball.x), y: Math.round(state.ball.y), z: Math.round(state.ball.z) },
    active: state.active ? { num: state.active.num, stamina: Math.round(state.active.stamina) } : null,
  };
}
