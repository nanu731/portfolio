const reel = document.querySelector('#play-reel');
const canvas = reel.querySelector('canvas');
const ctx = canvas.getContext('2d');
const select = reel.querySelector('select');
const toggle = reel.querySelector('button');
const seek = reel.querySelector('input');
const feedback = reel.querySelector('[role=status]');
const last = 159;
let sheet, animation, started, request = 0;

function draw(frame) {
  seek.value = frame;
  ctx.drawImage(sheet, frame % 10 * 360, Math.floor(frame / 10) * 200, 360, 200, 0, 0, 360, 200);
  const phase = select.value === '5' ? 'Run and pass' : frame < 80 ? 'Run scenario' : 'Intercepted pass';
  if (feedback.textContent !== phase) feedback.textContent = phase;
  seek.setAttribute('aria-valuetext', phase + ', ' + (frame / 20).toFixed(1) + ' seconds');
}

function pause() {
  cancelAnimationFrame(animation);
  animation = null;
  toggle.textContent = Number(seek.value) === last ? 'Replay' : 'Play';
}

function tick(time) {
  const frame = Math.max(0, Math.floor((time - started) / 50));
  if (frame !== Number(seek.value)) draw(Math.min(frame, last));
  if (frame >= last) pause();
  else animation = requestAnimationFrame(tick);
}

async function loadScene() {
  const id = ++request;
  seek.value = '0';
  seek.removeAttribute('aria-valuetext');
  pause();
  seek.disabled = toggle.disabled = true;
  feedback.textContent = 'Loading replay…';
  ctx.clearRect(0, 0, 360, 200);
  sheet = null;
  const image = new Image();
  image.src = '/goal-line-' + select.value + '.webp';
  try {
    await image.decode();
    if (id !== request) return;
    sheet = image;
    draw(0);
    seek.disabled = false;
    toggle.textContent = 'Play';
  } catch {
    if (id !== request) return;
    feedback.textContent = 'Replay unavailable. Retry or choose another style.';
    toggle.textContent = 'Retry';
  }
  toggle.disabled = false;
}

toggle.addEventListener('click', () => {
  if (!sheet) return loadScene();
  if (animation != null) return pause();
  if (Number(seek.value) === last) draw(0);
  started = performance.now() - Number(seek.value) * 50;
  toggle.textContent = 'Pause';
  animation = requestAnimationFrame(tick);
});
seek.addEventListener('input', () => { pause(); draw(Number(seek.value)); });
select.addEventListener('change', loadScene);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && animation != null) pause();
});
if (ctx) {
  reel.hidden = false;
  loadScene();
}
