import { advanceMoonDial, createMoonDial } from './moonDial.js';
import { createNightRenderer } from './render.js';
import { attachDialInput } from './input.js';
import { createQuietSound } from './sound.js';
import { breathDuration, drawBreath } from './breath.js';
import { setScreenshotState } from './shots.js';

const query = new URLSearchParams(location.search);
const seed = Number(query.get('seed') ?? 1781) || 1781;
const canvas = document.querySelector('canvas');
const opening = document.querySelector('.opening');
const steer = document.querySelector('.steer');
const cue = document.querySelector('#cue');
const again = document.querySelector('#again');
const soundButton = document.querySelector('#sound');
const renderer = createNightRenderer(canvas, seed);
const sound = createQuietSound();

function newSession() {
  return { dial: createMoonDial(seed), phase: 'title', dusk: 0, age: 0, opening: 1, breathTime: 0, restTime: 0 };
}

let session = newSession();
let still = setScreenshotState(query.get('shot'), session);
let previous = performance.now();

function restart() {
  if (session.phase !== 'rest') return false;
  session = newSession();
  again.hidden = true;
  return true;
}

function startTurning() {
  if (still || session.phase === 'breathing' || session.phase === 'rest') return null;
  session.phase = 'playing';
  return session.dial;
}

function wakeSound() {
  if (!still) sound.wake();
}

const direction = attachDialInput(canvas, renderer.center, startTurning, wakeSound, restart);
again.addEventListener('click', restart);
soundButton.addEventListener('click', () => {
  if (still) return;
  const muted = sound.toggle();
  soundButton.setAttribute('aria-pressed', String(muted));
  soundButton.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
});

function advanceSession(dt) {
  const { dial } = session;
  const playing = session.phase === 'playing';
  advanceMoonDial(dial, dt, playing ? direction() : 0, playing, sound.settle);
  session.age += dt;
  if (session.phase !== 'title') session.opening *= Math.exp(-dt / 1.35);

  if (playing && dial.settled === dial.motes.length) {
    dial.drag = 0;
    session.phase = 'breathing';
  }
  if (session.phase === 'breathing') {
    session.breathTime += dt;
    if (session.breathTime >= breathDuration) session.phase = 'rest';
  }
  if (session.phase === 'rest') session.restTime += dt;

  const target = session.phase === 'breathing' || session.phase === 'rest'
    ? 1 : Math.min(.92, dial.settled * .112 + .19 * (1 - Math.exp(-session.age / 185)));
  session.dusk += (target - session.dusk) * (1 - Math.exp(-dt / 1.35));
  sound.quietTo(session.dusk);
}

function displayCue(text, opacity) {
  if (cue.textContent !== text) cue.textContent = text;
  cue.hidden = opacity <= 0;
  cue.style.opacity = opacity;
}

function renderSession() {
  const { dusk, dial, phase } = session;
  renderer.drawSky(dusk);
  let dialOpacity = 1;
  if (phase === 'breathing') {
    const breath = drawBreath(renderer.ctx, renderer.center(), session.breathTime);
    displayCue(breath.text, breath.opacity);
    dialOpacity = breath.dialOpacity;
  } else if (phase === 'rest') {
    const reveal = 1 - Math.exp(-session.restTime / 2);
    displayCue('Sleep well.', reveal * .76);
    again.hidden = false;
    again.style.opacity = reveal * .66;
    dialOpacity = 0;
  } else {
    displayCue('', 0);
  }

  if (dialOpacity > 0) renderer.drawMoonDial(dial, dusk, dialOpacity);
  opening.style.opacity = session.opening * (1 - dusk * .8);
  steer.style.opacity = dialOpacity * (.54 - dusk * .47);
  soundButton.style.opacity = .66 - dusk * .33;
}

function frame(now) {
  const dt = Math.min(.2, Math.max(0, (now - previous) / 1000));
  previous = now;
  if (!still) advanceSession(dt);
  renderSession();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => { previous = performance.now(); });
if (session.phase === 'title') advanceMoonDial(session.dial, 0, 0, false, () => {});
requestAnimationFrame(frame);
