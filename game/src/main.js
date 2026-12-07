// VOLTA ARENA — bootstrap and game loop. One clear job: own the canvas,
// the clock and the frame; the match lives in world.js, the drawing in
// render.js, the keys in input.js, the sound in audio.js.

import { createWorld, PHASE, startMatch, update } from './world.js';
import { render } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 1);
const shot = params.get('shot');

const world = createWorld(seed);
const input = createInput(canvas);
const audio = createAudio();
let lastKickSound = 0;
let lastGoal = 0;
if (shot) {
  // A staged screenshot: set the scene, render one frame, hold it.
  startMatch(world);
  stageShot(world, shot);
  render(ctx, world, 1.2);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const time = now / 1000;

    if (input.anyKeyPressed) {
      audio.unlock();
      input.anyKeyPressed = false;
      if (world.phase === PHASE.TITLE) {
        startMatch(world);
        audio.whistle(false);
      }
    }
    if (!input.paused) {
      const beforeGoals = world.score.home + world.score.away;
      const beforeOwner = world.ball.owner;
      update(world, input, dt);
      const afterGoals = world.score.home + world.score.away;
      if (afterGoals > beforeGoals && afterGoals !== lastGoal) {
        lastGoal = afterGoals;
        audio.cheer();
        audio.whistle(true);
      } else if (beforeOwner !== world.ball.owner && world.ball.owner) {
        if (time - lastKickSound > 0.08) {
          lastKickSound = time;
          audio.pass();
        }
      }
    }
    render(ctx, world, time);
    requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'KeyR' && world.phase === PHASE.FULLTIME) {
      startMatch(world);
      audio.whistle(false);
    } else if (event.code === 'KeyM') {
      audio.toggleMute();
    }
  });

  requestAnimationFrame(frame);
}
