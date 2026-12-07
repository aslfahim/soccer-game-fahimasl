// VOLTA ARENA — the match itself: state, physics, AI, goals and the clock.
// One clear job: everything that happens on the court, nothing about how
// it is drawn (render.js) or how input arrives (input.js).

import { AI, BALL, FORMATION, GOAL, MATCH, PITCH, PLAYER, TEAMS } from './config.js';
import { mulberry32, pick, range } from './random.js';

export const PHASE = {
  TITLE: 'title', // press any key to kick off
  PLAY: 'play',
  GOAL: 'goal', // banner up, crowd roaring
  FULLTIME: 'fulltime',
};

export function createWorld(seed = 1) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    phase: PHASE.TITLE,
    phaseTime: 0,
    clock: MATCH.lengthSeconds,
    overSeconds: 0, // seconds played past the clock while an attack lives
    score: { home: 0, away: 0 },
    players: [],
    ball: freshBall(),
    possession: 'home',
    controlled: null, // the home player the human drives
    lastScorer: null,
    goalFlash: 0, // 0..1 crowd excitement spike after a goal
    confetti: [],
    message: '',
    messageTime: 0,
    shots: { home: 0, away: 0 },
    passes: { home: 0, away: 0 },
    aiTimer: 0,
    kickoffTeam: 'home',
  };
  placeTeams(world);
  world.controlled = nearestToBall(world, 'home');
  return world;
}

function freshBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0, vy: 0,
    z: 0, // visual height: shots rise, passes stay low
    owner: null, // player currently dribbling it, or null when loose
    lastTouch: null,
  };
}

function makePlayer(team, slot, index) {
  return {
    team,
    number: index + 1,
    role: slot.role,
    home: { x: slot.x, y: slot.y }, // formation slot, fractions of the pitch
    x: 0, y: 0,
    vx: 0, vy: 0,
    dirX: team === 'home' ? 1 : -1, dirY: 0,
    stamina: PLAYER.staminaMax,
    sprinting: false,
    kickCooldown: 0,
    tackleCooldown: 0,
    pressTime: 0, // seconds spent hounding the ball carrier
    hasBall: false,
    skin: TEAMS[team].skin[index % TEAMS[team].skin.length],
  };
}

export function placeTeams(world) {
  world.players = [];
  for (const team of ['home', 'away']) {
    FORMATION.forEach((slot, i) => {
      const p = makePlayer(team, slot, i);
      const pos = formationPosition(world, p);
      p.x = pos.x;
      p.y = pos.y;
      world.players.push(p);
    });
  }
  world.ball = freshBall();
  for (const p of world.players) p.hasBall = false;
  world.ball.owner = null;
}

// Where a player stands when the team holds its shape: formation slot,
// mirrored for the away team, nudged toward the ball when defending.
export function formationPosition(world, player) {
  const attack = player.team === 'home' ? 1 : -1;
  const fx = player.home.x;
  const fy = player.home.y;
  let x = PITCH.x + (attack > 0 ? fx : 1 - fx) * PITCH.w;
  let y = PITCH.y + fy * PITCH.h;
  if (player.role === 'keeper') {
    const line = player.team === 'home' ? PITCH.x + AI.keeperLine : PITCH.x + PITCH.w - AI.keeperLine;
    x = line;
    // The keeper shadows the ball CARRIER's line: close enough to dive at
    // a shot, never so far off the line that a chip beats them. A ball in
    // flight is not tracked — a keeper reacts to the shooter, not the shot.
    const threatY = world.ball.owner ? world.ball.owner.y : world.ball.y;
    const factor = world.ball.owner ? 0.55 : 0.25;
    y = PITCH.y + PITCH.h / 2 + (threatY - (PITCH.y + PITCH.h / 2)) * factor;
  }
  return { x, y };
}

