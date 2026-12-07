// VOLTA ARENA — everything the eye sees: the court, the crowd, the
// players, the ball, the scoreboard and the banners. One clear job: draw
// the world, never change it.

import { BALL, COLORS, GOAL, PITCH, PLAYER, TEAMS } from './config.js';
import { PHASE, formatClock } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCourt(ctx, world) {
  const { x, y, w, h } = PITCH;
  // Mowing stripes, so the pitch reads at a glance.
  const stripes = 10;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? PITCH.stripeA : PITCH.stripeB;
    ctx.fillRect(x + (w / stripes) * i, y, w / stripes + 1, h);
  }
  // Walls of the street court.
  ctx.strokeStyle = PITCH.wall;
  ctx.lineWidth = 10;
  ctx.strokeRect(x - 5, y - 5, w + 10, h + 10);
  ctx.strokeStyle = COLORS.grassLine;
  ctx.lineWidth = 3;
  // Boundary, halfway line, centre circle and spot.
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y);
  ctx.lineTo(x + w / 2, y + h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 72, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.grassLine;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, 4, 0, Math.PI * 2);
  ctx.fill();
  // Penalty areas and arcs, both ends.
  for (const side of [0, 1]) {
    const bx = side === 0 ? x : x + w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(side === 0 ? x : x + w - 130, y + 96, 130, h - 192);
    ctx.strokeRect(side === 0 ? x : x + w - 52, y + 176, 52, h - 352);
    ctx.beginPath();
    ctx.arc(bx + dir * 130, y + h / 2, 62, side === 0 ? -Math.PI / 3 : Math.PI - Math.PI / 3, side === 0 ? Math.PI / 3 : Math.PI + Math.PI / 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx + dir * 92, y + h / 2, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Corner arcs.
  for (const cx of [x, x + w]) {
    for (const cy of [y, y + h]) {
      ctx.beginPath();
      ctx.arc(cx, cy, 18, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawGoals(ctx) {
  const { x, y, w, h } = PITCH;
  const top = y + h / 2 - GOAL.mouth / 2;
  for (const side of [0, 1]) {
    const gx = side === 0 ? x - GOAL.depth : x + w;
    // Net: white mesh on a dark frame.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(gx, top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(gx, top, GOAL.depth, GOAL.mouth);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(gx + (GOAL.depth / 4) * i, top);
      ctx.lineTo(gx + (GOAL.depth / 4) * i, top + GOAL.mouth);
      ctx.stroke();
    }
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, top + (GOAL.mouth / 6) * i);
      ctx.lineTo(gx + GOAL.depth, top + (GOAL.mouth / 6) * i);
      ctx.stroke();
    }
    // Posts.
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(side === 0 ? x - 4 : x + w, top - 4, 5, 8);
    ctx.fillRect(side === 0 ? x - 4 : x + w, top + GOAL.mouth - 4, 5, 8);
  }
}

// The crowd: rows of heads along both touchlines that bounce with the
// excitement — a goal makes them leap.
function drawCrowd(ctx, world, time) {
  const { x, y, w, h } = PITCH;
  const excitement = 1 + world.goalFlash * 3.2;
  const palette = ['#f2c79b', '#c98d5f', '#8a5a33', '#e8b4b8', '#d9a05b', '#6e4423'];
  for (const row of [0, 1]) {
    const cy = row === 0 ? y - 34 - 16 : y + h + 34 + 16;
    const n = 46;
    for (let i = 0; i < n; i++) {
      const cx = x + 20 + (i / (n - 1)) * (w - 40);
      const bounce = Math.abs(Math.sin(time * (2.2 + (i % 5) * 0.35) + i * 0.7)) * 7 * excitement;
      const shirt = ['#e53238', '#2456d6', '#ffd23e', '#37d67a', '#ff8a3d', '#8b5cf6'][i % 6];
      ctx.fillStyle = shirt;
      ctx.beginPath();
      ctx.arc(cx, cy + 12 - bounce, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = palette[i % palette.length];
      ctx.beginPath();
      ctx.arc(cx, cy + 1 - bounce, 7, 0, Math.PI * 2);
      ctx.fill();
      if (world.goalFlash > 0.4) {
        // Arms up when a goal goes in.
        ctx.strokeStyle = shirt;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 7, cy + 8 - bounce);
        ctx.lineTo(cx - 13, cy - 6 - bounce);
        ctx.moveTo(cx + 7, cy + 8 - bounce);
        ctx.lineTo(cx + 13, cy - 6 - bounce);
        ctx.stroke();
      }
    }
  }
}

function drawPlayer(ctx, world, p) {
  const team = TEAMS[p.team];
  const isControlled = world.controlled === p && p.team === 'home';
  // Ground shadow, stretched when sprinting.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER.radius - 2, PLAYER.radius + 2, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Controlled-player ring, so the human always finds their player.
  if (isControlled) {
    ctx.strokeStyle = COLORS.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = COLORS.accent;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - PLAYER.radius - 16);
    ctx.lineTo(p.x - 6, p.y - PLAYER.radius - 26);
    ctx.lineTo(p.x + 6, p.y - PLAYER.radius - 26);
    ctx.closePath();
    ctx.fill();
  }
  // Shirt, shorts and head: a readable kit with a number.
  ctx.fillStyle = team.shirt;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(p.x + p.dirX * 3, p.y + p.dirY * 3 - 4, 7, 0, Math.PI * 2);
  ctx.fill();
  // Stamina bar under a tired player.
  if (p.stamina < PLAYER.tiredBelow + 15) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(p.x - 14, p.y + PLAYER.radius + 4, 28, 4);
    ctx.fillStyle = p.stamina < PLAYER.tiredBelow ? '#ff5a3c' : '#ffd23e';
    ctx.fillRect(p.x - 14, p.y + PLAYER.radius + 4, 28 * (p.stamina / 100), 4);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 1);
  // Sprint puff.
  if (p.sprinting) {
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.arc(p.x - p.dirX * 20, p.y - p.dirY * 20 + 6, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBall(ctx, world) {
  const b = world.ball;
  const rise = b.z;
  const speed = Math.hypot(b.vx, b.vy);
  // Shadow stays on the ground; the ball lifts off it on a shot.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + BALL.radius, BALL.radius, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = b.y - rise;
  // Motion trail, so the ball reads at speed.
  if (speed > 260) {
    const steps = 4;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      ctx.fillStyle = `rgba(255,255,255,${0.22 * (1 - t)})`;
      ctx.beginPath();
      ctx.arc(b.x - (b.vx / 60) * i * 0.55, by - (b.vy / 60) * i * 0.55, BALL.radius * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(b.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#20242e';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(b.x, by, BALL.radius, 0, Math.PI * 2);
  ctx.stroke();
  // Classic pentagon patches.
  ctx.fillStyle = '#20242e';
  ctx.beginPath();
  ctx.arc(b.x, by, 3.2, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.5;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 6.5, by + Math.sin(a) * 6.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawConfetti(ctx, world) {
  for (const c of world.confetti) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, c.life));
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = c.color;
    ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
    ctx.restore();
  }
}

function drawScoreboard(ctx, world) {
  const w = 460;
  const h = 56;
  const x = 640 - w / 2;
  const y = 14;
  ctx.fillStyle = COLORS.hud;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 10);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
  ctx.fillStyle = TEAMS.home.shirt;
  ctx.fillText('VOL', x + 46, y + h / 2);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`${world.score.home}  -  ${world.score.away}`, x + w / 2, y + h / 2);
  ctx.fillStyle = TEAMS.away.shirt;
  ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText('HAR', x + w - 46, y + h / 2);
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 18px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(formatClock(world.clock), x + w / 2, y + h + 16);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '13px Trebuchet MS, Verdana, sans-serif';
  ctx.fillText(`Shots ${world.shots.home}-${world.shots.away}   Passes ${world.passes.home}-${world.passes.away}`, x + w / 2, y + h + 36);
}

function drawBanner(ctx, text, sub, color) {
  ctx.save();
  ctx.fillStyle = 'rgba(13,21,38,0.82)';
  ctx.fillRect(0, 300, 1280, 120);
  ctx.fillStyle = color;
  ctx.font = 'bold 56px Trebuchet MS, Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 640, 348);
  if (sub) {
    ctx.fillStyle = '#ffffff';
    ctx.font = '20px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(sub, 640, 392);
  }
  ctx.restore();
}

export function render(ctx, world, time) {
  ctx.clearRect(0, 0, 1280, 720);
  // Night sky above the court, floodlit.
  const sky = ctx.createLinearGradient(0, 0, 0, 96);
  sky.addColorStop(0, '#0b1020');
  sky.addColorStop(1, '#16213d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1280, 96);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 24; i++) {
    const sx = ((i * 173) % 1280) + 10;
    const sy = ((i * 47) % 60) + 8;
    ctx.fillRect(sx, sy, 2, 2);
  }
  drawCrowd(ctx, world, time);
  drawCourt(ctx, world);
  drawGoals(ctx);
  // Players, sorted so lower ones draw over higher ones.
  const ordered = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of ordered) drawPlayer(ctx, world, p);
  drawBall(ctx, world);
  drawConfetti(ctx, world);
  drawScoreboard(ctx, world);

  if (world.phase === PHASE.TITLE) {
    ctx.fillStyle = 'rgba(11,16,32,0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 84px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('VOLTA ARENA', 640, 250);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Street Futsal 5v5  ·  VOLTA REDS vs HARBOUR BLUES', 640, 316);
    ctx.font = '22px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('WASD move  ·  Space pass  ·  J or Click shoot  ·  Shift sprint', 640, 372);
    ctx.fillText('First to the final whistle wins — 3:00 on the clock.', 640, 404);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 26px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Press any key to kick off', 640, 470);
  } else if (world.phase === PHASE.GOAL) {
    drawBanner(ctx, 'GOAL!', world.message, '#ffd23e');
  } else if (world.phase === PHASE.FULLTIME) {
    const home = world.score.home;
    const away = world.score.away;
    const result =
      home > away ? 'VOLTA REDS WIN!' : away > home ? 'HARBOUR BLUES WIN!' : 'IT ENDS LEVEL!';
    const color = home > away ? '#ffd23e' : away > home ? '#6ea8ff' : '#ffffff';
    ctx.fillStyle = 'rgba(11,16,32,0.72)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = 'bold 64px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('FULL TIME', 640, 260);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(`${TEAMS.home.short} ${home}  -  ${away} ${TEAMS.away.short}`, 640, 336);
    ctx.font = '26px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(result, 640, 396);
    ctx.fillText(`Shots ${world.shots.home}-${world.shots.away}   ·   Passes ${world.passes.home}-${world.passes.away}`, 640, 436);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText('Press R to play again', 640, 500);
  } else if (world.messageTime > 0 && world.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(13,21,38,0.85)';
    roundRect(ctx, 640 - 260, 96, 520, 40, 8);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px Trebuchet MS, Verdana, sans-serif';
    ctx.fillText(world.message, 640, 117);
  }
}
