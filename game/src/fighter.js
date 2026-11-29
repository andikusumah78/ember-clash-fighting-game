// Ember Clash — one fighter: physics, move state machine and hit resolution.
// A fighter is always in exactly one state; attacks are data from config.js,
// so the frame table, not a tangle of branches, decides what a move does.

import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, GRAVITY, JUMP_VELOCITY, MAX_HEALTH, MAX_METER, MOVES, SPECIAL_COST, WALK_SPEED } from './config.js';

let nextId = 1;

export class Fighter {
  constructor(def, x, facing) {
    this.id = nextId++;
    this.def = def;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.state = 'idle'; // idle | walk | jump | attack | block | hit | ko
    this.stateT = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.roundsWon = 0;
    this.move = null; // active MOVES entry
    this.moveT = 0;
    this.hasHit = false; // this swing already landed
    this.blocking = false;
    this.walkPhase = 0;
    this.koPose = 0; // 0..1 fall progress when knocked out
  }

  get w() { return this.def.width; }
  get h() { return this.def.height; }
  get grounded() { return this.y >= FLOOR_Y; }
  get busy() { return this.state === 'attack' || this.state === 'hit' || this.state === 'ko'; }
  get front() { return this.x + (this.facing * this.w) / 2; }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = 'idle';
    this.stateT = 0;
    this.health = MAX_HEALTH;
    this.meter = 0;
    this.move = null;
    this.hasHit = false;
    this.blocking = false;
    this.koPose = 0;
  }

  fullReset(x, facing) {
    this.reset(x, facing);
    this.roundsWon = 0;
  }

  startMove(name) {
    const data = MOVES[name];
    if (!data) return false;
    if (name === 'fire') {
      if (this.meter < SPECIAL_COST) return false;
      this.meter -= SPECIAL_COST;
    }
    this.move = { name, ...data };
    this.moveT = 0;
    this.hasHit = false;
    this.state = 'attack';
    this.stateT = 0;
    return true;
  }

  takeHit(damage, stun, push, opts = {}) {
    if (this.state === 'ko') return 'ko';
    const blocked = this.blocking && this.grounded && !opts.unblockable;
    if (blocked) {
      this.health = Math.max(0, this.health - 1); // chip damage
      this.state = 'hit';
      this.stateT = 0;
      this.move = null;
      this.vx = this.facing * -2;
      this.blockStun = opts.blockstun ?? 10;
      this.meter = Math.min(MAX_METER, this.meter + 4);
      return 'block';
    }
    this.health = Math.max(0, this.health - damage);
    this.state = 'hit';
    this.stateT = 0;
    this.move = null;
    this.hitStun = stun;
    this.vx = this.facing * -push * 0.6;
    this.meter = Math.min(MAX_METER, this.meter + 4);
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.koPose = 0;
      return 'ko';
    }
    return 'hit';
  }

  // One 60fps tick of intent: movement keys, block, and attack starts.
  // The match calls step() afterwards for physics and timers.
  act(input, foe) {
    if (this.state === 'ko') return;
    this.facing = foe.x >= this.x ? 1 : -1;
    this.blocking = false;
    if (this.state === 'hit') return;
    if (this.state === 'attack') return;

    const forward = this.facing === 1 ? input.right : input.left;
    const back = this.facing === 1 ? input.left : input.right;
    if (input.block && this.grounded) {
      this.state = 'block';
      this.blocking = true;
      this.vx = 0;
    } else if (this.grounded && input.jump) {
      this.vy = JUMP_VELOCITY;
      this.state = 'jump';
      this.stateT = 0;
    } else if (input.jab && this.grounded) {
      this.startMove('jab');
    } else if (input.kick && this.grounded) {
      this.startMove('kick');
    } else if (input.special && this.grounded) {
      this.startMove('fire');
    } else if (this.grounded) {
      if (forward || back) {
        this.state = 'walk';
        this.vx = (forward ? 1 : -1) * WALK_SPEED * (this.def.speed / 4.4);
        this.walkPhase += 0.22;
      } else {
        this.state = 'idle';
        this.vx = 0;
      }
    }
  }

  step() {
    this.stateT++;
    if (this.state === 'attack' && this.move) {
      this.moveT++;
      if (this.moveT >= this.move.startup + this.move.active + this.move.recovery) {
        this.move = null;
        this.state = 'idle';
        this.stateT = 0;
      }
    }
    if (this.state === 'hit') {
      const stun = this.blockStun ?? this.hitStun ?? 0;
      if (this.stateT >= stun) {
        this.state = 'idle';
        this.stateT = 0;
        this.blockStun = 0;
        this.hitStun = 0;
      }
    }
    if (this.state === 'ko') {
      this.koPose = Math.min(1, this.koPose + 0.04);
    }
    // Vertical physics; horizontal velocity decays on the ground.
    this.vy += GRAVITY;
    this.x += this.vx;
    this.y += this.vy;
    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
    }
    if (this.grounded) this.vx *= 0.7;
    else this.vx *= 0.98;
    this.x = Math.max(ARENA_LEFT + this.w / 2, Math.min(ARENA_RIGHT - this.w / 2, this.x));
  }

  // Is this swing's hitbox live right now?
  get attackLive() {
    if (this.state !== 'attack' || !this.move) return false;
    return this.moveT >= this.move.startup && this.moveT < this.move.startup + this.move.active;
  }

  // Where the active hit lands: a point just past the fighter's front edge.
  get hitPoint() {
    const reach = this.move ? this.move.range : 0;
    return { x: this.front + this.facing * reach * 0.55, y: this.y - this.h * 0.62 };
  }

  get attackName() {
    return this.move ? this.move.name : null;
  }
}