export function nearestToBall(world, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== team || p.role === 'keeper') continue;
    const d = dist(p.x, p.y, world.ball.x, world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// Kick off: whistle, teams to their shape, ball dead centre, the team that
// conceded (or home first) with the ball at the centre spot.
export function kickoff(world, team) {
  world.kickoffTeam = team;
  placeTeams(world);
  const taker = world.players.find((p) => p.team === team && p.role === 'attacker');
  // The kickoff taker stands on the centre spot, facing the goal they
  // attack — the ball starts where the screenshot shows it.
  taker.x = PITCH.x + PITCH.w / 2;
  taker.y = PITCH.y + PITCH.h / 2;
  taker.dirX = team === 'home' ? 1 : -1;
  taker.dirY = 0;
  taker.vx = 0;
  taker.vy = 0;
  world.ball.x = taker.x + taker.dirX * (PLAYER.radius + BALL.radius - 2);
  world.ball.y = taker.y + taker.dirY * (PLAYER.radius + BALL.radius - 2);
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.z = 0;
  world.ball.owner = taker;
  taker.hasBall = true;
  world.ball.lastTouch = taker;
  world.possession = team;
  // The human drives the kickoff taker, not just whoever stands nearest.
  world.controlled = team === 'home' ? taker : world.controlled;
  world.phase = PHASE.PLAY;
  world.phaseTime = 0;
}

export function startMatch(world) {
  world.score = { home: 0, away: 0 };
  world.shots = { home: 0, away: 0 };
  world.passes = { home: 0, away: 0 };
  world.clock = MATCH.lengthSeconds;
  world.goalFlash = 0;
  world.confetti = [];
  world.message = '';
  kickoff(world, 'home');
}

function burstConfetti(world, x, y, colors) {
  for (let i = 0; i < 90; i++) {
    const a = world.rng() * Math.PI * 2;
    const speed = 60 + world.rng() * 260;
    world.confetti.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed - 120,
      life: 1.2 + world.rng() * 0.9,
      size: 4 + world.rng() * 5,
      color: pick(world.rng, colors),
      spin: range(world.rng, -6, 6),
      rot: world.rng() * Math.PI,
    });
  }
}

function onGoal(world, team) {
  world.score[team] += 1;
  world.lastScorer = team;
  world.goalFlash = 1;
  world.phase = PHASE.GOAL;
  world.phaseTime = 0;
  const gx = team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const gy = PITCH.y + PITCH.h / 2;
  burstConfetti(world, gx, gy, [TEAMS[team].shirt, '#ffd23e', '#ffffff', '#37d67a']);
  world.message = team === 'home' ? 'GOAL! VOLTA REDS SCORE!' : 'GOAL! HARBOUR BLUES SCORE!';
  world.messageTime = MATCH.goalPause;
}

// ---- passing, shooting and the ball ----

