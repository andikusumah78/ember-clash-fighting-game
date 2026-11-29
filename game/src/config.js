// Ember Clash — shared tuning numbers and move data.
// One place for every number the fighters, the match and the renderer agree on,
// so a balance tweak never has to chase three files.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 612;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const GRAVITY = 1.5;
export const WALK_SPEED = 4.4;
export const JUMP_VELOCITY = -17;
export const MAX_HEALTH = 100;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_METER = 100;
export const SPECIAL_COST = 25;

// A move: frames are counted in 60fps ticks.
// startup: ticks before the hit lands. active: ticks the hitbox is live.
// recovery: ticks before the fighter can act again. range: reach in pixels
// from the fighter's front edge. damage, stun and pushback in their units.
export const MOVES = {
  jab:   { startup: 5,  active: 4, recovery: 9,  range: 96,  damage: 6,  hitstun: 13, blockstun: 8,  push: 5,  hitstop: 4, shake: 2 },
  kick:  { startup: 10, active: 5, recovery: 16, range: 132, damage: 11, hitstun: 19, blockstun: 12, push: 10, hitstop: 6, shake: 5 },
  fire:  { startup: 13, active: 2, recovery: 20, range: 0,   damage: 0,  hitstun: 0,  blockstun: 0,  push: 0,  hitstop: 0, shake: 0 },
};

export const PROJECTILE = {
  speed: 8.5,
  damage: 12,
  hitstun: 16,
  blockstun: 10,
  radius: 20,
};

// The two fighters. Silhouette, palette and name are what make them
// readable at a glance; the numbers keep the match-up honest.
export const FIGHTERS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'the Ember Fox',
    body: '#e8641e',
    dark: '#a83c08',
    light: '#ffb347',
    accent: '#ffd23f',
    fur: '#f47b20',
    height: 168,
    width: 78,
    speed: 4.6,
  },
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Stone Badger',
    body: '#4a6fa5',
    dark: '#2c4266',
    light: '#8fb3e0',
    accent: '#d8e6f5',
    fur: '#5d7ea8',
    height: 158,
    width: 96,
    speed: 4.2,
  },
};
