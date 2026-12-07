// VOLTA ARENA — staged screenshots. The maker takes the game's own
// screenshots in a browser with ?shot=start|play|goal (and ?seed=N): each
// scene sets the world to a fixed, readable moment and renders one frame,
// so the screenshots are real renders of this code, never edited.
//
//   ?shot=start — kickoff shape: both teams set, ball on the centre spot.
//   ?shot=play  — mid-move: a pass travelling between two Reds, Blues
//                 pressing, the scoreboard and clock in view.
//   ?shot=goal  — the goal moment: ball in the net, GOAL banner, crowd
//                 leaping, confetti in the air.

import { PHASE } from './world.js';
import { PITCH } from './config.js';

function find(world, team, role) {
  return world.players.find((p) => p.team === team && p.role === role);
}

export function stageShot(world, name) {
  if (name === 'start') {
    world.phase = PHASE.PLAY;
    world.phaseTime = 0;
    world.clock = 178;
    world.score = { home: 0, away: 0 };
    return;
  }
  if (name === 'play') {
    world.phase = PHASE.PLAY;
    world.phaseTime = 0;
    world.clock = 132;
    world.score = { home: 1, away: 0 };
    world.shots = { home: 4, away: 2 };
    world.passes = { home: 11, away: 7 };
    // A pass travelling: the ball is loose between two Reds, a Blue
    // pressing hard, the receiver already shaping to shoot.
    const passer = find(world, 'home', 'attacker');
    const receiver = world.players.find((p) => p.team === 'home' && p !== passer && p.role === 'attacker');
    const presser = find(world, 'away', 'defender');
    passer.x = PITCH.x + PITCH.w * 0.42;
    passer.y = PITCH.y + PITCH.h * 0.62;
    passer.dirX = 1;
    passer.dirY = -0.4;
    receiver.x = PITCH.x + PITCH.w * 0.74;
    receiver.y = PITCH.y + PITCH.h * 0.3;
    receiver.dirX = 1;
    receiver.dirY = 0;
    presser.x = PITCH.x + PITCH.w * 0.5;
    presser.y = PITCH.y + PITCH.h * 0.55;
    presser.dirX = -1;
    presser.dirY = 0.2;
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w * 0.56;
    world.ball.y = PITCH.y + PITCH.h * 0.46;
    world.ball.vx = 420;
    world.ball.vy = -190;
    world.ball.z = 0;
    world.ball.lastTouch = passer;
    world.controlled = receiver;
    return;
  }
  if (name === 'goal') {
    world.phase = PHASE.GOAL;
    world.phaseTime = 0.9;
    world.clock = 96;
    world.score = { home: 2, away: 1 };
    world.shots = { home: 7, away: 5 };
    world.passes = { home: 18, away: 14 };
    world.goalFlash = 1;
    world.message = 'GOAL! VOLTA REDS SCORE!';
    world.messageTime = 2.6;
    // Ball in the back of the Blues' net, scorer wheeling away, keeper
    // beaten on the ground, crowd on its feet.
    const scorer = find(world, 'home', 'attacker');
    const keeper = find(world, 'away', 'keeper');
    scorer.x = PITCH.x + PITCH.w * 0.8;
    scorer.y = PITCH.y + PITCH.h * 0.62;
    scorer.dirX = -1;
    scorer.dirY = 0;
    keeper.x = PITCH.x + PITCH.w - 60;
    keeper.y = PITCH.y + PITCH.h / 2 + 40;
    world.ball.owner = null;
    world.ball.x = PITCH.x + PITCH.w + 14;
    world.ball.y = PITCH.y + PITCH.h / 2 - 20;
    world.ball.vx = 0;
    world.ball.vy = 0;
    world.ball.z = 0;
    world.controlled = scorer;
    // Confetti already in the air above the goal.
    for (let i = 0; i < 40; i++) {
      world.confetti.push({
        x: PITCH.x + PITCH.w - 120 + world.rng() * 220,
        y: PITCH.y + 40 + world.rng() * 220,
        vx: (world.rng() - 0.5) * 120,
        vy: 40 + world.rng() * 120,
        life: 1.5,
        size: 5 + world.rng() * 5,
        color: ['#e53238', '#ffd23e', '#ffffff', '#37d67a'][i % 4],
        spin: 4,
        rot: world.rng() * Math.PI,
      });
    }
  }
}