// A pass travels: pick the teammate in the best lane (ahead, open, in
// space), lead them slightly, and roll the ball to their feet.
export function passBall(world, passer) {
  const mates = world.players.filter((p) => p.team === passer.team && p !== passer);
  if (mates.length === 0) return false;
  let best = null;
  let bestScore = -Infinity;
  const attack = passer.team === 'home' ? 1 : -1;
  for (const m of mates) {
    const dx = m.x - passer.x;
    const dy = m.y - passer.y;
    const d = Math.hypot(dx, dy);
    if (d < 30) continue;
    let score = (dx * attack) * 0.9 - d * 0.55;
    const nearestFoe = Math.min(
      ...world.players.filter((p) => p.team !== passer.team).map((p) => dist(p.x, p.y, m.x, m.y)),
    );
    score += nearestFoe * 0.35; // reward space around the receiver
    if (world.rng() < AI.mistake) score -= 120;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  if (!best) return false;
  const lead = 0.35;
  const tx = best.x + best.vx * lead;
  const ty = best.y + best.vy * lead;
  const d = dist(passer.x, passer.y, tx, ty);
  const speed = Math.min(PLAYER.passPower, 260 + d * 1.1);
  world.ball.owner = null;
  passer.hasBall = false;
  world.ball.vx = ((tx - passer.x) / d) * speed;
  world.ball.vy = ((ty - passer.y) / d) * speed;
  world.ball.z = 0;
  world.ball.lastTouch = passer;
  world.passes[passer.team] += 1;
  return true;
}

// A shot rises: the ball leaves the foot fast and climbs, then drops into
// the net (or wide, when the angle is poor). Aiming at the far post beats
// aiming straight at the keeper — but no shot is perfect: a little spread
// means some fly wide of the mouth entirely.
export function shootBall(world, shooter, targetX, targetY) {
  const d = dist(shooter.x, shooter.y, targetX, targetY);
  const speed = PLAYER.shootPower;
  const spread = (world.rng() - 0.5) * 0.14;
  const baseAngle = Math.atan2(targetY - shooter.y, targetX - shooter.x);
  const angle = baseAngle + spread;
  world.ball.owner = null;
  shooter.hasBall = false;
  world.ball.vx = Math.cos(angle) * speed;
  world.ball.vy = Math.sin(angle) * speed;
  world.ball.z = BALL.shotRise;
  world.ball.lastTouch = shooter;
  world.shots[shooter.team] += 1;
  shooter.kickCooldown = 0.35;
}

function goalMouthY() {
  return { top: PITCH.y + PITCH.h / 2 - GOAL.mouth / 2, bottom: PITCH.y + PITCH.h / 2 + GOAL.mouth / 2 };
}

function moveBall(world, dt) {
  const b = world.ball;
  if (b.owner) {
    // Dribbling: the ball rides just ahead of its owner's feet.
    b.x = b.owner.x + b.owner.dirX * (PLAYER.radius + BALL.radius - 2);
    b.y = b.owner.y + b.owner.dirY * (PLAYER.radius + BALL.radius - 2);
    b.vx = 0;
    b.vy = 0;
    b.z = Math.max(0, b.z - 60 * dt);
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  const f = Math.pow(BALL.friction, dt * 60);
  b.vx *= f;
  b.vy *= f;
  if (Math.hypot(b.vx, b.vy) < BALL.stopBelow) {
    b.vx = 0;
    b.vy = 0;
  }
  b.z = Math.max(0, b.z - 46 * dt);
  const { top, bottom } = goalMouthY();
  const inMouth = b.y > top && b.y < bottom;

  // Goal! The ball crossed the line inside the mouth. Only while the ball
  // is in play: during the celebration the ball rests in the net and must
  // not score again every frame.
  if (world.phase === PHASE.PLAY && b.x < PITCH.x - GOAL.depth && inMouth) {
    onGoal(world, 'away');
    return;
  }
  if (world.phase === PHASE.PLAY && b.x > PITCH.x + PITCH.w + GOAL.depth && inMouth) {
    onGoal(world, 'home');
    return;
  }
  // Walls: the street court keeps the ball in play everywhere else.
  if (b.x < PITCH.x + BALL.radius) {
    if (inMouth && b.x > PITCH.x - GOAL.depth) {
      // Inside the goal mouth: let it travel to the back of the net.
    } else {
      b.x = PITCH.x + BALL.radius;
      b.vx = Math.abs(b.vx) * BALL.bounce;
    }
  }
  if (b.x > PITCH.x + PITCH.w - BALL.radius) {
    if (inMouth && b.x < PITCH.x + PITCH.w + GOAL.depth) {
      // Inside the goal mouth: let it travel to the back of the net.
    } else {
      b.x = PITCH.x + PITCH.w - BALL.radius;
      b.vx = -Math.abs(b.vx) * BALL.bounce;
    }
  }
  if (b.y < PITCH.y + BALL.radius) {
    b.y = PITCH.y + BALL.radius;
    b.vy = Math.abs(b.vy) * BALL.bounce;
  }
  if (b.y > PITCH.y + PITCH.h - BALL.radius) {
    b.y = PITCH.y + PITCH.h - BALL.radius;
    b.vy = -Math.abs(b.vy) * BALL.bounce;
  }
}

// A loose ball is trapped by the first player close enough. A keeper
// smothers even a hard shot — but a hot one is parried loose instead of
// held, so rebounds stay alive.
function trapBall(world) {
  const b = world.ball;
  if (b.owner) return;
  const speed = Math.hypot(b.vx, b.vy);
  for (const p of world.players) {
    // A keeper dives: their reach is wider than an outfielder's trap,
    // but a well-placed shot at the post still beats them.
    const reach = p.role === 'keeper' ? 34 : PLAYER.trapRadius;
    if (dist(p.x, p.y, b.x, b.y) >= reach) continue;
    if (speed > 560 && p.role !== 'keeper') return; // too hot for an outfielder to trap
    if (speed > 950) continue; // unsaveable: it flies on
    if (p.role === 'keeper' && speed > 500) {
      // Parry: the keeper gets a glove to it and it spills loose.
      const away = p.team === 'home' ? 1 : -1;
      b.vx = away * (260 + world.rng() * 140);
      b.vy = (world.rng() - 0.5) * 420;
      b.z = 10;
      world.message = p.team === 'home' ? 'SAVE! The keeper parries it!' : 'SAVE! The keeper parries it!';
      world.messageTime = 1.4;
      return;
    }
    b.owner = p;
    p.hasBall = true;
    b.vx = 0;
    b.vy = 0;
    b.z = 0;
    b.lastTouch = p;
    world.possession = p.team;
    if (p.team === 'home') world.controlled = p;
    return;
  }
}

// Pressing wins the ball: a defender hounding the carrier pokes it loose
// after a beat, so holding the ball forever is not an option.
function tackleBall(world, dt) {
  const b = world.ball;
  if (!b.owner) return;
  const carrier = b.owner;
  for (const p of world.players) {
    if (p.kickCooldown > 0) continue;
    if (p.tackleCooldown > 0) p.tackleCooldown -= dt;
    if (p.team === carrier.team || p.role === 'keeper') continue;
    if (dist(p.x, p.y, carrier.x, carrier.y) < 27) {
      p.pressTime += dt;
      if (p.pressTime > 0.35 && p.tackleCooldown <= 0) {
        const angle = Math.atan2(carrier.y - p.y, carrier.x - p.x) + (world.rng() - 0.5) * 1.4;
        b.owner = null;
        carrier.hasBall = false;
        b.vx = Math.cos(angle) * 380;
        b.vy = Math.sin(angle) * 380;
        b.z = 0;
        p.pressTime = 0;
        p.tackleCooldown = 1.2;
        p.kickCooldown = 0.3;
        world.possession = p.team;
        return;
      }
    } else {
      p.pressTime = 0;
    }
  }
}

function movePlayer(world, p, tx, ty, dt, sprint) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  const wantSprint = sprint && p.stamina > PLAYER.tiredBelow;
  const speed = wantSprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  p.sprinting = wantSprint && d > 6;
  if (p.sprinting) p.stamina = Math.max(0, p.stamina - PLAYER.sprintDrain * dt);
  else p.stamina = Math.min(PLAYER.staminaMax, p.stamina + PLAYER.staminaRegen * dt);
  if (d > 4) {
    const vx = (dx / d) * speed;
    const vy = (dy / d) * speed;
    p.vx += (vx - p.vx) * Math.min(1, (PLAYER.accel / speed) * dt);
    p.vy += (vy - p.vy) * Math.min(1, (PLAYER.accel / speed) * dt);
    p.dirX = dx / d;
    p.dirY = dy / d;
  } else {
    p.vx *= 0.8;
    p.vy *= 0.8;
  }
  p.x = clamp(p.x + p.vx * dt, PITCH.x + PLAYER.radius, PITCH.x + PITCH.w - PLAYER.radius);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + PLAYER.radius, PITCH.y + PITCH.h - PLAYER.radius);
  if (p.kickCooldown > 0) p.kickCooldown -= dt;
}

