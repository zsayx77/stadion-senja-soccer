// Stadion Senja — every shared number lives here: pitch layout, teams,
// formations and the tuning the rest of the game reads. One job only.
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PITCH = { x: 84, y: 78, w: 1112, h: 564 };
export const PITCH_CX = PITCH.x + PITCH.w / 2;
export const PITCH_CY = PITCH.y + PITCH.h / 2;
export const GOAL_HALF = 78; // goal-mouth half height, in pixels
export const CROSSBAR_Z = 64; // a ball higher than this clears the bar
export const GOAL_DEPTH = 34; // net depth drawn outside the pitch

export const TEAMS = {
  home: { key: 'home', name: 'SENJA', full: 'Senja Strikers', color: '#ff7a1a', dark: '#b34d00', light: '#ffb347', attack: 1 },
  away: { key: 'away', name: 'OMBAK', full: 'Ombak Biru', color: '#1e88e5', dark: '#0d47a1', light: '#8ec9ff', attack: -1 },
};

// Formation spots as pitch fractions (across, down) for a team attacking
// right; the away team mirrors them left-right.
export const FORMATION = [
  { role: 'GK', num: 1, fx: 0.045, fy: 0.5 },
  { role: 'DF', num: 2, fx: 0.24, fy: 0.26 },
  { role: 'DF', num: 3, fx: 0.24, fy: 0.74 },
  { role: 'MF', num: 4, fx: 0.47, fy: 0.5 },
  { role: 'FW', num: 5, fx: 0.68, fy: 0.5 },
];

export const WALK_SPEED = 3.1;
export const SPRINT_SPEED = 4.8;
export const ACCEL = 0.55;
export const FRICTION = 0.82;
export const STAMINA_MAX = 100;
export const STAMINA_DRAIN = 0.85; // per frame while sprinting
export const STAMINA_REGEN = 0.45; // per frame while not sprinting
export const STAMINA_FLOOR = 18; // below this, no sprint until past 35

export const BALL_RADIUS = 9;
export const BALL_FRICTION = 0.985;
export const BALL_Z_GRAVITY = 0.42;
export const PASS_SPEED = 9.5;
export const SHOT_SPEED = 15.5;
export const DRIBBLE_OFFSET = 16;

export const MATCH_MINUTES_DEFAULT = 2;
export const GOAL_CELEBRATION_SECONDS = 3.2;
export const CROWD_DOT_COUNT = 520;

export const CONTROLS_TEXT =
  'WASD / Panah gerak  ·  SPACE / X umpan  ·  C tembak  ·  SHIFT sprint  ·  Klik mouse umpan ke kursor  ·  P jeda  ·  M suara';
