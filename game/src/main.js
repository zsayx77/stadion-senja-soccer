// Stadion Senja — boot: read the URL (?minutes=, ?demo=1), wire input,
// sound and the match together, and run the frame loop.
// Query params: ?minutes=N match length, ?demo=1 autopilot plays alone.
import { MATCH_MINUTES_DEFAULT, VIEW_H, VIEW_W } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { createMatch, stepMatch } from './match.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const minutes = Number(params.get('minutes')) || MATCH_MINUTES_DEFAULT;

const input = new Input(canvas);
const sounds = new SoundBank();
const state = createMatch({ minutes, demo: params.get('demo') === '1' });
if (params.get('muted') === '1') sounds.muted = true;

window.addEventListener('keydown', () => sounds.unlock(), { once: true });
window.addEventListener('mousedown', () => sounds.unlock(), { once: true });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  try {
    stepMatch(state, input, sounds, dt);
    render(ctx, state);
  } catch (err) {
    console.error('Stadion Senja frame error:', err);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A tiny handle for play-testing and screenshots (read-only state).
window.__senjaCanvas = { width: VIEW_W, height: VIEW_H };
