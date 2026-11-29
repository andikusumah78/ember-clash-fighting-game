// Ember Clash — fireball projectiles and hit particles.
// A projectile is a glowing ember that flies straight until it hits a
// fighter, a block, or the arena wall. Particles are short-lived sparks
// and dust: cheap, drawn as lines and circles, no images.

import { ARENA_LEFT, ARENA_RIGHT, FLOOR_Y, PROJECTILE } from './config.js';

export class Projectile {
  constructor(x, y, dir, owner) {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.owner = owner;
    this.dead = false;
    this.trail = [];
  }

  step() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();
    this.x += PROJECTILE.speed * this.dir;
    if (this.x < ARENA_LEFT || this.x > ARENA_RIGHT) this.dead = true;
  }
}

export class Particles {
  constructor() {
    this.list = [];
  }

  spark(x, y, color, n = 14, speed = 7) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.4 + Math.random() * 0.8);
      this.list.push({
        kind: 'spark', x, y,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2,
        life: 14 + Math.floor(Math.random() * 10), t: 0, color,
      });
    }
  }

  dust(x, y, n = 6) {
    for (let i = 0; i < n; i++) {
      this.list.push({
        kind: 'dust', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 2, vy: -Math.random() * 1.5,
        life: 20 + Math.floor(Math.random() * 10), t: 0, color: '#cbb59a',
      });
    }
  }

  ring(x, y, color) {
    this.list.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 12, t: 0, color });
  }

  step() {
    for (const p of this.list) {
      p.t++;
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.kind === 'spark' ? 0.45 : 0.08;
      if (p.y > FLOOR_Y) { p.y = FLOOR_Y; p.vy *= -0.3; }
    }
    this.list = this.list.filter((p) => p.t < p.life);
  }

  draw(g) {
    for (const p of this.list) {
      const a = 1 - p.t / p.life;
      if (p.kind === 'spark') {
        g.strokeStyle = p.color;
        g.globalAlpha = a;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(p.x, p.y);
        g.lineTo(p.x - p.vx * 1.6, p.y - p.vy * 1.6);
        g.stroke();
      } else if (p.kind === 'dust') {
        g.fillStyle = p.color;
        g.globalAlpha = a * 0.5;
        g.beginPath();
        g.arc(p.x, p.y, 4 + p.t * 0.4, 0, Math.PI * 2);
        g.fill();
      } else {
        g.strokeStyle = p.color;
        g.globalAlpha = a;
        g.lineWidth = 3;
        g.beginPath();
        g.arc(p.x, p.y, 6 + p.t * 5, 0, Math.PI * 2);
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
}
