// Ember Clash — keyboard (and click) input for both fighters on one keyboard.
// Each fighter gets a mapping of logical actions to physical keys; the game
// reads edges (just pressed) for attacks and levels for movement and block.

export const KEYS = {
  p1: {
    left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS',
    jab: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown',
    jab: 'Comma', kick: 'Period', special: 'Slash',
  },
};

const down = new Set();
const pressed = new Set(); // edges consumed once per frame by the game loop

export function installInput(onFirstGesture) {
  let gestured = false;
  const gesture = () => {
    if (!gestured) { gestured = true; onFirstGesture(); }
  };
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Slash', 'Comma', 'Period'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    down.add(e.code);
    gesture();
  });
  window.addEventListener('keyup', (e) => down.delete(e.code));
  window.addEventListener('pointerdown', gesture);
  window.addEventListener('blur', () => { down.clear(); pressed.clear(); });
}

// True while the key is held.
export function held(code) {
  return down.has(code);
}

// True once, on the frame the key went down. The game loop clears edges
// after each tick, so a single press never fires twice.
export function justPressed(code) {
  return pressed.has(code);
}

export function endFrame() {
  pressed.clear();
}

// Logical actions for one fighter's mapping, resolved against facing:
// left/right are screen directions; the fighter converts them to
// forward/backward itself.
export function readFighter(map) {
  return {
    left: held(map.left),
    right: held(map.right),
    jump: justPressed(map.jump),
    block: held(map.block),
    jab: justPressed(map.jab),
    kick: justPressed(map.kick),
    special: justPressed(map.special),
  };
}
