// Ember Clash — the match: rounds, timer, hit resolution, AI opponent.
// The match owns the two fighters, the projectiles and the particles, and
// turns per-frame intents into a fight: a swing lands only while its hitbox
// is live and the foe is in range, and a round ends on a KO or the timer.

import { FLOOR_Y, MAX_HEALTH, MAX_METER, MOVES, PROJECTILE, ROUND_TIME, ROUNDS_TO_WIN, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { Particles, Projectile } from './projectile.js';
import { sfx } from './audio.js';

// phase: title | intro | fight | roundEnd | matchEnd
export class Match {
  constructor(defA, defB) {
    this.defA = defA;
    this.defB = defB;
    this.p1 = new Fighter(defA, 430, 1);
    this.p2 = new Fighter(defB, 850, -1);
    this.particles = new Particles();
    this.projectiles = [];
    this.phase = 'title';
    this.phaseT = 0;
    this.round = 1;
    this.timer = ROUND_TIME;
    this.timerT = 0;
    this.banner = '';
    this.bannerSub = '';
    this.hitstop = 0;
    this.shake = 0;
    this.time = 0;
    this.mode = 'versus'; // versus | cpu | attract
    this.winner = null;
    this.attract = true; // AI drives both fighters behind the title screen
  }

  start(mode) {
    this.mode = mode;
    this.attract = false;
    this.p1.fullReset(430, 1);
    this.p2.fullReset(850, -1);
    this.projectiles = [];
    this.round = 1;
    this.winner = null;
    this.startRound();
  }

  startRound() {
    this.p1.reset(430, 1);
    this.p2.reset(850, -1);
    this.projectiles = [];
    this.timer = ROUND_TIME;
    this.timerT = 0;
    this.phase = 'intro';
    this.phaseT = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = 'Get ready…';
    sfx.bell();
  }

  toTitle() {
    this.phase = 'title';
    this.phaseT = 0;
    this.attract = true;
    this.p1.fullReset(430, 1);
    this.p2.fullReset(850, -1);
    this.projectiles = [];
    this.winner = null;
  }

  // A tiny brain for the CPU (and for the attract demo behind the title).
  // It walks into range, throws a move when the foe is close, blocks when a
  // swing is coming, and spends meter on a fireball from far away.
  aiInput(me, foe) {
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x > me.x;
    const input = { left: false, right: false, jump: false, block: false, jab: false, kick: false, special: false };
    if (me.state === 'hit' || me.state === 'ko') return input;
    const r = Math.random();
    if (foe.state === 'attack' && foe.move && foe.moveT < foe.move.startup && dist < 200 && r < 0.4) {
      input.block = true;
      return input;
    }
    if (dist > 150) {
      if (me.meter >= 25 && r < 0.25) { input.special = true; return input; }
      if (r < 0.06) { input.jump = true; return input; }
      input.left = !toward;
      input.right = toward;
      return input;
    }
    if (dist > 105) {
      input.left = !toward;
      input.right = toward;
      if (r < 0.1) input.kick = true;
      return input;
    }
    if (r < 0.45) input.jab = true;
    else if (r < 0.7) input.kick = true;
    else if (r < 0.78) input.block = true;
    else { input.left = toward; input.right = !toward; }
    return input;
  }

  resolveHits(attacker, defender) {
    if (!attacker.attackLive || attacker.hasHit) return;
    const gap = Math.abs(defender.x - attacker.x) - (attacker.w + defender.w) / 2;
    if (gap > attacker.move.range * 0.45) return;
    const vertical = Math.abs(defender.y - attacker.y);
    if (vertical > 90) return;
    attacker.hasHit = true;
    const point = attacker.hitPoint;
    const result = defender.takeHit(attacker.move.damage, attacker.move.hitstun, attacker.move.push, {
      blockstun: attacker.move.blockstun,
    });
    attacker.meter = Math.min(MAX_METER, attacker.meter + 8);
    this.hitstop = attacker.move.hitstop;
    this.shake = attacker.move.shake;
    if (result === 'block') {
      sfx.block();
      this.particles.ring(point.x, point.y, '#bcd8ff');
      this.particles.spark(point.x, point.y, '#9fc4ff', 6, 4);
    } else {
      if (attacker.move.name === 'jab') sfx.jab(); else sfx.kick();
      this.particles.spark(point.x, point.y, '#ffd23f', 16, 8);
      this.particles.ring(point.x, point.y, '#ff9a3d');
    }
    if (result === 'ko') this.endRound(attacker);
  }

  resolveProjectiles() {
    for (const pr of this.projectiles) {
      if (pr.dead) continue;
      pr.step();
      for (const foe of [this.p1, this.p2]) {
        if (foe === pr.owner || foe.state === 'ko') continue;
        const dx = Math.abs(foe.x - pr.x);
        const dy = Math.abs((foe.y - foe.h / 2) - pr.y);
        if (dx < foe.w / 2 + PROJECTILE.radius && dy < foe.h / 2 + PROJECTILE.radius) {
          pr.dead = true;
          const result = foe.takeHit(PROJECTILE.damage, PROJECTILE.hitstun, 6, { blockstun: PROJECTILE.blockstun });
          this.hitstop = 4;
          this.shake = 4;
          if (result === 'block') {
            sfx.block();
            this.particles.ring(pr.x, pr.y, '#bcd8ff');
          } else {
            sfx.kick();
            this.particles.spark(pr.x, pr.y, '#ff7a2d', 18, 8);
          }
          if (result === 'ko') this.endRound(pr.owner);
          break;
        }
      }
    }
    this.projectiles = this.projectiles.filter((p) => !p.dead);
  }

  spawnFireballs() {
    for (const f of [this.p1, this.p2]) {
      if (f.state === 'attack' && f.move && f.move.name === 'fire' && f.moveT === f.move.startup) {
        this.projectiles.push(new Projectile(f.front + f.facing * 30, f.y - f.h * 0.6, f.facing, f));
        sfx.fire();
        this.particles.spark(f.front + f.facing * 30, f.y - f.h * 0.6, '#ff8c2d', 8, 4);
      }
    }
  }

  endRound(winner) {
    this.phase = 'roundEnd';
    this.phaseT = 0;
    winner.roundsWon++;
    this.banner = this.timer <= 0 ? 'TIME UP!' : 'K.O.!';
    this.bannerSub = `${winner.def.name} takes round ${this.round}`;
    sfx.ko();
    if (winner.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = winner;
    }
  }

  update(input1, input2) {
    this.time++;
    this.phaseT++;
    if (this.hitstop > 0) {
      this.hitstop--;
      this.particles.step();
      return;
    }
    if (this.shake > 0) this.shake *= 0.85;

    if (this.phase === 'title') {
      // Attract demo: both fighters driven by the AI, health topped up.
      this.p1.act(this.aiInput(this.p1, this.p2), this.p2);
      this.p2.act(this.aiInput(this.p2, this.p1), this.p1);
      this.p1.step();
      this.p2.step();
      this.spawnFireballs();
      this.resolveHits(this.p1, this.p2);
      this.resolveHits(this.p2, this.p1);
      this.resolveProjectiles();
      if (this.p1.health <= 0 || this.p2.health <= 0) {
        this.p1.reset(430, 1);
        this.p2.reset(850, -1);
        this.projectiles = [];
      }
      this.particles.step();
      return;
    }

    if (this.phase === 'intro') {
      this.p1.step();
      this.p2.step();
      this.particles.step();
      if (this.phaseT > 100) {
        this.phase = 'fight';
        this.phaseT = 0;
        this.banner = 'FIGHT!';
        this.bannerSub = '';
      }
      return;
    }

    if (this.phase === 'roundEnd') {
      this.p1.step();
      this.p2.step();
      this.particles.step();
      if (this.phaseT > 150) {
        if (this.winner) {
          this.phase = 'matchEnd';
          this.phaseT = 0;
          this.banner = `${this.winner.def.name} WINS!`;
          this.bannerSub = 'Press R for a rematch · T for the title screen';
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }

    if (this.phase === 'matchEnd') {
      this.p1.step();
      this.p2.step();
      this.particles.step();
      return;
    }

    // Fight phase.
    this.timerT++;
    if (this.timerT >= 60) {
      this.timerT = 0;
      this.timer--;
      if (this.timer <= 0) {
        const winner = this.p1.health === this.p2.health
          ? (this.p1.x < this.p2.x ? this.p1 : this.p2)
          : (this.p1.health > this.p2.health ? this.p1 : this.p2);
        this.endRound(winner);
        return;
      }
    }

    const in1 = this.mode === 'cpu' ? input1 : input1;
    const in2 = this.mode === 'versus' ? input2 : this.aiInput(this.p2, this.p1);
    this.p1.act(in1, this.p2);
    this.p2.act(in2, this.p1);
    this.p1.step();
    this.p2.step();

    // Keep the fighters from walking through each other.
    const minGap = (this.p1.w + this.p2.w) / 2 + 4;
    const gap = this.p2.x - this.p1.x;
    if (Math.abs(gap) < minGap && this.p1.grounded && this.p2.grounded) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.p1.x -= push * dir;
      this.p2.x += push * dir;
    }

    this.spawnFireballs();
    this.resolveHits(this.p1, this.p2);
    this.resolveHits(this.p2, this.p1);
    this.resolveProjectiles();
    this.particles.step();
  }

  get shakeX() { return this.shake > 0.5 ? (Math.random() - 0.5) * this.shake * 2 : 0; }
  get shakeY() { return this.shake > 0.5 ? (Math.random() - 0.5) * this.shake : 0; }
}
