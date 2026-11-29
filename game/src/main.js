// Ember Clash — bootstrap and the 60fps loop.
// The page is a single canvas; the loop accumulates real time into fixed
// 1/60s ticks so the fight plays the same on any display. With ?shot=<name>
// the game renders one frozen scene instead, for the entry's screenshots.

import { FIGHTERS, VIEW_H, VIEW_W } from './config.js';
import { installInput, readFighter, justPressed, held, endFrame, KEYS } from './input.js';
import { Match } from './game.js';
import { drawStage } from './stage.js';
import { drawFighter, drawProjectile, drawHUD, drawBanner, drawTitle, drawMatchEnd } from './render.js';
import { unlockAudio, toggleMute, startMusic, stopMusic, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const match = new Match(FIGHTERS.kira, FIGHTERS.bram);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

installInput(() => {
  unlockAudio();
  if (match.phase === 'fight' || match.phase === 'intro') startMusic();
});

function render() {
  g.clearRect(0, 0, VIEW_W, VIEW_H);
  drawStage(g, match.time, match.shakeX, match.shakeY);
  for (const pr of match.projectiles) drawProjectile(g, pr);
  // Draw the fighter further back first so they overlap correctly.
  const fighters = [match.p1, match.p2].sort((a, b) => a.y - b.y || a.x - b.x);
  for (const f of fighters) drawFighter(g, f, match.time);
  match.particles.draw(g);
  if (match.phase !== 'title') {
    drawHUD(g, match);
    drawBanner(g, match);
    if (match.phase === 'matchEnd') drawMatchEnd(g, match);
  } else {
    drawTitle(g, match, match.time);
  }
}

function frame() {
  // Title-screen and end-screen keys.
  if (match.phase === 'title') {
    if (justPressed('Digit1') || justPressed('Numpad1')) { sfx.select(); match.start('versus'); startMusic(); }
    else if (justPressed('Digit2') || justPressed('Numpad2')) { sfx.select(); match.start('cpu'); startMusic(); }
  } else if (match.phase === 'matchEnd') {
    if (justPressed('KeyR')) { sfx.select(); match.start(match.mode); startMusic(); }
    else if (justPressed('KeyT')) { stopMusic(); match.toTitle(); }
  }
  if (justPressed('KeyM')) {
    const muted = toggleMute();
    if (!muted && match.phase !== 'title') startMusic();
  }
  const in1 = readFighter(KEYS.p1);
  const in2 = readFighter(KEYS.p2);
  match.update(in1, in2);
  endFrame();
  render();
}

if (shot) {
  // One frozen frame: configure the scene, render it, stop.
  applyShot(match, shot);
  render();
} else {
  match.toTitle();
  let last = performance.now();
  let acc = 0;
  const STEP = 1000 / 60;
  function loop(now) {
    acc += Math.min(100, now - last);
    last = now;
    let guard = 0;
    while (acc >= STEP && guard < 5) {
      frame();
      acc -= STEP;
      guard++;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}

// Mouse: the title screen's two mode buttons.
canvas.addEventListener('pointerdown', (e) => {
  if (match.phase !== 'title') return;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (VIEW_W / rect.width);
  const y = (e.clientY - rect.top) * (VIEW_H / rect.height);
  if (y >= 330 && y <= 394) {
    if (x >= VIEW_W / 2 - 330 && x <= VIEW_W / 2 - 30) { sfx.select(); match.start('versus'); startMusic(); }
    else if (x >= VIEW_W / 2 + 30 && x <= VIEW_W / 2 + 330) { sfx.select(); match.start('cpu'); startMusic(); }
  }
});
