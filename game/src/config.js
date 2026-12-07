// VOLTA ARENA — tuning constants. One place for every number that shapes
// how the game feels: pitch size, team colours, speeds, stamina and timing.

export const VIEW = { w: 1280, h: 720 };

// The court, in canvas pixels. Walls all round (street futsal): the ball
// bounces off them except through the two goal mouths.
export const PITCH = {
  x: 90, y: 96, w: 1100, h: 528,
  line: '#e8f2e4',
  stripeA: '#1f8a44',
  stripeB: '#1b7a3c',
  wall: '#233257',
};

export const GOAL = { width: 26, mouth: 150, depth: 34 };

export const MATCH = {
  lengthSeconds: 180, // 3:00 a match, then full time
  kickoffPause: 1.1, // seconds frozen on the kickoff whistle
  goalPause: 2.6, // seconds the GOAL banner stays up
  maxGoalsForMercy: 99,
};

export const TEAMS = {
  home: {
    name: 'VOLTA REDS',
    short: 'VOL',
    shirt: '#e53238',
    trim: '#ffffff',
    shorts: '#20242e',
    skin: ['#f2c79b', '#c98d5f', '#8a5a33', '#f0d0a8', '#6e4423'],
  },
  away: {
    name: 'HARBOUR BLUES',
    short: 'HAR',
    shirt: '#2456d6',
    trim: '#ffd23e',
    shorts: '#eef2f7',
    skin: ['#f2c79b', '#c98d5f', '#8a5a33', '#f0d0a8', '#6e4423'],
  },
};

// Formation slots (fractions of the pitch, from each team's own goal).
// 5v5: 1 keeper + 2 defenders + 2 attackers.
export const FORMATION = [
  { x: 0.05, y: 0.5, role: 'keeper' },
  { x: 0.3, y: 0.24, role: 'defender' },
  { x: 0.3, y: 0.76, role: 'defender' },
  { x: 0.58, y: 0.3, role: 'attacker' },
  { x: 0.58, y: 0.7, role: 'attacker' },
];

export const PLAYER = {
  radius: 15,
  walkSpeed: 235,
  sprintSpeed: 335,
  accel: 1900,
  friction: 0.86,
  kickPower: 520,
  passPower: 430,
  shootPower: 860,
  trapRadius: 26,
  staminaMax: 100,
  sprintDrain: 34, // per second while sprinting
  staminaRegen: 22, // per second while not sprinting
  tiredBelow: 25, // under this, sprint does nothing
};

export const BALL = {
  radius: 9,
  friction: 0.985, // per frame at 60 fps
  stopBelow: 12,
  bounce: 0.62, // wall bounce keeps this much speed
  shotRise: 26, // px of visual height at full shot power
};

export const AI = {
  pressDistance: 150, // chase the ball inside this range
  shootDistance: 300, // shoot when closer than this to goal
  passDistance: 320, // look for a pass inside this range
  reactEvery: 0.12, // seconds between AI decisions
  keeperLine: 46, // how far off the line the keeper stands
  mistake: 0.12, // chance an AI pass picks a worse target
};

export const CROWD = {
  rows: 2,
  perRow: 46,
  excitement: 1, // base bounce; goals spike it
};

export const COLORS = {
  hud: '#0d1526',
  hudText: '#ffffff',
  accent: '#ffd23e',
  grassLine: 'rgba(255,255,255,0.85)',
};
