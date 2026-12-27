const reel = document.querySelector('#play-reel');
const sheet = new Image();
const lastFrame = 159;
const frameMs = 50;

function setupPlay(panel) {
  const canvas = panel.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const button = panel.querySelector('button');
  const offset = Number(panel.dataset.offset);
  let frame = 0;
  let animation = null;
  let started;

  function label(action) {
    button.textContent = action;
    button.setAttribute('aria-label', action + ' ' + panel.dataset.play);
  }

  // Each 360 × 200 frame contains two 98-pixel fields separated by four pixels.
  function draw(index) {
    frame = index;
    const x = (frame % 10) * 360;
    const y = Math.floor(frame / 10) * 200 + offset;
    ctx.drawImage(sheet, x, y, 360, 98, 0, 0, 360, 98);
  }

  function pause() {
    cancelAnimationFrame(animation);
    animation = null;
    label(frame === lastFrame ? 'Replay' : 'Play');
  }

  function tick(time) {
    const next = Math.min(lastFrame, Math.floor((time - started) / frameMs));
    if (next > frame) draw(next);
    if (frame === lastFrame) pause();
    else animation = requestAnimationFrame(tick);
  }

  button.addEventListener('click', () => {
    if (!sheet.naturalWidth) return loadSheet();
    if (animation !== null) return pause();
    if (frame === lastFrame) draw(0);
    started = performance.now() - frame * frameMs;
    label('Pause');
    animation = requestAnimationFrame(tick);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && animation !== null) pause();
  });

  return { button, draw, label };
}

const plays = Array.from(reel.querySelectorAll('[data-play]'), setupPlay);

async function loadSheet() {
  for (const { button } of plays) button.disabled = true;
  sheet.src = '/goal-line-5.webp';
  try {
    await sheet.decode();
    for (const { draw, label } of plays) {
      draw(0);
      label('Play');
    }
  } catch {
    for (const { label } of plays) label('Retry');
  }
  for (const { button } of plays) button.disabled = false;
}

reel.hidden = false;
loadSheet();

import { attachBreakdown } from './goal-line-compare.js';

// The article initializes its controls in a separate module.
document.addEventListener('DOMContentLoaded', () => {
  attachBreakdown(document.querySelector('#goal-line'));
}, { once: true });
