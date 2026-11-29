// Ember Clash — the stage: a sunset fighting pit drawn with canvas shapes.
// No images: a gradient sky, a low sun, distant torii-gate silhouettes,
// wooden torches with animated flames, and a stone floor with cracks.

import { FLOOR_Y, VIEW_H, VIEW_W } from './config.js';

export function drawStage(g, time, shakeX, shakeY) {
  g.save();
  g.translate(shakeX, shakeY);

  // Sky: dusk gradient.
  const sky = g.createLinearGradient(0, 0, 0, VIEW_H);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.72, '#e8641e');
  sky.addColorStop(1, '#3a1c33');
  g.fillStyle = sky;
  g.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);

  // Low sun with a soft halo.
  const sunX = VIEW_W / 2;
  const sunY = 300;
  const halo = g.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  halo.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
  halo.addColorStop(0.4, 'rgba(255, 150, 60, 0.45)');
  halo.addColorStop(1, 'rgba(255, 150, 60, 0)');
  g.fillStyle = halo;
  g.fillRect(sunX - 200, sunY - 200, 400, 400);
  g.fillStyle = '#ffd678';
  g.beginPath();
  g.arc(sunX, sunY, 62, 0, Math.PI * 2);
  g.fill();

  // Distant torii silhouettes.
  g.fillStyle = '#241333';
  drawTorii(g, 150, 470, 0.8);
  drawTorii(g, 1130, 470, 0.8);
  drawTorii(g, 330, 500, 0.55);
  drawTorii(g, 950, 500, 0.55);

  // Far hills.
  g.fillStyle = '#33182e';
  g.beginPath();
  g.moveTo(0, 520);
  g.quadraticCurveTo(320, 430, 640, 510);
  g.quadraticCurveTo(960, 580, VIEW_W, 500);
  g.lineTo(VIEW_W, VIEW_H);
  g.lineTo(0, VIEW_H);
  g.closePath();
  g.fill();

  // Stone floor.
  const floor = g.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
  floor.addColorStop(0, '#6b5a49');
  floor.addColorStop(0.12, '#57493c');
  floor.addColorStop(1, '#2e2620');
  g.fillStyle = floor;
  g.fillRect(-20, FLOOR_Y, VIEW_W + 40, VIEW_H - FLOOR_Y + 20);
  g.strokeStyle = 'rgba(0,0,0,0.35)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(0, FLOOR_Y);
  g.lineTo(VIEW_W, FLOOR_Y);
  g.stroke();
  // Floor slabs and cracks.
  g.strokeStyle = 'rgba(0,0,0,0.22)';
  g.lineWidth = 1.5;
  for (const x of [180, 430, 640, 850, 1100]) {
    g.beginPath();
    g.moveTo(x, FLOOR_Y + 4);
    g.lineTo(x - 24, VIEW_H);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(0, FLOOR_Y + 42);
  g.lineTo(VIEW_W, FLOOR_Y + 42);
  g.stroke();

  // Torches with flickering flames.
  drawTorch(g, 96, FLOOR_Y, time);
  drawTorch(g, 1184, FLOOR_Y, time);

  g.restore();
}

function drawTorii(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  g.fillRect(-70, -90, 140, 12);
  g.fillRect(-52, -66, 104, 9);
  g.fillRect(-16, -66, 12, 96);
  g.fillRect(4, -66, 12, 96);
  g.fillRect(-34, -30, 68, 8);
  g.restore();
}

function drawTorch(g, x, y, time) {
  const flick = Math.sin(time * 0.35 + x) * 4 + Math.sin(time * 0.9 + x * 2) * 2;
  g.fillStyle = '#4a3220';
  g.fillRect(x - 5, y - 92, 10, 92);
  g.fillStyle = '#2c1d12';
  g.fillRect(x - 9, y - 96, 18, 10);
  const flame = g.createRadialGradient(x, y - 118, 2, x, y - 118, 26 + flick);
  flame.addColorStop(0, 'rgba(255, 240, 150, 0.95)');
  flame.addColorStop(0.5, 'rgba(255, 140, 40, 0.7)');
  flame.addColorStop(1, 'rgba(255, 80, 20, 0)');
  g.fillStyle = flame;
  g.beginPath();
  g.ellipse(x, y - 118, 14 + flick * 0.5, 24 + flick, 0, 0, Math.PI * 2);
  g.fill();
}
