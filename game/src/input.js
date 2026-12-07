// VOLTA ARENA — keyboard and mouse. One clear job: turn keys and clicks
// into the intent the world reads each frame (move, pass, shoot, sprint).

export function createInput(canvas) {
  const input = {
    up: false, down: false, left: false, right: false,
    sprint: false,
    passPressed: false, // consumed by the world on the frame it fires
    shootPressed: false,
    mouseX: 0, mouseY: 0,
    mouseActive: false, // true once the mouse has aimed a shot
    anyKeyPressed: false,
    paused: false,
  };

  const keys = {};
  const KEYMAP = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * 1280,
      y: ((clientY - rect.top) / rect.height) * 720,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.anyKeyPressed = true;
    const mapped = KEYMAP[event.code];
    if (mapped) {
      input[mapped] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      input.passPressed = true;
      event.preventDefault();
    } else if (event.code === 'KeyJ') {
      input.shootPressed = true;
    } else if (event.code === 'KeyP') {
      input.paused = !input.paused;
    }
  });

  window.addEventListener('keyup', (event) => {
    const mapped = KEYMAP[event.code];
    if (mapped) input[mapped] = false;
  });

  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.sprint = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
  });

  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseActive = true;
    input.shootPressed = true;
    event.preventDefault();
  });

  return input;
}
