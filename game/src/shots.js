// Ember Clash — deterministic screenshot scenes for the entry's screenshots.
// Each scene sets the match to one frozen, readable moment and renders it
// once: title, a kick landing mid-fight, a K.O., and a round-two face-off.
// These run only when the page is opened with ?shot=<name>.

import { MOVES } from './config.js';
import { sfx } from './audio.js';

export function applyShot(match, name) {
  // Silence the scene: screenshots must not depend on sound or the clock.
  const quiet = { jab() {}, kick() {}, block() {}, whiff() {}, fire() {}, jump() {}, land() {}, bell() {}, ko() {}, select() {} };
  for (const k of Object.keys(quiet)) sfx[k] = quiet[k];

  if (name === 'title') {
    match.toTitle();
    match.time = 420;
    return;
  }

  if (name === 'fight') {
    match.start('versus');
    match.phase = 'fight';
    match.phaseT = 30;
    match.banner = '';
    match.bannerSub = '';
    match.timer = 47;
    match.p1.x = 540;
    match.p2.x = 730;
    match.p1.health = 100;
    match.p2.health = 62;
    match.p1.meter = 58;
    match.p2.meter = 30;
    match.p1.roundsWon = 1;
    // P1 mid-kick, P2 reeling from the hit, sparks at the point of contact.
    match.p1.startMove('kick');
    match.p1.moveT = MOVES.kick.startup + 2;
    match.p2.state = 'hit';
    match.p2.stateT = 2;
    match.p2.hitStun = 19;
    match.particles.spark(690, 470, '#ffd23f', 22, 9);
    match.particles.ring(690, 470, '#ff9a3d');
    match.time = 900;
    return;
  }

  if (name === 'ko') {
    match.start('versus');
    match.phase = 'roundEnd';
    match.phaseT = 60;
    match.round = 2;
    match.timer = 31;
    match.p1.x = 560;
    match.p2.x = 720;
    match.p1.health = 54;
    match.p2.health = 0;
    match.p1.meter = 80;
    match.p2.meter = 12;
    match.p1.roundsWon = 1;
    match.p2.state = 'ko';
    match.p2.koPose = 1;
    match.p1.state = 'idle';
    match.banner = 'K.O.!';
    match.bannerSub = 'KIRA takes round 2';
    match.particles.spark(700, 500, '#ffd23f', 10, 5);
    match.time = 1400;
    return;
  }

  if (name === 'round') {
    match.start('versus');
    match.phase = 'intro';
    match.phaseT = 40;
    match.round = 2;
    match.p1.roundsWon = 1;
    match.p1.x = 430;
    match.p2.x = 850;
    match.banner = 'ROUND 2';
    match.bannerSub = 'Get ready…';
    match.time = 300;
    return;
  }

  // Unknown scene name: fall back to the title.
  match.toTitle();
}