// ---- the AI: pressing, shaping a move, shooting when it smells a goal ----

function aiDecide(world, p, dt) {
  const b = world.ball;
  const attack = p.team === 'home' ? 1 : -1;
  const goalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const dBall = dist(p.x, p.y, b.x, b.y);

  if (p.role === 'keeper') {
    if (p.hasBall) {
      // A keeper never holds the ball: roll it out to a teammate before
      // the press arrives, like a real distribution.
      if (world.rng() < 0.3) passBall(world, p);
      return;
    }
    const home = formationPosition(world, p);
    movePlayer(world, p, home.x, home.y, dt, false);
    return;
  }

  if (p.hasBall) {
    // With the ball: drive at goal, shoot in range, else pass to a runner
    // when a lane opens — holding it invites the tackle.
    const dGoal = dist(p.x, p.y, goalX, goalY);
    const inFront = Math.abs(p.y - goalY) < 210;
    if (dGoal < AI.shootDistance && inFront && p.kickCooldown <= 0) {
      // Aim at the far post: the keeper covers the middle, the corners
      // are where goals live.
      const farPost = goalY + (p.y < goalY ? GOAL.mouth * 0.45 : -GOAL.mouth * 0.45);
      shootBall(world, p, goalX, farPost);
      return;
    }
    const matesAhead = world.players.filter(
      (m) => m.team === p.team && m !== p && (m.x - p.x) * attack > 40,
    );
    // Close to goal, dribble and shoot rather than pass it away; further
    // out, pick a pass when a lane opens, but not every heartbeat.
    if (dGoal > 320 && matesAhead.length > 0 && world.rng() < 0.1) {
      passBall(world, p);
      return;
    }
    movePlayer(world, p, goalX, goalY + (p.y - goalY) * 0.4, dt, p.stamina > 40);
    return;
  }

  // Without the ball: the closest outfielder presses, the rest hold shape
  // and drift goal-side of the ball, ready for a pass.
  const isPresser =
    world.players
      .filter((q) => q.team === p.team && q.role !== 'keeper')
      .every((q) => q === p || dist(q.x, q.y, b.x, b.y) >= dBall);
  if (isPresser && dBall < AI.pressDistance + 260) {
    movePlayer(world, p, b.x, b.y, dt, dBall > 90);
    return;
  }
  const home = formationPosition(world, p);
  const shift = (b.x - (PITCH.x + PITCH.w / 2)) * 0.14 * attack;
  movePlayer(world, p, home.x + shift, home.y + (b.y - (PITCH.y + PITCH.h / 2)) * 0.12, dt, false);
}

