// Ember Clash — everything drawn on the canvas: the fighters, the HUD,
// the banners and the screens. Fighters are vector-drawn (no image files):
// Kira the fox is tall, orange, long tail and pointed ears; Bram the badger
// is stocky, slate blue, with a pale head stripe. Poses come from state.

import { FLOOR_Y, MAX_HEALTH, MAX_METER, VIEW_H, VIEW_W } from './config.js';

function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function limb(g, x1, y1, x2, y2, w, color) {
  g.strokeStyle = color;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(x1, y1);
  g.lineTo(x2, y2);
  g.stroke();
}

export function drawFighter(g, f, time) {
  const def = f.def;
  const dir = f.facing;
  const cx = f.x;
  const feet = f.y;
  const h = f.h;
  const bob = f.state === 'idle' ? Math.sin(time * 0.08 + f.id) * 2 : 0;
  const lean = f.state === 'walk' ? Math.sin(f.walkPhase) * 3 : 0;
  const crouch = f.state === 'block' ? 14 : 0;
  const hipY = feet - h * 0.52 + crouch * 0.5 - bob;
  const shoulderY = feet - h * 0.82 + crouch - bob;
  const headY = feet - h * 0.92 + crouch - bob;
  const hitFlash = f.state === 'hit' && f.stateT < 4;

  g.save();
  // Soft shadow.
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.beginPath();
  g.ellipse(cx, FLOOR_Y + 8, f.w * 0.62, 8, 0, 0, Math.PI * 2);
  g.fill();

  if (f.state === 'ko') {
    drawDown(g, f, cx, feet);
    g.restore();
    return;
  }

  const bodyColor = hitFlash ? '#ffffff' : def.body;
  const darkColor = hitFlash ? '#ffd9d9' : def.dark;

  // Tail (fox only): a long curve behind, wagging with the walk.
  if (def.id === 'kira') {
    const wag = Math.sin(time * 0.12 + f.id * 2) * 10 + (f.state === 'walk' ? Math.sin(f.walkPhase) * 8 : 0);
    g.strokeStyle = def.fur;
    g.lineWidth = 16;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(cx - dir * f.w * 0.3, hipY + 6);
    g.quadraticCurveTo(cx - dir * (f.w * 0.8), hipY - 10 + wag, cx - dir * (f.w * 1.05), hipY - 42 + wag);
    g.stroke();
    g.strokeStyle = def.accent;
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(cx - dir * (f.w * 0.92), hipY - 32 + wag);
    g.quadraticCurveTo(cx - dir * (f.w * 1.0), hipY - 38 + wag, cx - dir * (f.w * 1.05), hipY - 42 + wag);
    g.stroke();
  }

  // Legs: walk cycle or a planted stance.
  const stepA = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const stepB = f.state === 'walk' ? Math.sin(f.walkPhase + Math.PI) * 14 : 0;
  const jumpTuck = f.state === 'jump' ? 18 : 0;
  limb(g, cx - dir * 6, hipY + 6, cx - dir * 14 + stepA, feet - jumpTuck, 13, darkColor);
  limb(g, cx + dir * 6, hipY + 6, cx + dir * 14 + stepB, feet - jumpTuck, 13, darkColor);
  // Feet.
  g.fillStyle = darkColor;
  g.beginPath();
  g.ellipse(cx - dir * 14 + stepA, feet - jumpTuck, 12, 6, 0, 0, Math.PI * 2);
  g.ellipse(cx + dir * 14 + stepB, feet - jumpTuck, 12, 6, 0, 0, Math.PI * 2);
  g.fill();

  // Torso.
  g.fillStyle = bodyColor;
  rr(g, cx - f.w * 0.32, shoulderY, f.w * 0.64, hipY - shoulderY + 16, 14);
  g.fill();
  // Belly patch.
  g.fillStyle = def.light;
  g.globalAlpha = 0.85;
  rr(g, cx - f.w * 0.2 + dir * 4, shoulderY + 12, f.w * 0.36, hipY - shoulderY + 2, 10);
  g.fill();
  g.globalAlpha = 1;

  // Arms depend on the pose.
  const armY = shoulderY + 10;
  const reach = attackReach(f);
  if (f.state === 'attack' && f.move) {
    if (f.move.name === 'jab') {
      limb(g, cx + dir * 10, armY, cx + dir * (10 + reach), armY + 2, 11, bodyColor);
      g.fillStyle = def.accent;
      g.beginPath();
      g.arc(cx + dir * (10 + reach), armY + 2, 8, 0, Math.PI * 2);
      g.fill();
      limb(g, cx - dir * 8, armY + 4, cx - dir * 20, armY + 22, 10, darkColor);
    } else if (f.move.name === 'kick') {
      limb(g, cx + dir * 10, armY, cx + dir * 26, armY + 16, 11, bodyColor);
      limb(g, cx - dir * 8, armY + 4, cx - dir * 22, armY + 20, 10, darkColor);
      // The kicking leg, extended.
      limb(g, cx + dir * 4, hipY + 8, cx + dir * (14 + reach), hipY - 26, 13, darkColor);
      g.fillStyle = def.accent;
      g.beginPath();
      g.ellipse(cx + dir * (14 + reach), hipY - 26, 12, 7, 0, 0, Math.PI * 2);
      g.fill();
    } else {
      // Fireball cast: both arms thrust forward, palms open.
      limb(g, cx + dir * 8, armY, cx + dir * 34, armY - 4, 11, bodyColor);
      limb(g, cx - dir * 4, armY + 6, cx + dir * 30, armY + 12, 10, darkColor);
      g.fillStyle = '#ffb347';
      g.beginPath();
      g.arc(cx + dir * 40, armY + 2, 9 + Math.sin(time * 0.5) * 2, 0, Math.PI * 2);
      g.fill();
    }
  } else if (f.state === 'block') {
    limb(g, cx + dir * 6, armY, cx + dir * 30, armY - 16, 11, bodyColor);
    limb(g, cx - dir * 4, armY + 4, cx + dir * 26, armY + 8, 10, darkColor);
  } else if (f.state === 'hit') {
    const recoil = -dir * 14;
    limb(g, cx + dir * 8, armY, cx + dir * 24 + recoil, armY - 22, 11, bodyColor);
    limb(g, cx - dir * 6, armY + 4, cx - dir * 20 + recoil, armY - 10, 10, darkColor);
  } else {
    // Guard: fists up, ready.
    const swing = f.state === 'walk' ? Math.sin(f.walkPhase) * 5 : Math.sin(time * 0.08 + f.id) * 2;
    limb(g, cx + dir * 8, armY, cx + dir * 30, armY - 12 + swing, 11, bodyColor);
    limb(g, cx - dir * 6, armY + 4, cx + dir * 24, armY + 10 - swing, 10, darkColor);
  }

  // Head: fox has pointed ears and a snout; badger has round ears and a stripe.
  const hx = cx + dir * 6;
  if (def.id === 'kira') {
    g.fillStyle = bodyColor;
    g.beginPath();
    g.moveTo(hx - 16, headY - 8);
    g.lineTo(hx - 12, headY - 34);
    g.lineTo(hx + 2, headY - 14);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(hx + 6, headY - 12);
    g.lineTo(hx + 16, headY - 32);
    g.lineTo(hx + 22, headY - 6);
    g.closePath();
    g.fill();
    g.fillStyle = def.accent;
    g.beginPath();
    g.moveTo(hx - 13, headY - 14);
    g.lineTo(hx - 11, headY - 28);
    g.lineTo(hx - 2, headY - 16);
    g.closePath();
    g.fill();
  } else {
    g.fillStyle = darkColor;
    g.beginPath();
    g.arc(hx - 12, headY - 22, 9, 0, Math.PI * 2);
    g.arc(hx + 14, headY - 22, 9, 0, Math.PI * 2);
    g.fill();
  }
  g.fillStyle = def.id === 'kira' ? def.fur : def.body;
  g.beginPath();
  g.arc(hx, headY - 6, 24, 0, Math.PI * 2);
  g.fill();
  if (def.id === 'bram') {
    // Pale head stripe.
    g.fillStyle = def.accent;
    g.beginPath();
    g.ellipse(hx + dir * 2, headY - 12, 7, 16, dir * 0.15, 0, Math.PI * 2);
    g.fill();
  }
  // Snout and nose.
  g.fillStyle = def.light;
  g.beginPath();
  g.ellipse(hx + dir * 20, headY + 2, 12, 8, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#1c1210';
  g.beginPath();
  g.arc(hx + dir * 30, headY + 0, 4.5, 0, Math.PI * 2);
  g.fill();
  // Eye: determined, narrowed when attacking or blocking.
  const eyeH = (f.state === 'attack' || f.state === 'block') ? 2.5 : 5;
  g.fillStyle = '#14100c';
  g.beginPath();
  g.ellipse(hx + dir * 8, headY - 10, 4.5, eyeH, 0, 0, Math.PI * 2);
  g.fill();
  // Brow.
  g.strokeStyle = darkColor;
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(hx + dir * 2, headY - 18);
  g.lineTo(hx + dir * 14, headY - 15);
  g.stroke();

  g.restore();
}

function attackReach(f) {
  if (!f.move) return 0;
  const p = Math.min(1, Math.max(0, (f.moveT - f.move.startup + 2) / 4));
  const full = f.move.name === 'jab' ? 46 : f.move.name === 'kick' ? 58 : 30;
  return full * (f.moveT < f.move.startup ? 0.4 + 0.6 * (f.moveT / f.move.startup) : p);
}

function drawDown(g, f, cx, feet) {
  // Knocked out: lying on the floor, fading into the ground.
  const p = f.koPose;
  const len = f.w * 1.4;
  g.save();
  g.translate(cx, feet - 6);
  g.rotate(f.facing * p * 0.12);
  g.globalAlpha = 1 - p * 0.15;
  g.fillStyle = f.def.body;
  rr(g, -len / 2, -26, len, 26, 12);
  g.fill();
  g.fillStyle = f.def.dark;
  g.beginPath();
  g.arc(len / 2 - 6, -14, 20, 0, Math.PI * 2);
  g.fill();
  // Dizzy stars.
  if (p > 0.4) {
    g.fillStyle = '#ffd23f';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + p * 4;
      g.beginPath();
      g.arc(len / 2 - 6 + Math.cos(a) * 30, -44 + Math.sin(a) * 8, 3.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.restore();
}

export function drawProjectile(g, pr) {
  for (let i = 0; i < pr.trail.length; i++) {
    const t = pr.trail[i];
    g.fillStyle = `rgba(255, ${120 + i * 8}, 40, ${0.12 + (i / pr.trail.length) * 0.3})`;
    g.beginPath();
    g.arc(t.x, t.y, 8 + i, 0, Math.PI * 2);
    g.fill();
  }
  const glow = g.createRadialGradient(pr.x, pr.y, 2, pr.x, pr.y, 34);
  glow.addColorStop(0, 'rgba(255, 240, 160, 0.95)');
  glow.addColorStop(0.45, 'rgba(255, 140, 45, 0.8)');
  glow.addColorStop(1, 'rgba(255, 80, 20, 0)');
  g.fillStyle = glow;
  g.beginPath();
  g.arc(pr.x, pr.y, 34, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff3c4';
  g.beginPath();
  g.arc(pr.x, pr.y, 11, 0, Math.PI * 2);
  g.fill();
}

function healthBar(g, x, y, w, h, frac, flip, color) {
  g.fillStyle = 'rgba(0,0,0,0.55)';
  rr(g, x - 3, y - 3, w + 6, h + 6, 5);
  g.fill();
  g.fillStyle = '#3a0d0d';
  rr(g, x, y, w, h, 4);
  g.fill();
  const fw = Math.max(0, w * frac);
  const grad = g.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, '#ffd23f');
  grad.addColorStop(1, color);
  g.fillStyle = grad;
  if (flip) {
    rr(g, x + w - fw, y, fw, h, 4);
  } else {
    rr(g, x, y, fw, h, 4);
  }
  g.fill();
  // Low-health pulse.
  if (frac <= 0.25 && frac > 0) {
    g.strokeStyle = `rgba(255, 60, 40, ${0.5 + 0.5 * Math.sin(Date.now() / 120)})`;
    g.lineWidth = 2;
    rr(g, x - 3, y - 3, w + 6, h + 6, 5);
    g.stroke();
  }
}

export function drawHUD(g, match) {
  const top = 26;
  const barW = 470;
  const barH = 24;
  // Player 1 (left, drains right-to-left visually from the right edge).
  g.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  g.textAlign = 'left';
  g.fillStyle = '#fff';
  g.shadowColor = 'rgba(0,0,0,0.6)';
  g.shadowBlur = 4;
  g.fillText(match.p1.def.name, 60, top + 2);
  g.fillText(match.p2.def.name, VIEW_W - 60 - 70, top + 2);
  g.shadowBlur = 0;
  healthBar(g, 60, top + 12, barW, barH, match.p1.health / MAX_HEALTH, false, '#ff5a2d');
  healthBar(g, VIEW_W - 60 - barW, top + 12, barW, barH, match.p2.health / MAX_HEALTH, true, '#4a90e2');
  // Round pips.
  for (let i = 0; i < 2; i++) {
    g.fillStyle = i < match.p1.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    g.beginPath();
    g.arc(74 + i * 24, top + 52, 7, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = i < match.p2.roundsWon ? '#ffd23f' : 'rgba(255,255,255,0.25)';
    g.beginPath();
    g.arc(VIEW_W - 74 - i * 24, top + 52, 7, 0, Math.PI * 2);
    g.fill();
  }
  // Timer.
  g.fillStyle = 'rgba(0,0,0,0.55)';
  g.beginPath();
  g.arc(VIEW_W / 2, top + 26, 30, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#ffd23f';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(VIEW_W / 2, top + 26, 30, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#fff';
  g.font = '700 30px "Trebuchet MS", Verdana, sans-serif';
  g.textAlign = 'center';
  g.fillText(String(Math.max(0, match.timer)), VIEW_W / 2, top + 36);
  // Meter bars (bottom corners).
  meterBar(g, 60, VIEW_H - 44, barW * 0.7, match.p1.meter / MAX_METER, false, match.p1.def.accent);
  meterBar(g, VIEW_W - 60 - barW * 0.7, VIEW_H - 44, barW * 0.7, match.p2.meter / MAX_METER, true, match.p2.def.accent);
  g.font = '700 13px "Trebuchet MS", Verdana, sans-serif';
  g.textAlign = 'left';
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillText('METER — H / SLASH FOR EMBER', 60, VIEW_H - 52);
  g.textAlign = 'right';
  g.fillText('METER — H / SLASH FOR EMBER', VIEW_W - 60, VIEW_H - 52);
}

function meterBar(g, x, y, w, frac, flip, color) {
  g.fillStyle = 'rgba(0,0,0,0.55)';
  rr(g, x - 2, y - 2, w + 4, 12, 5);
  g.fill();
  g.fillStyle = '#222';
  rr(g, x, y, w, 8, 4);
  g.fill();
  const fw = Math.max(0, w * frac);
  g.fillStyle = frac >= 0.25 ? color : 'rgba(255,255,255,0.4)';
  if (flip) rr(g, x + w - fw, y, fw, 8, 4);
  else rr(g, x, y, fw, 8, 4);
  g.fill();
}

export function drawBanner(g, match) {
  if (!match.banner) return;
  const show = match.phase === 'intro' || match.phase === 'roundEnd' || match.phase === 'matchEnd';
  if (!show) return;
  const cx = VIEW_W / 2;
  const cy = 250;
  g.save();
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,0.7)';
  g.shadowBlur = 18;
  g.fillStyle = match.phase === 'matchEnd' ? '#ffd23f' : '#fff';
  g.font = '900 84px "Trebuchet MS", Verdana, sans-serif';
  g.fillText(match.banner, cx, cy);
  g.shadowBlur = 0;
  if (match.bannerSub) {
    g.fillStyle = 'rgba(255,255,255,0.92)';
    g.font = '600 26px "Trebuchet MS", Verdana, sans-serif';
    g.fillText(match.bannerSub, cx, cy + 48);
  }
  g.restore();
}

export function drawTitle(g, match, time) {
  g.save();
  g.fillStyle = 'rgba(20, 8, 32, 0.55)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.textAlign = 'center';
  g.shadowColor = 'rgba(0,0,0,0.8)';
  g.shadowBlur = 24;
  g.fillStyle = '#ffd23f';
  g.font = '900 96px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('EMBER CLASH', VIEW_W / 2, 190);
  g.shadowBlur = 0;
  g.fillStyle = '#fff';
  g.font = '600 26px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('KIRA the Ember Fox  vs  BRAM the Stone Badger', VIEW_W / 2, 238);
  g.fillStyle = '#ffb347';
  g.font = '700 24px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('Two fighters. One pit. Best of three rounds.', VIEW_W / 2, 278);

  // Mode buttons.
  button(g, VIEW_W / 2 - 330, 330, 300, 64, '1 — TWO PLAYERS', '#e8641e');
  button(g, VIEW_W / 2 + 30, 330, 300, 64, '2 — VS CPU', '#4a6fa5');
  g.fillStyle = 'rgba(255,255,255,0.9)';
  g.font = '400 18px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('Click a mode, or press 1 or 2. M mutes sound.', VIEW_W / 2, 428);
  g.font = '400 17px "Trebuchet MS", Verdana, sans-serif';
  g.fillStyle = 'rgba(255,255,255,0.75)';
  g.fillText('P1 — A/D move · W jump · S block · F jab · G kick · H ember fireball', VIEW_W / 2, 470);
  g.fillText('P2 — ←/→ move · ↑ jump · ↓ block · , jab · . kick · / ember fireball', VIEW_W / 2, 496);
  g.fillText('First to 2 rounds wins. Block to chip away nothing but 1 damage.', VIEW_W / 2, 522);
  g.restore();
}

function button(g, x, y, w, h, label, color) {
  g.fillStyle = 'rgba(0,0,0,0.5)';
  rr(g, x + 3, y + 4, w, h, 12);
  g.fill();
  g.fillStyle = color;
  rr(g, x, y, w, h, 12);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 2;
  rr(g, x, y, w, h, 12);
  g.stroke();
  g.fillStyle = '#fff';
  g.font = '700 22px "Trebuchet MS", Verdana, sans-serif';
  g.textAlign = 'center';
  g.fillText(label, x + w / 2, y + 39);
}

export function drawMatchEnd(g, match) {
  g.save();
  g.fillStyle = 'rgba(20, 8, 32, 0.45)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  g.textAlign = 'center';
  g.fillStyle = '#fff';
  g.font = '400 22px "Trebuchet MS", Verdana, sans-serif';
  g.fillText('Press R for a rematch · T for the title screen', VIEW_W / 2, 560);
  g.restore();
}

export { VIEW_H, VIEW_W };