function updateAi(world, dt) {
  world.aiTimer -= dt;
  if (world.aiTimer > 0) return;
  world.aiTimer = AI.reactEvery;
  for (const p of world.players) {
    if (p.team === 'home' && p === world.controlled) continue; // the human
    if (p.team === 'home' && p.hasBall && p !== world.controlled) {
      // A teammate with the ball plays a quick one-two for the human.
      if (world.rng() < 0.4) passBall(world, p);
    }
    aiDecide(world, p, AI.reactEvery);
  }
}

// ---- the frame ----

export function update(world, input, dt) {
  world.phaseTime += dt;
  // The ball rides at its owner's feet: snap it there before anyone acts,
  // so a pass or a shot launches from the carrier, never from where the
  // ball happened to be left (the centre spot at kickoff).
  if (world.ball.owner) {
    const o = world.ball.owner;
    world.ball.x = o.x + o.dirX * (PLAYER.radius + BALL.radius - 2);
    world.ball.y = o.y + o.dirY * (PLAYER.radius + BALL.radius - 2);
  }
  if (world.messageTime > 0) world.messageTime -= dt;
  world.goalFlash = Math.max(0, world.goalFlash - dt * 0.35);
  for (const c of world.confetti) {
    c.life -= dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 320 * dt;
    c.rot += c.spin * dt;
  }
  world.confetti = world.confetti.filter((c) => c.life > 0);

  if (world.phase === PHASE.TITLE || world.phase === PHASE.FULLTIME) return;
  if (world.phase === PHASE.GOAL) {
    // The ball rests in the net while the crowd roars; the kickoff comes
    // when the banner's time is up.
    if (world.phaseTime >= MATCH.goalPause) {
      if (world.clock <= 0) {
        world.phase = PHASE.FULLTIME;
        world.phaseTime = 0;
      } else {
        kickoff(world, world.lastScorer === 'home' ? 'away' : 'home');
      }
    }
    return;
  }

  // The clock runs only while the ball is in play.
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    world.overSeconds = (world.overSeconds || 0) + dt;
    // Let a live attack finish: the whistle waits for the ball to die,
    // but never more than 5 seconds past time — a dribble cannot stall
    // the final whistle forever.
    if (world.overSeconds > 5) {
      world.phase = PHASE.FULLTIME;
      world.phaseTime = 0;
      return;
    }
    if (!world.ball.owner && Math.hypot(world.ball.vx, world.ball.vy) < 30) {
      world.phase = PHASE.FULLTIME;
      world.phaseTime = 0;
      return;
    }
  }

  // The human drives the controlled player; control switches to whoever
  // traps the ball for the home team.
  const human = world.controlled;
  if (human && !human.hasBall && world.ball.owner && world.ball.owner.team === 'home') {
    world.controlled = world.ball.owner;
  }
  if (human) {
    const mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
    const len = Math.hypot(mx, my) || 1;
    const tx = human.x + (mx / len) * 60;
    const ty = human.y + (my / len) * 60;
    movePlayer(world, human, tx, ty, dt, input.sprint);
    if (human.hasBall) {
      if (input.passPressed) {
        passBall(world, human);
        input.passPressed = false;
      } else if (input.shootPressed) {
        const goalX = PITCH.x + PITCH.w;
        const goalY = PITCH.y + PITCH.h / 2;
        const aimX = input.mouseActive ? input.mouseX : goalX;
        const aimY = input.mouseActive
          ? input.mouseY
          : goalY + (human.y < goalY ? GOAL.mouth * 0.45 : -GOAL.mouth * 0.45);
        shootBall(world, human, aimX, aimY);
        input.shootPressed = false;
      }
    } else {
      input.passPressed = false;
      input.shootPressed = false;
    }
  }

  updateAi(world, dt);
  moveBall(world, dt);
  trapBall(world);
  tackleBall(world, dt);

  if (world.clock <= 0 && !world.ball.owner && Math.hypot(world.ball.vx, world.ball.vy) < 30) {
    world.phase = PHASE.FULLTIME;
    world.phaseTime = 0;
  }
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
